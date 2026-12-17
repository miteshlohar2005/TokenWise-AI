import { NextResponse } from "next/server";
import { generateReport, type GenerateReportInput, type GenerateReportResult } from "@/lib/reports/report-generation";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIP } from "@/lib/security/client-ip";
import { isRedisAvailable } from "@/lib/security/redis";
import { getOrCreateSession, buildSessionSetCookieHeader } from "@/lib/security/session";
import { z } from "zod";

const MAX_REQUEST_BODY_SIZE = 100 * 1024;

const reportGenerationBodySchema = z.object({
  workloads: z.array(z.unknown()).min(1, "At least one workload is required").max(20, "Maximum 20 workloads allowed"),
  idempotencyKey: z.string().trim().min(1).max(255).optional(),
});

export async function POST(request: Request): Promise<Response> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && parseInt(contentLength, 10) > MAX_REQUEST_BODY_SIZE) {
    return NextResponse.json(
      { error: "Request body too large. Maximum size is 100KB." },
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

  const validationResult = reportGenerationBodySchema.safeParse(body);
  if (!validationResult.success) {
    const firstError = validationResult.error.issues?.[0]?.message || "Invalid request body.";
    return NextResponse.json(
      { error: firstError },
      { status: 400 }
    );
  }

  const redisAvailable = await isRedisAvailable();
  if (!redisAvailable) {
    return NextResponse.json(
      {
        error: "Report generation service is temporarily unavailable. Please try again later.",
        retryable: true,
      },
      { status: 503 }
    );
  }

  const ipResult = await getClientIP();

  const rateLimitResult = await checkRateLimit(ipResult.ipHash, {
    maxRequests: 10,
    windowSeconds: 60,
  });
  if (!rateLimitResult.allowed) {
    if (rateLimitResult.unavailable) {
      return NextResponse.json(
        {
          error: "Report generation service is temporarily unavailable. Please try again later.",
          code: "redis_unavailable",
          retryable: true,
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        error: "Too many report generation requests. Please wait before trying again.",
        code: "rate_limited",
        retryable: true,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimitResult.retryAfter || 60),
        },
      }
    );
  }

  const session = await getOrCreateSession(request);

  const input: GenerateReportInput = {
    workloads: validationResult.data.workloads as GenerateReportInput["workloads"],
    idempotencyKey: validationResult.data.idempotencyKey,
    sessionIdHash: session.sessionIdHash,
  };

  try {
    const result: GenerateReportResult = await generateReport(input);
    const status = result.isNew === false ? 200 : 201;

    const response = NextResponse.json({
      publicId: result.publicId,
      currentMonthlyCost: result.currentMonthlyCost,
      optimizedMonthlyCost: result.optimizedMonthlyCost,
      monthlySavings: result.monthlySavings,
      annualSavings: result.annualSavings,
      savingsPercentage: result.savingsPercentage,
      currency: result.currency,
      createdAt: result.createdAt,
      isPublished: result.isPublished ?? false,
    }, { status });

    if (session.signedToken && session.isNew) {
      response.headers.set("Set-Cookie", buildSessionSetCookieHeader(session.signedToken));
    }

    return response;
  } catch (error) {
    if (error instanceof Error) {
      const message = error.message;

      if (message.includes("Verified pricing not available")) {
        return NextResponse.json(
          { error: message, code: "unsupported_model" },
          { status: 400 }
        );
      }
      if (message.includes("does not belong to provider")) {
        return NextResponse.json(
          { error: message, code: "provider_model_mismatch" },
          { status: 400 }
        );
      }
      if (message.includes("Workload #") || message.includes("At least one workload") || message.includes("Maximum 20")) {
        return NextResponse.json(
          { error: message, code: "validation_error" },
          { status: 400 }
        );
      }
      if (message.includes("reconcile") || message.includes("Invalid") || message.includes("cannot exceed")) {
        return NextResponse.json(
          { error: "Financial validation failed. Please recalculate savings.", code: "financial_validation_error" },
          { status: 400 }
        );
      }
      if (message.includes("Payload mismatch")) {
        return NextResponse.json(
          { error: "Content mismatch. Same operation key with different payload = HTTP 409 Conflict.", code: "content_mismatch" },
          { status: 409 }
        );
      }
      if (message.includes("Invalid idempotency key format")) {
        return NextResponse.json(
          { error: "Invalid idempotency key format. Must be a valid UUID v4.", code: "invalid_operation_id" },
          { status: 400 }
        );
      }
      if (message.includes("23505") || message.includes("DuplicateRecordError")) {
        return NextResponse.json(
          { error: "A report with this identifier already exists.", code: "duplicate_report" },
          { status: 409 }
        );
      }
      if (message.includes("connection failure") || message.includes("DATABASE_ERROR")) {
        return NextResponse.json(
          { error: "Database service is temporarily unavailable. Please try again later.", code: "database_unavailable", retryable: true },
          { status: 503 }
        );
      }
    }

    return NextResponse.json(
      { error: "An unexpected error occurred while generating the report. Please try again.", code: "internal_error", retryable: true },
      { status: 500 }
    );
  }
}

export { POST as PUT };