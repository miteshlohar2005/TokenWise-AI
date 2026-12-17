import { ImageResponse } from "next/og";
import { getPublishedReport } from "../../../lib/reports/public-report-service";

export const alt = "TokenWise AI Cost Optimization Report";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export default async function Image({
  params,
}: {
  params: Promise<{ publicId: string }>;
}) {
  const { publicId } = await params;
  const report = await getPublishedReport(publicId);

  if (!report) {
    return new Response("Not Found", { status: 404 });
  }

  const monthlySavings = formatUsd(report.monthly_savings);
  const annualSavings = formatUsd(report.annual_savings);
  const savingsPct = `-${report.savings_percentage.toFixed(1)}%`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#f8fafc",
          padding: "56px",
          fontFamily: "sans-serif",
          borderTop: "14px solid #2563eb",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                backgroundColor: "#2563eb",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "22px",
                fontWeight: 700,
              }}
            >
              TW
            </div>
            <span style={{ fontSize: "30px", fontWeight: 700, color: "#0f172a" }}>
              TokenWise AI
            </span>
          </div>

          <div
            style={{
              backgroundColor: "#ecfdf5",
              border: "2px solid #a7f3d0",
              borderRadius: "999px",
              padding: "10px 24px",
              fontSize: "24px",
              fontWeight: 700,
              color: "#047857",
              display: "flex",
            }}
          >
            {savingsPct} AI Spend Reduction
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ fontSize: "24px", fontWeight: 600, color: "#475569", display: "flex" }}>
            Verified LLM Cost Optimization Snapshot
          </div>
          <div style={{ display: "flex", gap: "28px" }}>
            <div
              style={{
                flex: 1,
                backgroundColor: "#ffffff",
                border: "2px solid #e2e8f0",
                borderRadius: "20px",
                padding: "30px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <span style={{ fontSize: "20px", color: "#64748b", fontWeight: 600 }}>
                Monthly Savings
              </span>
              <span style={{ fontSize: "52px", color: "#047857", fontWeight: 800 }}>
                {monthlySavings}
              </span>
            </div>

            <div
              style={{
                flex: 1,
                backgroundColor: "#ffffff",
                border: "2px solid #e2e8f0",
                borderRadius: "20px",
                padding: "30px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <span style={{ fontSize: "20px", color: "#64748b", fontWeight: 600 }}>
                Annual Savings
              </span>
              <span style={{ fontSize: "52px", color: "#2563eb", fontWeight: 800 }}>
                {annualSavings}
              </span>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #e2e8f0",
            paddingTop: "20px",
            fontSize: "20px",
            color: "#64748b",
          }}
        >
          <span>Pricing Snapshot: {report.pricing_snapshot_version}</span>
          <span>Report Ref: {report.public_id.slice(0, 8)}</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
