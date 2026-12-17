import { NextResponse } from "next/server";
import { getPublishedReport } from "@/lib/reports/public-report-service";
import { DatabaseOperationError } from "@/lib/supabase-types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ publicId: string }> }
): Promise<Response> {
  try {
    const { publicId } = await context.params;
    const report = await getPublishedReport(publicId);

    if (!report) {
      return NextResponse.json(
        { error: "Public report not found.", code: "report_not_found" },
        { status: 404 }
      );
    }

    return NextResponse.json(report, {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (error) {
    if (error instanceof DatabaseOperationError) {
      return NextResponse.json(
        { error: "Report service temporarily unavailable.", code: "database_unavailable" },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Public report not found.", code: "report_not_found" },
      { status: 404 }
    );
  }
}
