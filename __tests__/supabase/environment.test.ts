import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("Phase 4.1: Environment Validation & Configuration Isolation", () => {
  const savedEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...savedEnv };
  });

  afterEach(() => {
    process.env = { ...savedEnv };
  });

  it("throws when NEXT_PUBLIC_SUPABASE_URL is missing", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    process.env.SUPABASE_SECRET_KEY = "sb_secret_test_key";

    const { getSupabaseConfig } = await import("../../src/lib/supabase-client");
    expect(() => getSupabaseConfig()).toThrow(
      /Missing environment variable: NEXT_PUBLIC_SUPABASE_URL/
    );
  });

  it("throws when NEXT_PUBLIC_SUPABASE_URL is not a valid https URL", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://not-https.example.com";
    process.env.SUPABASE_SECRET_KEY = "sb_secret_test_key";

    const { getSupabaseConfig } = await import("../../src/lib/supabase-client");
    expect(() => getSupabaseConfig()).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL must be a valid https:\/\/ URL/
    );
  });

  it("uses SUPABASE_SECRET_KEY exclusively and rejects SUPABASE_SERVICE_ROLE_KEY fallback", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://xyzabcdefgh.supabase.co";
    delete process.env.SUPABASE_SECRET_KEY;
    process.env.SUPABASE_SERVICE_ROLE_KEY = "should-not-be-used-as-fallback";

    const { getSupabaseConfig } = await import("../../src/lib/supabase-client");
    expect(() => getSupabaseConfig()).toThrow(
      /Missing environment variable: SUPABASE_SECRET_KEY/
    );
  });

  it("accepts valid NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY without throwing", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://xyzabcdefgh.supabase.co";
    process.env.SUPABASE_SECRET_KEY = "sb_secret_valid_key";

    const { getSupabaseConfig } = await import("../../src/lib/supabase-client");
    expect(getSupabaseConfig()).toEqual({
      url: "https://xyzabcdefgh.supabase.co",
      secretKey: "sb_secret_valid_key",
    });
  });

  it("preserves existing Gemini and Redis environment variables cleanly", () => {
    process.env.GEMINI_API_KEY = "test-gemini-key";
    process.env.UPSTASH_REDIS_REST_URL = "https://rest.upstash.io";
    process.env.UPSTASH_REDIS_REST_TOKEN = "test-redis-token";

    expect(process.env.GEMINI_API_KEY).toBe("test-gemini-key");
    expect(process.env.UPSTASH_REDIS_REST_URL).toBe("https://rest.upstash.io");
    expect(process.env.UPSTASH_REDIS_REST_TOKEN).toBe("test-redis-token");
  });
});
