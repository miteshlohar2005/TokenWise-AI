"use client";

import { useState } from "react";
import { Check, Copy, Download, Share2 } from "lucide-react";
import { Button } from "../ui/Button";

export interface ShareReportActionsProps {
  publicId: string;
  publicUrl: string;
  monthlySavings: number;
  savingsPercentage: number;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function ShareReportActions({
  publicId,
  publicUrl,
  monthlySavings,
  savingsPercentage,
}: ShareReportActionsProps) {
  const [copied, setCopied] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const shareText = `TokenWise AI cost analysis: ${formatUsd(monthlySavings)}/month potential savings (-${savingsPercentage.toFixed(1)}%).`;
  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(publicUrl)}`;
  const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(publicUrl)}`;
  const pdfUrl = `/api/reports/${encodeURIComponent(publicId)}/pdf`;

  const copyLink = async () => {
    setShareFeedback(null);
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(publicUrl);
        setCopied(true);
        setShareFeedback("Report link copied to clipboard.");
        setTimeout(() => setCopied(false), 2500);
        return;
      }
    } catch {
      // Fallback below
    }

    try {
      const textarea = document.createElement("textarea");
      textarea.value = publicUrl;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "absolute";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      if (ok) {
        setCopied(true);
        setShareFeedback("Report link copied to clipboard.");
        setTimeout(() => setCopied(false), 2500);
        return;
      }
    } catch {
      // Fallback feedback below
    }

    setShareFeedback(`Copy unavailable automatically. Share this URL: ${publicUrl}`);
  };

  const handleNativeShare = async () => {
    setShareFeedback(null);
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "TokenWise AI Cost Optimization Report",
          text: shareText,
          url: publicUrl,
        });
        setShareFeedback("Shared report link.");
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }
    await copyLink();
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={copyLink}>
          {copied ? (
            <>
              <Check className="h-4 w-4 text-savings" aria-hidden="true" />
              Copied link
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copy link
            </>
          )}
        </Button>

        <a
          href={linkedInUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 items-center justify-center rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-muted transition-colors"
        >
          Share on LinkedIn
        </a>

        <a
          href={xUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 items-center justify-center rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-muted transition-colors"
        >
          Share on X
        </a>

        {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
          <Button type="button" variant="outline" size="sm" onClick={handleNativeShare}>
            <Share2 className="h-4 w-4" aria-hidden="true" />
            Share
          </Button>
        )}

        <a
          href={pdfUrl}
          download={`tokenwise-report-${publicId.slice(0, 8)}.pdf`}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-primary bg-primary px-3 text-xs font-semibold text-white hover:bg-primary-hover transition-colors"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Download PDF
        </a>
      </div>

      {shareFeedback && (
        <p role="status" className="text-xs text-savings font-medium">
          {shareFeedback}
        </p>
      )}
    </div>
  );
}
