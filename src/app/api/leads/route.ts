import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { checkSupabaseStatus } from "@/lib/supabase-client";
import { leadsRepository } from "@/lib/repositories/leads-repository";
import { reportsRepository } from "@/lib/repositories/reports-repository";
import { emailDeliveriesRepository } from "@/lib/repositories/email-deliveries-repository";
import { sendReportEmail } from "@/lib/email-service";
import { isRedisAvailable } from "@/lib/security/redis";
import { getClientIP } from "@/lib/security/client-ip";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { readVerifiedSession, isReportOwner } from "@/lib/security/session";
import {
  DatabaseOperationError,
  DuplicateRecordError,
  normalizeEmail,
} from "@/lib/supabase-types";

const MAX_BODY_SIZE = 10 * 1024; // 10KB max

const leadBodySchema = z.object({
  reportPublicId: z.string().uuid("Valid reportPublicId is required"),
  email: z.string().trim().toLowerCase().email("Invalid email address").max(255),
  companyName: z.string().trim().max(255).optional(),
  role: z.string().trim().max(100).optional(),
  monthlySpendBand: z
    .enum(["0-100", "100-500", "500-1000", "1000-5000", "5000+"])
    .optional(),
  marketingConsent: z.boolean().optional(),
});

function logSanitizedLeadDiagnostic(stage: string, code: string): void {
  try {
    process.stderr.write(
      `${JSON.stringify({
        event: "lead_capture_diagnostic",
        timestamp: new Date().toISOString(),
        stage,
        code,
      })}\n`
    );
  } catch {
    // Ignore diagnostic stream errors
  }
}

