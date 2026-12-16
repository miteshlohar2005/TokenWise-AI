import "../styles/globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "TokenWise AI — LLM Cost Optimizer",
  description:
    "Map AI workloads, quantify prompt caching and batch eligibility, and prepare transparent LLM cost optimizations without exposing API keys.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="min-h-screen flex flex-col bg-background text-foreground antialiased selection:bg-primary-light selection:text-primary">
        {children}
      </body>
    </html>
  );
}
