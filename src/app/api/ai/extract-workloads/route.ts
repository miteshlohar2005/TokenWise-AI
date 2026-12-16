import { NextResponse } from "next/server";
import { extractWorkloadsAPI, aiExtractionBodySchema } from "../../../../lib/ai/extract-workloads";
import { checkRateLimit } from "../../../../lib/security/rate-limit";
import { getClientIP } from "../../../../lib/security/client-ip";
import { isRedisAvailable } from "../../../../lib/security/redis";

const MAX_REQUEST_BODY_SIZE = 100 * 1024;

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

  const validationResult = aiExtractionBodySchema.safeParse(body);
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
        error: "AI extraction service is temporarily unavailable. Please try manual entry instead.",
        retryable: true,
      },
      { status: 503 }
    );
  }

  const ipResult = await getClientIP();

  const rateLimitResult = await checkRateLimit(ipResult.ipHash);
  if (!rateLimitResult.allowed) {
    if (rateLimitResult.unavailable) {
      return NextResponse.json(
        {
          error:
            "AI extraction service is temporarily unavailable. Please try manual entry instead.",
          code: "redis_unavailable",
          retryable: true,
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        error: "Too many extraction requests. Please wait before trying again.",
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

  const apiResult = await extractWorkloadsAPI(validationResult.data.description, {
    skipRateLimit: true,
  });

  if (!apiResult.success) {
    const error = apiResult.error;

    if (error.code === "rate_limited" || error.code === "budget_exceeded") {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
          retryable: error.retryable,
        },
        { status: 429 }
      );
    }

    if (error.code === "missing_credentials" || error.code === "redis_unavailable") {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
          retryable: error.retryable,
        },
        { status: 503 }
      );
    }

    if (error.code === "timeout") {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
          retryable: error.retryable,
        },
        { status: 504 }
      );
    }

    if (error.code === "provider_error" || error.code === "invalid_response") {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
          retryable: error.retryable,
        },
        { status: 502 }
      );
    }

    if (error.code === "validation_error" || error.code === "empty_extraction") {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
          retryable: error.retryable,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: "An unexpected error occurred. Please try again.",
        code: error.code,
        retryable: true,
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    workloads: apiResult.data.workloads,
    ...(apiResult.data.usage ? { usage: apiResult.data.usage } : {}),
  });
}

export { POST as PUT };