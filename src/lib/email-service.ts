/**
 * Server-only email service for Transactional Email Delivery.
 *
 * Uses the Resend SDK to send professional transactional emails.
 * All email data is server-controlled; clients never construct email HTML.
 *
 * Security:
 * - Never accept arbitrary email HTML from clients
 * - Sanitize all user-controlled values
 * - Never expose provider API keys
 * - Separate transactional email from marketing consent
 * - Fail closed when required security infrastructure is unavailable
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { Resend } from "resend";

const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * Type-safe HTML escaping utility for user-controlled values rendered inside emails.
 */
export function escapeHtml(input: string): string {
  return input.replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char] ?? char);
}

let resendInstance: Resend | null = null;

try {
  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey && apiKey.trim() !== "") {
    resendInstance = new Resend(apiKey);
  }
} catch {
  // Resend SDK initialization failure - email sending will fail closed
}

/**
 * Resend sender email addresses, configured per environment.
 * Only server-controlled senders are permitted.
 */
export const RESEND_FROM_EMAIL =
  process.env.RESEND_FROM_EMAIL?.trim() || "TokenWise AI <onboarding@resend.dev>";
export const RESEND_REPLY_TO_EMAIL =
  process.env.RESEND_REPLY_TO_EMAIL?.trim() || "support@tokenwise.ai";
export const NEXT_PUBLIC_APP_URL = (
  process.env.NEXT_PUBLIC_APP_URL ||
  process.env.APP_BASE_URL ||
  "http://localhost:3000"
).replace(/\/+$/, "");

/**
 * Sanitizes an email address by trimming and lowercasing.
 */
export function sanitizeEmail(email: string): string {
  const normalized = email.trim().toLowerCase();

  // Basic email format validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(normalized)) {
    throw new Error("Invalid email address format");
  }

  return normalized;
}

/**
 * Sanitizes all user-controlled values for email templates.
 */
export function sanitizeEmailValues({
  currentMonthlyCost,
  optimizedMonthlyCost,
  monthlySavings,
  annualSavings,
  savingsPercentage,
  recommendations,
  assumptions,
}: {
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
  recommendations: string[];
  assumptions: string[];
}) {
  const formatUsd = (usd: number): string => `$${usd.toFixed(2)}`;

  return {
    currentMonthlyCost: formatUsd(currentMonthlyCost),
    optimizedMonthlyCost: formatUsd(optimizedMonthlyCost),
    monthlySavings: formatUsd(monthlySavings),
    annualSavings: formatUsd(annualSavings),
    savingsPercentage: `${savingsPercentage.toFixed(1)}%`,
    safeRecommendations: recommendations.map((r) => escapeHtml(r)),
    safeAssumptions: assumptions.map((a) => escapeHtml(a)),
  };
}

/**
 * Sends a transactional report email via Resend.
 *
 * Generates both HTML and plain-text versions of the email.
 * Only sends to explicitly authorized recipients.
 *
 * @param options - Email delivery options
 * @param options.recipientEmail - Verified recipient email address
 * @param options.reportPublicId - Public report ID (optional, for saved reports)
 * @param options.currentMonthlyCost - Current monthly AI cost in USD
 * @param options.optimizedMonthlyCost - Optimized monthly AI cost in USD
 * @param options.monthlySavings - Monthly savings in USD
 * @param options.annualSavings - Annual savings in USD
 * @param options.savingsPercentage - Savings percentage
 * @param options.recommendations - Optimization recommendations array
 * @param options.assumptions - Assumptions and limitations array
 * @param options.isNewReport - Whether this is a new report (true) or retry (false)
 *
 * @returns Promise resolving to email delivery record metadata
 *
 * @throws {Error} If Resend API key is not configured, or sending fails
 */
