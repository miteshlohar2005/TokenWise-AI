import { NextResponse } from "next/server";
import { z } from "zod";
import { unsubscribePriceAlertByToken } from "@/lib/alerts/price-alert-service";
import { DatabaseOperationError } from "@/lib/supabase-types";

const unsubscribeSchema = z.object({
  token: z.string().trim().min(16, "Invalid unsubscribe token").max(256),
});

/**
 * GET never mutates subscription state so automated link scanners and browser prefetches
 * cannot inadvertently unsubscribe users.
 */
export async function GET(): Promise<Response> {
  return NextResponse.json(
    {
      requiresConfirmation: true,
      message: "Confirm unsubscribe using POST /api/price-alerts/unsubscribe.",
    },
    { status: 200 }
  );
}

export async function POST(request: Request): Promise<Response> {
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

  const parsed = unsubscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "A valid unsubscribe token is required.", code: "invalid_token" },
      { status: 400 }
    );
  }

  try {
    const status = await unsubscribePriceAlertByToken(parsed.data.token);

    if (status === "not_found") {
      return NextResponse.json(
        { error: "Unsubscribe link is invalid or expired.", code: "not_found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        status,
        message:
          status === "already_unsubscribed"
            ? "You were already unsubscribed from price alerts."
            : "You have been unsubscribed from price alerts.",
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof DatabaseOperationError) {
      return NextResponse.json(
        { error: "Database service temporarily unavailable.", retryable: true },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { error: "Unable to process unsubscribe request.", code: "unsubscribe_error" },
      { status: 500 }
    );
  }
}
