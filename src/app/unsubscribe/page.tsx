import { Navbar } from "../../components/layout/Navbar";
import { Footer } from "../../components/layout/Footer";
import { UnsubscribeClient } from "../../components/alerts/UnsubscribeClient";

export const dynamic = "force-dynamic";

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const resolved = await searchParams;
  const rawToken = Array.isArray(resolved.token) ? resolved.token[0] : resolved.token;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-xl px-4 py-12 sm:py-16">
        <UnsubscribeClient token={rawToken?.trim() || null} />
      </main>
      <Footer />
    </div>
  );
}