export async function sendReportEmail({
  recipientEmail,
  reportPublicId,
  includePublicLink = false,
  idempotencyKey: providedIdempotencyKey,
  currentMonthlyCost,
  optimizedMonthlyCost,
  monthlySavings,
  annualSavings,
  savingsPercentage,
  recommendations,
  assumptions,
  isNewReport,
}: {
  recipientEmail: string;
  reportPublicId?: string;
  includePublicLink?: boolean;
  idempotencyKey?: string;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
  recommendations: string[];
  assumptions: string[];
  isNewReport: boolean;
}): Promise<{
  deliveryId: string;
  deliveryStatus: "sent";
  idempotencyKey: string;
  attemptCount: number;
}> {
  const sanitized = sanitizeEmailValues({
    currentMonthlyCost,
    optimizedMonthlyCost,
    monthlySavings,
    annualSavings,
    savingsPercentage,
    recommendations,
    assumptions,
  });

  const normalizedEmail = sanitizeEmail(recipientEmail);

  if (!resendInstance) {
    throw new Error(
      "Resend API key not configured. Cannot send transactional email."
    );
  }

  const authorizedPublicId = includePublicLink ? reportPublicId : undefined;

  const htmlContent = generateHtmlEmail({
    currentMonthlyCost: sanitized.currentMonthlyCost,
    optimizedMonthlyCost: sanitized.optimizedMonthlyCost,
    monthlySavings: sanitized.monthlySavings,
    annualSavings: sanitized.annualSavings,
    savingsPercentage: sanitized.savingsPercentage,
    recommendations: sanitized.safeRecommendations,
    assumptions: sanitized.safeAssumptions,
    reportPublicId: authorizedPublicId,
    brandName: "TokenWise AI",
  });

  const textContent = generateTextEmail({
    currentMonthlyCost: sanitized.currentMonthlyCost,
    optimizedMonthlyCost: sanitized.optimizedMonthlyCost,
    monthlySavings: sanitized.monthlySavings,
    annualSavings: sanitized.annualSavings,
    savingsPercentage: sanitized.savingsPercentage,
    recommendations,
    assumptions,
    reportPublicId: authorizedPublicId,
    brandName: "TokenWise AI",
  });

  const idempotencyKey = providedIdempotencyKey || randomUUID();

  try {
    const { data, error } = await resendInstance.emails.send(
      {
        from: RESEND_FROM_EMAIL,
        to: [normalizedEmail],
        replyTo: RESEND_REPLY_TO_EMAIL,
        subject: isNewReport
          ? "Your TokenWise AI Cost Optimization Report"
          : "Your TokenWise AI Cost Optimization Report (Update)",
        html: htmlContent,
        text: textContent,
      },
      { idempotencyKey }
    );

    if (error) {
      throw new Error(`Resend API error: ${error.message}`);
    }

    return {
      deliveryId: data?.id || randomUUID(),
      deliveryStatus: "sent",
      idempotencyKey,
      attemptCount: 1,
    };
  } catch (error) {
    try {
      process.stderr.write(
        `${JSON.stringify({
          event: "email_delivery_error",
          timestamp: new Date().toISOString(),
          code: "resend_send_failed",
        })}\n`
      );
    } catch {
      // Ignore logging errors
    }
    throw new Error(
      `Failed to send transactional email: ${(error as Error).message}`
    );
  }
}

/**
 * Generates a professional HTML email template for transactional reports.
 * All user-controlled values are sanitized. No raw AI descriptions or private data.
 */
