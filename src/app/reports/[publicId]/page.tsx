import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Navbar } from "../../../components/layout/Navbar";
import { Footer } from "../../../components/layout/Footer";
import { PublicReportView } from "../../../components/reports/PublicReportView";
import { getPublishedReport } from "../../../lib/reports/public-report-service";

export const dynamic = "force-dynamic";

function getAppBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.APP_BASE_URL ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ publicId: string }>;
}): Promise<Metadata> {
  const { publicId } = await params;
  const report = await getPublishedReport(publicId);

  if (!report) {
    return {
      title: "Report Not Found | TokenWise AI",
      description: "This optimization report is unavailable or has not been published.",
      robots: { index: false, follow: false },
    };
  }

  const baseUrl = getAppBaseUrl();
  const canonicalUrl = `${baseUrl}/reports/${report.public_id}`;
  const ogImageUrl = `${canonicalUrl}/opengraph-image`;
  const monthlySavingsStr = formatUsd(report.monthly_savings);
  const annualSavingsStr = formatUsd(report.annual_savings);
  const pctStr = `${report.savings_percentage.toFixed(1)}%`;

  const title = `Save ${monthlySavingsStr}/mo (-${pctStr}) — TokenWise AI Report`;
  const description = `Verified LLM cost optimization snapshot: reduce spend from ${formatUsd(
    report.current_monthly_cost
  )}/mo to ${formatUsd(
    report.optimized_monthly_cost
  )}/mo (${annualSavingsStr}/yr potential savings).`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "TokenWise AI",
      type: "article",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function PublicReportPage({
  params,
}: {
  params: Promise<{ publicId: string }>;
}) {
  const { publicId } = await params;
  const report = await getPublishedReport(publicId);

  if (!report) {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1">
        <PublicReportView report={report} appBaseUrl={getAppBaseUrl()} />
      </main>
      <Footer />
    </div>
  );
}
