import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isRedisAvailable } from "@/lib/security/redis";
import { getClientIP } from "@/lib/security/client-ip";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { checkSupabaseStatus } from "@/lib/supabase-client";
import { subscribeToPriceAlerts } from "@/lib/alerts/price-alert-service";
import {
  DatabaseOperationError,
  DuplicateRecordError,
  normalizeEmail,
} from "@/lib/supabase-types";

const MAX_BODY_SIZE = 8 * 1024;

const subscribeBodySchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email address").max(255),
  consent: z.boolean().refine((val) => val === true, {
    message: "Explicit subscription consent is required.",
  }),
  providerPreferences: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  modelPreferences: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  reportPublicId: z.string().uuid().nullable().optional(),
});

export async function POST(request: Request): Promise<Response> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && parseInt(contentLength, 10) > MAX_BODY_SIZE) {
    return NextResponse.json(
      { error: "Request body too large. Maximum size is 8KB." },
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
    return NextResponse.json({ error: "Invalid JSON in request body." }, { status: 400 });
  }

  const parsed = subscribeBodySchema.safeParse(body);
  if (!parsed.success) {
    const firstError = parsed.error.issues?.[0]?.message || "Invalid subscription request.";
    return NextResponse.json({ error: firstError, code: "validation_error" }, { status: 400 });
  }

  const redisAvailable = await isRedisAvailable();
  if (!redisAvailable) {
    return NextResponse.json(
      {
        error: "Price alert subscription service is temporarily unavailable.",
        code: "redis_unavailable",
        retryable: true,
      },
      { status: 503 }
    );
  }

  const ipResult = await getClientIP();
  const emailHash = createHash("sha256")
    .update(normalizeEmail(parsed.data.email))
    .digest("hex");

  const [ipLimit, emailLimit] = await Promise.all([
    checkRateLimit(`price-alert:ip:${ipResult.ipHash}`, { maxRequests: 10, windowSeconds: 60 }),
    checkRateLimit(`price-alert:email:${emailHash}`, { maxRequests: 5, windowSeconds: 300 }),
  ]);

  if (ipLimit.unavailable || emailLimit.unavailable) {
    return NextResponse.json(
      {
        error: "Price alert subscription service is temporarily unavailable.",
        code: "rate_limit_unavailable",
        retryable: true,
      },
      { status: 503 }
    );
  }

  if (!ipLimit.allowed || !emailLimit.allowed) {
    return NextResponse.json(
      {
        error: "Too many subscription requests. Please try again later.",
        code: "rate_limited",
        retryable: true,
      },
      {
        status: 429,
        headers: { "Retry-After": String(Math.max(ipLimit.retryAfter || 0, emailLimit.retryAfter || 0, 60)) },
      }
    );
  }

  const supabaseStatus = await checkSupabaseStatus();
  if (!supabaseStatus.apiReachable || !supabaseStatus.schemaVerified) {
    return NextResponse.json(
      { error: "Database service is temporarily unavailable.", retryable: true },
      { status: 503 }
    );
  }

  try {
    const result = await subscribeToPriceAlerts({
      email: parsed.data.email,
      consent: Boolean(parsed.data.consent),
      providerPreferences: parsed.data.providerPreferences,
      modelPreferences: parsed.data.modelPreferences,
      reportPublicId: parsed.data.reportPublicId ?? null,
    });

    return NextResponse.json(
      {
        success: true,
        subscriptionId: result.subscriptionId,
        status: result.status,
        automatedMonitoringActive: result.automatedMonitoringActive,
        message:
          "Subscribed to pricing snapshot updates. Automated scheduled email digests are not yet active until periodic verification jobs are enabled.",
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof DuplicateRecordError) {
      return NextResponse.json(
        {
          error: "This email is already subscribed to price alerts for this scope.",
          code: "duplicate_subscription",
        },
        { status: 409 }
      );
    }

    if (error instanceof DatabaseOperationError) {
      return NextResponse.json(
        { error: "Database service is temporarily unavailable.", retryable: true },
        { status: 503 }
      );
    }

    if (error instanceof Error && error.message.includes("Referenced report")) {
      return NextResponse.json(
        { error: "Referenced report not found.", code: "report_not_found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: "Failed to create price alert subscription.", code: "subscription_error" },
      { status: 500 }
    );
  }
}
