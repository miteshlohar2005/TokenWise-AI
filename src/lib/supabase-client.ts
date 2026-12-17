/**
 * Server-only Supabase client for TokenWise AI.
 *
 * Security:
 * - Guarded by Next.js `server-only` package; importing into Client Components fails builds.
 * - Uses SUPABASE_SECRET_KEY exclusively (never anon keys or SUPABASE_SERVICE_ROLE_KEY aliases).
 * - Configures Supabase SDK without browser session persistence.
 * - Never logs, returns, or serializes secrets.
 */
import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./supabase-types";

export const SUPABASE_REQUIRED_TABLES = [
  "optimization_reports",
  "leads",
  "price_alert_subscriptions",
  "email_deliveries",
] as const;

export interface SupabaseEnvConfig {
  url: string;
  secretKey: string;
}

export interface SupabaseHealthStatus {
  configured: boolean;
  apiReachable: boolean;
  schemaVerified: boolean;
  checkedTables: string[];
  missingTables: string[];
  errorCode?: string;
}

function stripSurroundingQuotes(value: string | undefined): string {
  return (value ?? "").trim().replace(/^['"]|['"]$/g, "");
}

export function validateSupabaseUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

/**
 * Validates and extracts server-only Supabase environment configuration.
 * Uses SUPABASE_SECRET_KEY exclusively.
 */
export function getSupabaseConfig(
  env: NodeJS.ProcessEnv = process.env
): SupabaseEnvConfig {
  const url = stripSurroundingQuotes(env.NEXT_PUBLIC_SUPABASE_URL);
  const secretKey = stripSurroundingQuotes(env.SUPABASE_SECRET_KEY);

  if (!url) {
    throw new Error(
      "Missing environment variable: NEXT_PUBLIC_SUPABASE_URL. Configure it in .env.local or your server environment."
    );
  }

  if (!validateSupabaseUrl(url)) {
    throw new Error(
      "Invalid environment variable: NEXT_PUBLIC_SUPABASE_URL must be a valid https:// URL."
    );
  }

  if (!secretKey) {
    throw new Error(
      "Missing environment variable: SUPABASE_SECRET_KEY. Configure it in .env.local or your server environment."
    );
  }

  return { url, secretKey };
}

export function createServerSupabaseClient(
  config: SupabaseEnvConfig = getSupabaseConfig()
): SupabaseClient<Database> {
  return createClient<Database>(config.url, config.secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

let cachedClient: SupabaseClient<Database> | null = null;
let cachedSignature: string | null = null;

export function getSupabaseClient(): SupabaseClient<Database> {
  const config = getSupabaseConfig();
  const signature = `${config.url}|${config.secretKey.length}|${config.secretKey.slice(-6)}`;

  if (cachedClient && cachedSignature === signature) {
    return cachedClient;
  }

  cachedClient = createServerSupabaseClient(config);
  cachedSignature = signature;
  return cachedClient;
}

export function resetSupabaseClientForTesting(): void {
  cachedClient = null;
  cachedSignature = null;
}

// Lazy proxy allows build-time module evaluation without credentials while enforcing
// strict configuration & server-only access on every database call.
export const supabase: SupabaseClient<Database> = new Proxy(
  {} as SupabaseClient<Database>,
  {
    get(_target, prop, receiver) {
      const client = getSupabaseClient();
      const value = Reflect.get(client, prop, receiver);
      return typeof value === "function" ? value.bind(client) : value;
    },
  }
);

function isMissingTableError(error: { code?: string; message?: string }): boolean {
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "PGRST205" ||
    error.code === "42P01" ||
    msg.includes("could not find the table") ||
    msg.includes("does not exist")
  );
}

function isAuthError(error: { code?: string; message?: string }): boolean {
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "401" ||
    error.code === "403" ||
    error.code === "PGRST301" ||
    msg.includes("invalid api key") ||
    msg.includes("invalid credential") ||
    msg.includes("jwt") ||
    msg.includes("unauthorized")
  );
}

/**
 * Distinguishes valid environment configuration, Supabase REST API reachability,
 * and confirmed table existence across all Phase 4.1 schema tables.
 */
export async function checkSupabaseStatus(
  client?: SupabaseClient<Database>
): Promise<SupabaseHealthStatus> {
  let targetClient: SupabaseClient<Database>;
  try {
    targetClient = client ?? getSupabaseClient();
  } catch {
    return {
      configured: false,
      apiReachable: false,
      schemaVerified: false,
      checkedTables: [],
      missingTables: [...SUPABASE_REQUIRED_TABLES],
      errorCode: "MISSING_CONFIG",
    };
  }

  const checkedTables: string[] = [];
  const missingTables: string[] = [];
  let apiReachable = true;
  let errorCode: string | undefined;

  for (const table of SUPABASE_REQUIRED_TABLES) {
    try {
      const { error } = await targetClient.from(table).select("id").limit(1);

      if (!error) {
        checkedTables.push(table);
        continue;
      }

      if (isAuthError(error)) {
        return {
          configured: true,
          apiReachable: false,
          schemaVerified: false,
          checkedTables,
          missingTables: [...SUPABASE_REQUIRED_TABLES],
          errorCode: error.code || "AUTH_ERROR",
        };
      }

      if (isMissingTableError(error)) {
        missingTables.push(table);
        errorCode = error.code || "MISSING_TABLE";
        continue;
      }

      apiReachable = false;
      errorCode = error.code || "QUERY_ERROR";
      return {
        configured: true,
        apiReachable,
        schemaVerified: false,
        checkedTables,
        missingTables: [...SUPABASE_REQUIRED_TABLES],
        errorCode,
      };
    } catch {
      return {
        configured: true,
        apiReachable: false,
        schemaVerified: false,
        checkedTables,
        missingTables: [...SUPABASE_REQUIRED_TABLES],
        errorCode: "NETWORK_ERROR",
      };
    }
  }

  return {
    configured: true,
    apiReachable,
    schemaVerified: missingTables.length === 0 && checkedTables.length === SUPABASE_REQUIRED_TABLES.length,
    checkedTables,
    missingTables,
    ...(errorCode ? { errorCode } : {}),
  };
}

/**
 * Returns true only when Supabase API is reachable AND all 4 schema tables are verified.
 */
export async function verifySupabaseConnectivity(
  client?: SupabaseClient<Database>
): Promise<boolean> {
  const status = await checkSupabaseStatus(client);
  return status.apiReachable && status.schemaVerified;
}

export type { SupabaseClient, Database };
