import { NextResponse } from "next/server";
import { publishOwnedReport } from "@/lib/reports/public-report-service";
import { readVerifiedSession } from "@/lib/security/session";
import { DatabaseOperationError } from "@/lib/supabase-types";

function getAppBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.APP_BASE_URL ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export async function POST(
  request: Request,
  context: { params: Promise<{ publicId: string }> }
): Promise<Response> {
  const session = await readVerifiedSession(request);
  if (!session) {
    return NextResponse.json(
      {
        error: "An active report session is required to publish this report.",
        code: "unauthorized",
      },
      { status: 401 }
    );
  }

  try {
    const { publicId } = await context.params;
    const result = await publishOwnedReport(publicId, session.sessionIdHash);

    if (result.status === "not_found") {
      return NextResponse.json(
        { error: "Report not found.", code: "report_not_found" },
        { status: 404 }
      );
    }

    if (result.status === "forbidden") {
      return NextResponse.json(
        {
          error: "Only the session that created this report can publish it.",
          code: "forbidden",
        },
        { status: 403 }
      );
    }

    const baseUrl = getAppBaseUrl();
    const publicPath = `/reports/${result.report.public_id}`;

    return NextResponse.json(
      {
        publicId: result.report.public_id,
        publicPath,
        publicUrl: `${baseUrl}${publicPath}`,
        publishedAt: result.report.published_at ?? new Date().toISOString(),
        alreadyPublished: result.alreadyPublished,
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof DatabaseOperationError) {
      return NextResponse.json(
        { error: "Database service unavailable.", code: "database_unavailable" },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { error: "Failed to publish report.", code: "publish_error" },
      { status: 500 }
    );
  }
}
