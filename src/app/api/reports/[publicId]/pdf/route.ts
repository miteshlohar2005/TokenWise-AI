import { getAuthorizedReportForPdf } from "@/lib/reports/public-report-service";
import { generateReportPdf } from "@/lib/reports/pdf-generator";
import { readVerifiedSession } from "@/lib/security/session";

export async function GET(
  request: Request,
  context: { params: Promise<{ publicId: string }> }
): Promise<Response> {
  const { publicId } = await context.params;
  const session = await readVerifiedSession(request);

  const authorized = await getAuthorizedReportForPdf(
    publicId,
    session?.sessionIdHash ?? null
  );

  if (!authorized) {
    return new Response(
      JSON.stringify({ error: "Report not found.", code: "report_not_found" }),
      {
        status: 404,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  const pdfBytes = await generateReportPdf(authorized.report);
  const shortId = publicId.slice(0, 8);

  return new Response(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="tokenwise-report-${shortId}.pdf"`,
      "Cache-Control": authorized.isPublished
        ? "public, max-age=300"
        : "private, no-store",
    },
  });
}
