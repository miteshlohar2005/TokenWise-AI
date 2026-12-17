import "server-only";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { PublicOptimizationReport } from "../supabase-types";

const PAGE_WIDTH = 612; // US Letter 8.5 in
const PAGE_HEIGHT = 792; // US Letter 11 in
const MARGIN_X = 48;
const TOP_Y = PAGE_HEIGHT - 52;
const BOTTOM_Y = 58;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;

const COLOR_TEXT = rgb(0.06, 0.09, 0.16); // slate-900
const COLOR_MUTED = rgb(0.39, 0.45, 0.55); // slate-500
const COLOR_PRIMARY = rgb(0.15, 0.39, 0.92); // blue-600
const COLOR_SAVINGS = rgb(0.02, 0.47, 0.34); // emerald-700
const COLOR_BORDER = rgb(0.88, 0.91, 0.94); // slate-200
const COLOR_BG_SUBTLE = rgb(0.97, 0.98, 0.99); // slate-50

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Strip non-WinAnsi characters cleanly so StandardFonts never throw on Unicode symbols.
 */
function sanitizePdfText(value: string): string {
  return value
    .replace(/\u2014|\u2013/g, "-")
    .replace(/\u2192/g, "->")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}

function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const safe = sanitizePdfText(text);
  const words = safe.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];

  const lines: string[] = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${currentLine} ${words[i]}`;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      currentLine = candidate;
    } else {
      lines.push(currentLine);
      currentLine = words[i];
    }
  }
  lines.push(currentLine);
  return lines;
}

class PdfLayoutWriter {
  readonly doc: PDFDocument;
  readonly fontRegular: PDFFont;
  readonly fontBold: PDFFont;
  readonly pages: PDFPage[] = [];
  private currentPage!: PDFPage;
  private cursorY = TOP_Y;

  constructor(doc: PDFDocument, fontRegular: PDFFont, fontBold: PDFFont) {
    this.doc = doc;
    this.fontRegular = fontRegular;
    this.fontBold = fontBold;
    this.addPage();
  }

  addPage(): void {
    this.currentPage = this.doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    this.pages.push(this.currentPage);
    this.cursorY = TOP_Y;

    // Top bar accent
    this.currentPage.drawRectangle({
      x: 0,
      y: PAGE_HEIGHT - 8,
      width: PAGE_WIDTH,
      height: 8,
      color: COLOR_PRIMARY,
    });
  }

  ensureSpace(requiredHeight: number): void {
    if (this.cursorY - requiredHeight < BOTTOM_Y) {
      this.addPage();
    }
  }

  drawSectionTitle(title: string): void {
    this.ensureSpace(34);
    this.cursorY -= 10;
    this.currentPage.drawText(sanitizePdfText(title), {
      x: MARGIN_X,
      y: this.cursorY,
      size: 13,
      font: this.fontBold,
      color: COLOR_TEXT,
    });
    this.cursorY -= 7;
    this.currentPage.drawLine({
      start: { x: MARGIN_X, y: this.cursorY },
      end: { x: PAGE_WIDTH - MARGIN_X, y: this.cursorY },
      thickness: 1,
      color: COLOR_BORDER,
    });
    this.cursorY -= 14;
  }

  drawParagraph(
    text: string,
    options?: {
      fontSize?: number;
      bold?: boolean;
      color?: ReturnType<typeof rgb>;
      indent?: number;
      lineGap?: number;
    }
  ): void {
    const fontSize = options?.fontSize ?? 10;
    const font = options?.bold ? this.fontBold : this.fontRegular;
    const color = options?.color ?? COLOR_TEXT;
    const indent = options?.indent ?? 0;
    const lineGap = options?.lineGap ?? 14;

    const lines = wrapText(text, font, fontSize, CONTENT_WIDTH - indent);
    for (const line of lines) {
      this.ensureSpace(lineGap + 4);
      this.currentPage.drawText(line, {
        x: MARGIN_X + indent,
        y: this.cursorY,
        size: fontSize,
        font,
        color,
      });
      this.cursorY -= lineGap;
    }
  }

  drawKeyValueRow(label: string, value: string, highlightSavings = false): void {
    this.ensureSpace(20);
    this.currentPage.drawText(sanitizePdfText(label), {
      x: MARGIN_X + 8,
      y: this.cursorY,
      size: 10,
      font: this.fontRegular,
      color: COLOR_MUTED,
    });
    const safeVal = sanitizePdfText(value);
    const valWidth = this.fontBold.widthOfTextAtSize(safeVal, 10);
    this.currentPage.drawText(safeVal, {
      x: PAGE_WIDTH - MARGIN_X - 8 - valWidth,
      y: this.cursorY,
      size: 10,
      font: this.fontBold,
      color: highlightSavings ? COLOR_SAVINGS : COLOR_TEXT,
    });
    this.cursorY -= 17;
  }

  drawSummaryBanner(report: PublicOptimizationReport): void {
    this.ensureSpace(92);
    const boxY = this.cursorY - 76;
    this.currentPage.drawRectangle({
      x: MARGIN_X,
      y: boxY,
      width: CONTENT_WIDTH,
      height: 76,
      color: COLOR_BG_SUBTLE,
      borderColor: COLOR_BORDER,
      borderWidth: 1,
    });

    const colWidth = CONTENT_WIDTH / 4;
    const metrics = [
      { label: "Current Monthly", val: formatUsd(report.current_monthly_cost), color: COLOR_TEXT },
      { label: "Optimized Monthly", val: formatUsd(report.optimized_monthly_cost), color: COLOR_PRIMARY },
      { label: "Monthly Savings", val: formatUsd(report.monthly_savings), color: COLOR_SAVINGS },
      { label: "Annual Savings", val: `${formatUsd(report.annual_savings)} (-${report.savings_percentage.toFixed(1)}%)`, color: COLOR_SAVINGS },
    ];

    metrics.forEach((metric, index) => {
      const colX = MARGIN_X + 12 + index * colWidth;
      this.currentPage.drawText(sanitizePdfText(metric.label), {
        x: colX,
        y: boxY + 50,
        size: 8.5,
        font: this.fontRegular,
        color: COLOR_MUTED,
      });
      this.currentPage.drawText(sanitizePdfText(metric.val), {
        x: colX,
        y: boxY + 26,
        size: 12,
        font: this.fontBold,
        color: metric.color,
      });
    });

    this.cursorY = boxY - 16;
  }

  finalizePageNumbers(referenceId: string): void {
    const totalPages = this.pages.length;
    this.pages.forEach((page, idx) => {
      page.drawLine({
        start: { x: MARGIN_X, y: 40 },
        end: { x: PAGE_WIDTH - MARGIN_X, y: 40 },
        thickness: 0.75,
        color: COLOR_BORDER,
      });
      page.drawText(
        sanitizePdfText(`TokenWise AI | Report Ref: ${referenceId.slice(0, 8)}`),
        {
          x: MARGIN_X,
          y: 25,
          size: 8.5,
          font: this.fontRegular,
          color: COLOR_MUTED,
        }
      );
      const pageLabel = `Page ${idx + 1} of ${totalPages}`;
      const pageWidth = this.fontRegular.widthOfTextAtSize(pageLabel, 8.5);
      page.drawText(pageLabel, {
        x: PAGE_WIDTH - MARGIN_X - pageWidth,
        y: 25,
        size: 8.5,
        font: this.fontRegular,
        color: COLOR_MUTED,
      });
    });
  }
}

export async function generateReportPdf(
  report: PublicOptimizationReport
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`TokenWise AI Cost Optimization Report - ${report.public_id.slice(0, 8)}`);
  doc.setCreator("TokenWise AI");
  doc.setProducer("TokenWise AI Financial Engine");

  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const writer = new PdfLayoutWriter(doc, fontRegular, fontBold);

  // Header
  writer.drawParagraph("TokenWise AI", {
    fontSize: 18,
    bold: true,
    color: COLOR_PRIMARY,
    lineGap: 20,
  });
  writer.drawParagraph("LLM Cost Optimization Financial Report", {
    fontSize: 14,
    bold: true,
    lineGap: 18,
  });
  writer.drawParagraph(
    `Report Reference: ${report.public_id} | Snapshot Date: ${report.pricing_snapshot_version} | Currency: ${report.currency}`,
    { fontSize: 9, color: COLOR_MUTED, lineGap: 16 }
  );

  // Financial Summary Banner
  writer.drawSummaryBanner(report);

  const result = report.optimization_result;
  const breakdown = result.breakdown;

  writer.drawSectionTitle("Financial Attribution Breakdown");
  writer.drawKeyValueRow("Current Monthly Cost", formatUsd(report.current_monthly_cost));
  writer.drawKeyValueRow(
    "Current Annual Run Rate",
    formatUsd(result.currentAnnualCost)
  );
  writer.drawKeyValueRow(
    "Model Substitution Savings",
    formatUsd(breakdown.modelSubstitution),
    breakdown.modelSubstitution > 0
  );
  if ((breakdown.intelligentRouting ?? 0) > 0) {
    writer.drawKeyValueRow(
      "Intelligent Routing (80/20 Split)",
      formatUsd(breakdown.intelligentRouting ?? 0),
      true
    );
  }
  writer.drawKeyValueRow(
    "Prompt Caching Savings",
    formatUsd(breakdown.promptCaching),
    breakdown.promptCaching > 0
  );
  writer.drawKeyValueRow(
    "Batch Processing Savings",
    formatUsd(breakdown.batchProcessing),
    breakdown.batchProcessing > 0
  );
  writer.drawKeyValueRow(
    "Optimized Monthly (Before Meterline)",
    formatUsd(result.optimizedMonthlyCostBeforeMeterline)
  );
  writer.drawKeyValueRow(
    "Assumed Meterline Committed Discount (20%)",
    formatUsd(breakdown.meterlineDiscount),
    breakdown.meterlineDiscount > 0
  );
  writer.drawKeyValueRow(
    "Final Optimized Monthly Cost",
    formatUsd(report.optimized_monthly_cost),
    true
  );

  // Workload Breakdown
  writer.drawSectionTitle(`Workload Breakdown (${result.workloadCount})`);
  result.workloads.forEach((item, idx) => {
    writer.drawParagraph(
      `Workload #${idx + 1}: ${item.currentPricing.displayName} (${item.workload.provider}) -> ${item.optimizedPricing.displayName}`,
      { fontSize: 10.5, bold: true, lineGap: 15 }
    );
    writer.drawParagraph(
      `Requests: ${item.workload.monthlyRequests.toLocaleString()}/mo | Avg Tokens: ${item.workload.averageInputTokens.toLocaleString()} in / ${item.workload.averageOutputTokens.toLocaleString()} out | Task: ${item.workload.taskType} | Quality: ${item.workload.qualityRequirement}`,
      { fontSize: 9, color: COLOR_MUTED, indent: 10, lineGap: 13 }
    );
    writer.drawParagraph(
      `Baseline: ${formatUsd(item.baselineMonthlyCost)}/mo -> Optimized: ${formatUsd(item.optimizedMonthlyCost)}/mo (Saves ${formatUsd(item.monthlySavings)}/mo, -${item.savingsPercentage.toFixed(1)}%)`,
      { fontSize: 9.5, color: COLOR_SAVINGS, indent: 10, lineGap: 14 }
    );
    if (item.routing?.applied) {
      writer.drawParagraph(`Routing Plan: ${item.routing.reason}`, {
        fontSize: 9,
        indent: 10,
        lineGap: 13,
      });
    }
    item.recommendations.forEach((rec) => {
      writer.drawParagraph(`- Recommendation: ${rec}`, {
        fontSize: 9,
        indent: 12,
        lineGap: 13,
      });
    });
  });

  // Pricing Sources & Verification Dates
  if (result.pricingSources.length > 0) {
    writer.drawSectionTitle("Verified Pricing Sources & Dates");
    result.pricingSources.forEach((src) => {
      writer.drawParagraph(
        `- ${src.displayName} (${src.provider}): verified ${src.verificationDate} (${src.verificationStatus}) - ${src.sourceUrl}`,
        { fontSize: 8.5, color: COLOR_MUTED, lineGap: 12 }
      );
    });
  }

  // Assumptions & Financial Limitations
  writer.drawSectionTitle("Assumptions & Financial Limitations");
  result.assumptions.forEach((assumption, idx) => {
    writer.drawParagraph(`${idx + 1}. ${assumption}`, {
      fontSize: 9,
      indent: 6,
      lineGap: 13,
    });
  });
  writer.drawParagraph(
    "Limitation: Savings figures are deterministic estimates based on configured request volume, token averages, default 50% prompt-cache hit assumption where eligible, and public provider rates on the verification date above. Actual production invoices vary with traffic distribution and provider pricing updates.",
    { fontSize: 8.5, color: COLOR_MUTED, lineGap: 12 }
  );

  writer.finalizePageNumbers(report.public_id);
  return doc.save();
}
