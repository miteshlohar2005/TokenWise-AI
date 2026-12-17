import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../src/lib/supabase-types";

const createClientSpy = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: (...args: unknown[]) => {
    createClientSpy(...args);
    return {
      from: vi.fn(),
    };
  },
}));

describe("Phase 4.1: Server-Only Supabase Client & Isolation", () => {
  const savedEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...savedEnv };
  });

  afterEach(async () => {
    process.env = { ...savedEnv };
    const clientMod = await import("../../src/lib/supabase-client");
    clientMod.resetSupabaseClientForTesting();
  });

  it("enforces Next.js server-only runtime guard when loaded outside a react-server bundle", async () => {
    await expect(vi.importActual("server-only")).rejects.toThrow(
      /cannot be imported from a Client Component module/i
    );
  });

  it("imports server-only across all privileged DB modules with no force-server hacks or client imports", () => {
    const dbFiles = [
      "src/lib/supabase-client.ts",
      "src/lib/repositories/reports-repository.ts",
      "src/lib/repositories/leads-repository.ts",
      "src/lib/repositories/price-alert-subscriptions-repository.ts",
      "src/lib/repositories/email-deliveries-repository.ts",
    ];

    for (const relPath of dbFiles) {
      const content = fs.readFileSync(path.join(process.cwd(), relPath), "utf8");
      expect(content).toContain('import "server-only";');
      expect(content).not.toContain('force-server');
    }

    // Verify no UI/client components import Supabase client or repositories
    const componentsDir = path.join(process.cwd(), "src/components");
    const stack = [componentsDir];
    while (stack.length > 0) {
      const current = stack.pop()!;
      for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
        const full = path.join(current, entry.name);
        if (entry.isDirectory()) {
          stack.push(full);
        } else if (/\.(ts|tsx)$/.test(entry.name)) {
          const source = fs.readFileSync(full, "utf8");
          expect(source).not.toContain("supabase-client");
          expect(source).not.toContain("repositories/");
          expect(source).not.toContain("SUPABASE_SECRET_KEY");
        }
      }
    }
  });

  it("configures Supabase SDK with session persistence disabled and SUPABASE_SECRET_KEY", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://xyzabcdefgh.supabase.co";
    process.env.SUPABASE_SECRET_KEY = "sb_secret_server_key";

    const { createServerSupabaseClient } = await import(
      "../../src/lib/supabase-client"
    );
    createServerSupabaseClient();

    expect(createClientSpy).toHaveBeenCalledWith(
      "https://xyzabcdefgh.supabase.co",
      "sb_secret_server_key",
      expect.objectContaining({
        auth: {
          autoRefreshToken: false,
          persistSession: false,
          detectSessionInUrl: false,
        },
      })
    );
  });

  it("distinguishes reachable API from missing schema tables in health status", async () => {
    const { checkSupabaseStatus, verifySupabaseConnectivity } = await import(
      "../../src/lib/supabase-client"
    );

    // 1. API reachable but migrations have not been applied yet (PGRST205 missing table)
    const missingTablesClient = {
      from: (table: string) => ({
        select: () => ({
          limit: async () =>
            table === "optimization_reports"
              ? { error: null }
              : { error: { code: "PGRST205", message: "Could not find the table" } },
        }),
      }),
    } as unknown as SupabaseClient<Database>;

    const partialStatus = await checkSupabaseStatus(missingTablesClient);
    expect(partialStatus.apiReachable).toBe(true);
    expect(partialStatus.schemaVerified).toBe(false);
    expect(partialStatus.checkedTables).toEqual(["optimization_reports"]);
    expect(partialStatus.missingTables).toEqual([
      "leads",
      "price_alert_subscriptions",
      "email_deliveries",
    ]);
    expect(await verifySupabaseConnectivity(missingTablesClient)).toBe(false);

    // 2. All 4 tables exist cleanly
    const healthyClient = {
      from: () => ({
        select: () => ({
          limit: async () => ({ error: null }),
        }),
      }),
    } as unknown as SupabaseClient<Database>;

    const healthyStatus = await checkSupabaseStatus(healthyClient);
    expect(healthyStatus.apiReachable).toBe(true);
    expect(healthyStatus.schemaVerified).toBe(true);
    expect(healthyStatus.missingTables).toEqual([]);
    expect(await verifySupabaseConnectivity(healthyClient)).toBe(true);
  });

  it("enforces fail-closed RLS and revokes anon/authenticated access in all 4 SQL migrations", () => {
    const migrations = [
      {
        file: "20240101_001_create_optimization_reports.sql",
        table: "public.optimization_reports",
      },
      {
        file: "20240101_002_create_leads.sql",
        table: "public.leads",
      },
      {
        file: "20240101_003_create_price_alert_subscriptions.sql",
        table: "public.price_alert_subscriptions",
      },
      {
        file: "20240101_004_create_email_deliveries.sql",
        table: "public.email_deliveries",
      },
    ];

    for (const { file, table } of migrations) {
      const sql = fs.readFileSync(
        path.join(process.cwd(), "supabase/migrations", file),
        "utf8"
      );
      expect(sql).toContain(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY;`);
      expect(sql).toContain(
        `REVOKE ALL ON TABLE ${table} FROM PUBLIC, anon, authenticated;`
      );
      expect(sql).toContain(`GRANT ALL ON TABLE ${table} TO service_role;`);
      expect(sql).not.toMatch(/CREATE POLICY[\s\S]*TO authenticated/i);
      expect(sql).not.toMatch(/CREATE POLICY[\s\S]*TO anon/i);
    }
  });
});