export async function POST(request: Request): Promise<Response> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && parseInt(contentLength, 10) > MAX_BODY_SIZE) {
    return NextResponse.json(
      { error: "Request body too large. Maximum size is 10KB." },
      { status: 413 }
    );
  }

  const contentType = request.headers.get("content-type");
  if (!contentType || !contentType.includes("application/json")) {
    return NextResponse.json(
      { error: "Content-Type must be application/json." },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON in request body." },
      { status: 400 }
    );
  }

  const validationResult = leadBodySchema.safeParse(body);
  if (!validationResult.success) {
    const firstError =
      validationResult.error.issues?.[0]?.message || "Invalid request body.";
    return NextResponse.json({ error: firstError }, { status: 400 });
  }

  const {
    reportPublicId,
    email,
    companyName,
    role,
    monthlySpendBand,
    marketingConsent,
  } = validationResult.data;

  const normalizedEmail = normalizeEmail(email);

  // Fail closed when distributed rate-limiting infrastructure is unavailable
  const redisAvailable = await isRedisAvailable();
  if (!redisAvailable) {
    logSanitizedLeadDiagnostic("redis_health", "REDIS_UNAVAILABLE");
    return NextResponse.json(
      {
        error: "Lead submission service is temporarily unavailable. Please try again later.",
        code: "redis_unavailable",
        retryable: true,
      },
      { status: 503 }
    );
  }

  const ipResult = await getClientIP();
  const recipientHash = createHash("sha256").update(normalizedEmail).digest("hex");

  const [ipLimit, recipientLimit, reportLimit] = await Promise.all([
    checkRateLimit(`lead:ip:${ipResult.ipHash}`, { maxRequests: 10, windowSeconds: 60 }),
    checkRateLimit(`lead:recipient:${recipientHash}`, { maxRequests: 5, windowSeconds: 300 }),
    checkRateLimit(`lead:report:${reportPublicId}`, { maxRequests: 5, windowSeconds: 300 }),
  ]);

  if (ipLimit.unavailable || recipientLimit.unavailable || reportLimit.unavailable) {
    return NextResponse.json(
      {
        error: "Lead submission service is temporarily unavailable. Please try again later.",
        code: "rate_limit_unavailable",
        retryable: true,
      },
      { status: 503 }
    );
  }

  if (!ipLimit.allowed || !recipientLimit.allowed || !reportLimit.allowed) {
    const retryAfter = Math.max(
      ipLimit.retryAfter || 0,
      recipientLimit.retryAfter || 0,
      reportLimit.retryAfter || 0,
      60
    );
    return NextResponse.json(
      {
        error: "Too many lead or email requests. Please wait before trying again.",
        code: "rate_limited",
        retryable: true,
      },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }

  const session = await readVerifiedSession(request);
  if (!session) {
    return NextResponse.json(
      {
        error: "A valid session for this report is required before submitting.",
        code: "unauthorized_session",
      },
      { status: 403 }
    );
  }

  const supabaseStatus = await checkSupabaseStatus();
  if (!supabaseStatus.apiReachable || !supabaseStatus.schemaVerified) {
    logSanitizedLeadDiagnostic(
      "supabase_health",
      supabaseStatus.errorCode || "DATABASE_UNAVAILABLE"
    );
    return NextResponse.json(
      {
        error:
          "Database service is temporarily unavailable. Please try again later.",
        retryable: true,
      },
      { status: 503 }
    );
  }

  try {
    const report = await reportsRepository.getByPublicId(reportPublicId);
    if (!report || !report.id) {
      return NextResponse.json(
        { error: "Report not found.", code: "report_not_found" },
        { status: 404 }
      );
    }

    if (!isReportOwner(report.session_id_hash, session.sessionIdHash)) {
      logSanitizedLeadDiagnostic("ownership_check", "FORBIDDEN_REPORT_ACCESS");
      return NextResponse.json(
        {
          error: "You do not have permission to send emails or save leads for this report.",
          code: "forbidden",
        },
        { status: 403 }
      );
    }

    const createdLead = await leadsRepository.create({
      reportId: report.id,
      email: normalizedEmail,
      companyName: companyName?.trim() || null,
      role: role?.trim() || null,
      monthlySpendBand: monthlySpendBand || null,
      marketingConsent: marketingConsent ?? false,
    });

    const recipientKeyHash = recipientHash.slice(0, 24);
    const deliveryKey = `report-email:${report.public_id}:${recipientKeyHash}`;
    let emailStatus: "sent" | "failed" | "skipped" | "already_sent" = "skipped";
    let providerAccepted = false;
    let deliveryReservationId: string | undefined;

    try {
      const deliveryReservation =
        await emailDeliveriesRepository.createIdempotent({
          leadId: createdLead.id ?? null,
          reportId: report.id,
          providerMessageId: null,
          deliveryStatus: "pending",
          idempotencyKey: deliveryKey,
          attemptCount: 0,
          sanitizedErrorCode: null,
        });

      deliveryReservationId = deliveryReservation.delivery.id;

      if (!deliveryReservation.created) {
        if (
          deliveryReservation.delivery.deliveryStatus === "sent" ||
          deliveryReservation.delivery.deliveryStatus === "delivered"
        ) {
          emailStatus = "already_sent";
          providerAccepted = true;
        }
      }

      if (deliveryReservation.created && deliveryReservationId) {
        const resultObj = report.optimization_result as {
          workloads?: Array<{ recommendations?: string[] }>;
          assumptions?: string[];
        };
        const recommendations = Array.isArray(resultObj.workloads)
          ? resultObj.workloads.flatMap((w) => w.recommendations ?? []).slice(0, 8)
          : [];
        const assumptions = Array.isArray(resultObj.assumptions)
          ? resultObj.assumptions
          : [];

        const sendResult = await sendReportEmail({
          recipientEmail: normalizedEmail,
          reportPublicId: report.public_id,
          includePublicLink: Boolean(report.is_published),
          idempotencyKey: deliveryKey,
          currentMonthlyCost: report.current_monthly_cost,
          optimizedMonthlyCost: report.optimized_monthly_cost,
          monthlySavings: report.monthly_savings,
          annualSavings: report.annual_savings,
          savingsPercentage: report.savings_percentage,
          recommendations,
          assumptions,
          isNewReport: true,
        });

        await emailDeliveriesRepository.updateStatus(
          deliveryReservationId,
          "sent",
          sendResult.deliveryId
        );
        emailStatus = "sent";
        providerAccepted = true;
      }
    } catch {
      emailStatus = "failed";
      providerAccepted = false;
      if (deliveryReservationId) {
        try {
          await emailDeliveriesRepository.updateStatus(
            deliveryReservationId,
            "failed",
            undefined,
            "EMAIL_DELIVERY_FAILED"
          );
        } catch {
          // Non-fatal fallback
        }
      }
      logSanitizedLeadDiagnostic("email_send", "EMAIL_DELIVERY_FAILED");
    }

    return NextResponse.json(
      {
        success: true,
        lead: {
          id: createdLead.id,
          email: createdLead.email,
          companyName: createdLead.companyName,
          role: createdLead.role,
          monthlySpendBand: createdLead.monthlySpendBand,
          marketingConsent: createdLead.marketingConsent,
          createdAt: createdLead.createdAt,
        },
        emailStatus,
        providerAccepted,
        message:
          emailStatus === "sent" || emailStatus === "already_sent"
            ? "Report saved to your inbox request (accepted by email provider)."
            : "Lead recorded. Email delivery is currently unavailable or queued for retry.",
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof DuplicateRecordError) {
      return NextResponse.json(
        {
          error: "A lead with this email address already exists for this report.",
          code: "duplicate_lead",
        },
        { status: 409 }
      );
    }

    if (error instanceof DatabaseOperationError) {
      logSanitizedLeadDiagnostic("db_error", error.code);
      return NextResponse.json(
        {
          error:
            "Database service is temporarily unavailable. Please try again later.",
          code: "database_unavailable",
          retryable: true,
        },
        { status: 503 }
      );
    }

    logSanitizedLeadDiagnostic("unexpected", "LEAD_CAPTURE_ERROR");
    return NextResponse.json(
      {
        error: "Failed to capture lead. Please try again.",
        code: "lead_capture_error",
      },
      { status: 500 }
    );
  }
}

export { POST as PUT };