export function generateHtmlEmail({
  currentMonthlyCost,
  optimizedMonthlyCost,
  monthlySavings,
  annualSavings,
  savingsPercentage,
  recommendations,
  assumptions,
  reportPublicId,
  brandName,
}: {
  currentMonthlyCost: string;
  optimizedMonthlyCost: string;
  monthlySavings: string;
  annualSavings: string;
  savingsPercentage: string;
  recommendations: string[];
  assumptions: string[];
  reportPublicId?: string;
  brandName: string;
}): string {
  const reportLink = reportPublicId
    ? `${NEXT_PUBLIC_APP_URL}/reports/${reportPublicId}`
    : null;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TokenWise AI Cost Optimization Report</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

    * {
      box-sizing: border-box;
    }

    body {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      line-height: 1.6;
      color: #1a1a2e;
      margin: 0;
      padding: 0;
      background-color: #f4f4f5;
    }

    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 8px;
      overflow: hidden;
    }

    .email-header {
      background: linear-gradient(135deg, #0d6efd 0%, #0051b6 100%);
      color: #ffffff;
      padding: 40px 24px;
      text-align: center;
    }

    .email-header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
    }

    .email-header p {
      margin: 8px 0 0;
      font-size: 14px;
      opacity: 0.9;
    }

    .email-body {
      padding: 32px 24px;
    }

    .email-section {
      margin-bottom: 24px;
    }

    .email-section h2 {
      font-size: 18px;
      font-weight: 600;
      color: #0d6efd;
      margin-bottom: 16px;
      padding-bottom: 8px;
      border-bottom: 1px solid #e3e6e8;
    }

    .email-section p {
      margin: 0;
      font-size: 16px;
    }

    .cost-summary {
      background-color: #f8f9fa;
      border-radius: 6px;
      padding: 20px;
      margin: 20px 0;
    }

    .cost-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 8px;
      font-size: 16px;
    }

    .cost-row .label {
      color: #666;
    }

    .cost-row .value {
      font-weight: 600;
      color: #0d6efd;
    }

    .savings-badge {
      background-color: #198754;
      color: #ffffff;
      display: inline-block;
      padding: 4px 12px;
      border-radius: 4px;
      font-size: 14px;
      font-weight: 500;
    }

    .recommendations-list {
      list-style: none;
      padding: 0;
      margin: 0;
    }

    .recommendations-list li {
      margin-bottom: 8px;
      padding-left: 20px;
      position: relative;
    }

    .recommendations-list li::before {
      content: "▸";
      position: absolute;
      left: 0;
      color: #0d6efd;
      font-size: 12px;
    }

    .assumptions-list {
      list-style: none;
      padding: 0;
      margin: 0;
      font-size: 14px;
      color: #666;
    }

    .assumptions-list li {
      margin-bottom: 4px;
    }

    .email-footer {
      background-color: #f8f9fa;
      padding: 20px 24px;
      font-size: 12px;
      color: #999;
      text-align: center;
      border-top: 1px solid #e3e6e8;
    }

    .email-footer a {
      color: #0d6efd;
      text-decoration: none;
    }

    .email-footer a:hover {
      text-decoration: underline;
    }

    @media (max-width: 600px) {
      .email-header {
        padding: 24px 16px;
      }

      .email-body {
        padding: 24px 16px;
      }

      .email-footer {
        padding: 16px 16px;
      }
    }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="email-header">
      <h1>${brandName}</h1>
      <p>Cost Optimization Report</p>
    </div>

    <div class="email-body">
      <div class="email-section">
        <h2>Financial Summary</h2>

        <div class="cost-summary">
          <div class="cost-row">
            <span class="label">Current Monthly AI Cost</span>
            <span class="value">${currentMonthlyCost}</span>
          </div>

          <div class="cost-row">
            <span class="label">Optimized Monthly AI Cost</span>
            <span class="value">${optimizedMonthlyCost}</span>
          </div>

          <div class="cost-row">
            <span class="label">Monthly Savings</span>
            <span class="value">${monthlySavings}</span>
          </div>

          <div class="cost-row">
            <span class="label">Annual Savings</span>
            <span class="value">${annualSavings}</span>
          </div>

          ${savingsPercentage !== "0.0%" ? `
          <div class="cost-row">
            <span class="label">Savings Percentage</span>
            <span class="value savings-badge">${savingsPercentage}</span>
          </div>
          ` : ''}
        </div>
      </div>

      ${reportLink ? `
      <div class="email-section">
        <h2>Your Public Report</h2>
        <p>You can view your published optimization report at:</p>
        <p style="word-break: break-all;">
          <a href="${escapeHtml(reportLink)}" target="_blank" rel="noopener noreferrer">
            ${escapeHtml(reportLink)}
          </a>
        </p>
      </div>
      ` : ''}

      <div class="email-section">
        <h2>Optimization Recommendations</h2>
        <ul class="recommendations-list">
          ${recommendations.map((rec) => `<li>${rec}</li>`).join('')}
        </ul>
      </div>

      <div class="email-section">
        <h2>Assumptions and Limitations</h2>
        <ul class="assumptions-list">
          ${assumptions.map((a) => `<li>${a}</li>`).join('')}
        </ul>
      </div>
    </div>

    <div class="email-footer">
      <p>${brandName} — Cost Intelligence for LLM Workloads</p>
      <p>This is a transactional email regarding your AI cost optimization report.</p>
      <p>If you received this in error, please contact ${RESEND_REPLY_TO_EMAIL}.</p>

      <p style="margin-top: 16px; font-size: 11px;">
        © ${new Date().getFullYear()} TokenWise AI. All rights reserved.
      </p>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Generates a plain-text version of the transactional email.
 */
export function generateTextEmail({
  currentMonthlyCost,
  optimizedMonthlyCost,
  monthlySavings,
  annualSavings,
  savingsPercentage,
  recommendations,
  assumptions,
  reportPublicId,
  brandName,
}: {
  currentMonthlyCost: string;
  optimizedMonthlyCost: string;
  monthlySavings: string;
  annualSavings: string;
  savingsPercentage: string;
  recommendations: string[];
  assumptions: string[];
  reportPublicId?: string;
  brandName: string;
}): string {
  const reportLink = reportPublicId
    ? `${NEXT_PUBLIC_APP_URL}/reports/${reportPublicId}`
    : "N/A";

  return `
${brandName} - Cost Optimization Report

========================================
Financial Summary
========================================
Current Monthly AI Cost:    ${currentMonthlyCost}
Optimized Monthly AI Cost:  ${optimizedMonthlyCost}
Monthly Savings:            ${monthlySavings}
Annual Savings:             ${annualSavings}
Savings Percentage:         ${savingsPercentage}
========================================

${reportPublicId !== undefined && reportPublicId !== null ? `
Your Report
========================================
You can view your detailed report at:
${reportLink}
========================================
` : ''}

Optimization Recommendations
========================================
${recommendations.map((rec, i) => `${i + 1}. ${rec}`).join('\n')}

Assumptions and Limitations
========================================
${assumptions.map((a, i) => `${i + 1}. ${a}`).join('\n')}

========================================
${brandName} — Cost Intelligence for LLM Workloads
This is a transactional email regarding your AI cost optimization report.
If you received this in error, please contact ${RESEND_REPLY_TO_EMAIL}.

© ${new Date().getFullYear()} TokenWise AI. All rights reserved.
`.trim();
}