import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  leadsRepository,
  type LeadsRepository,
} from "../../src/lib/repositories/leads-repository";
import {
  DatabaseOperationError,
  DuplicateRecordError,
  type LeadRow,
} from "../../src/lib/supabase-types";

vi.mock("server-only", () => ({}));

const leadRows: LeadRow[] = [];

function createStatefulLeadsFrom() {
  return vi.fn(() => ({
    select: (_cols: string, opts?: { count?: string; head?: boolean }) => {
      const filters: Array<{ col: keyof LeadRow; val: unknown }> = [];
      const builder = {
        eq(col: keyof LeadRow, val: unknown) {
          filters.push({ col, val });
          return builder;
        },
        order() {
          const filtered = leadRows.filter((row) =>
            filters.every((f) => row[f.col] === f.val)
          );
          return Promise.resolve({ data: filtered, error: null });
        },
        async maybeSingle() {
          const found = leadRows.find((row) =>
            filters.every((f) => row[f.col] === f.val)
          );
          return { data: found ?? null, error: null };
        },
        then(
          resolve: (value: { data: null; error: null; count: number }) => unknown
        ) {
          if (opts?.count === "exact" && opts?.head) {
            const count = leadRows.filter((row) =>
              filters.every((f) => row[f.col] === f.val)
            ).length;
            return Promise.resolve(resolve({ data: null, error: null, count }));
          }
          return Promise.resolve(resolve({ data: null, error: null, count: 0 }));
        },
      };
      return builder;
    },
    insert: (payload: {
      report_id: string;
      email: string;
      company_name: string | null;
      role: string | null;
      monthly_spend_band: LeadRow["monthly_spend_band"];
      marketing_consent: boolean;
    }) => ({
      select: () => ({
        async single() {
          const normalized = payload.email.trim().toLowerCase();
          const conflict = leadRows.some(
            (r) =>
              r.report_id === payload.report_id &&
              r.email.toLowerCase() === normalized
          );
          if (conflict) {
            return {
              data: null,
              error: {
                code: "23505",
                message: 'duplicate key value violates unique constraint "uq_leads_report_email_lower"',
              },
            };
          }
          const created: LeadRow = {
            id: `00000000-0000-4000-8000-${String(leadRows.length + 1).padStart(12, "0")}`,
            report_id: payload.report_id,
            email: normalized,
            company_name: payload.company_name,
            role: payload.role,
            monthly_spend_band: payload.monthly_spend_band,
            marketing_consent: payload.marketing_consent,
            created_at: "2026-12-17T00:00:00.000Z",
            updated_at: "2026-12-17T00:00:00.000Z",
          };
          leadRows.push(created);
          return { data: created, error: null };
        },
      }),
    }),
  }));
}

const { mockFrom } = vi.hoisted(() => ({
  mockFrom: vi.fn(),
}));

vi.mock("../../src/lib/supabase-client", () => ({
  supabase: {
    from: mockFrom,
  },
}));

describe("Phase 4.1: Leads Repository", () => {
  const report1 = "11111111-1111-4111-8111-111111111111";
  const report2 = "22222222-2222-4222-8222-222222222222";

  beforeEach(() => {
    vi.clearAllMocks();
    leadRows.length = 0;
    mockFrom.mockImplementation(createStatefulLeadsFrom());
  });

  it("exposes typed LeadsRepository methods", () => {
    const repo: LeadsRepository = leadsRepository;
    expect(typeof repo.getByReportId).toBe("function");
    expect(typeof repo.getById).toBe("function");
    expect(typeof repo.create).toBe("function");
    expect(typeof repo.update).toBe("function");
    expect(typeof repo.delete).toBe("function");
    expect(typeof repo.existsByEmail).toBe("function");
    expect(typeof repo.getCountByReportId).toBe("function");
  });

  it("normalizes emails consistently and blocks concurrent duplicate submissions via 23505 handling", async () => {
    const results = await Promise.allSettled([
      leadsRepository.create({
        reportId: report1,
        email: "  Alice@Example.com ",
        companyName: "Acme Corp",
        role: "CTO",
        monthlySpendBand: "1000-5000",
        marketingConsent: true,
      }),
      leadsRepository.create({
        reportId: report1,
        email: "alice@example.com",
        companyName: "Acme Corp",
        role: "CTO",
        monthlySpendBand: "1000-5000",
        marketingConsent: true,
      }),
      leadsRepository.create({
        reportId: report1,
        email: "ALICE@EXAMPLE.COM",
        companyName: "Acme Corp",
        role: "CTO",
        monthlySpendBand: "1000-5000",
        marketingConsent: true,
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(2);
    expect(fulfilled[0].value.email).toBe("alice@example.com");
    for (const fail of rejected) {
      expect(fail.reason).toBeInstanceOf(DuplicateRecordError);
    }

    expect(await leadsRepository.existsByEmail("  ALICE@example.COM ", report1)).toBe(
      true
    );
    expect(await leadsRepository.existsByEmail("alice@example.com", report2)).toBe(
      false
    );
  });

  it("allows same normalized email across distinct reports without leaking across reports", async () => {
    await leadsRepository.create({
      reportId: report1,
      email: "user@example.com",
      companyName: "Org 1",
      role: null,
      monthlySpendBand: "100-500",
      marketingConsent: true,
    });
    await leadsRepository.create({
      reportId: report2,
      email: "USER@example.com",
      companyName: "Org 2",
      role: null,
      monthlySpendBand: "5000+",
      marketingConsent: false,
    });

    const leads1 = await leadsRepository.getByReportId(report1);
    const leads2 = await leadsRepository.getByReportId(report2);

    expect(leads1).toHaveLength(1);
    expect(leads1[0].reportId).toBe(report1);
    expect(leads1[0].companyName).toBe("Org 1");

    expect(leads2).toHaveLength(1);
    expect(leads2[0].reportId).toBe(report2);
    expect(leads2[0].companyName).toBe("Org 2");
  });

  it("throws DatabaseOperationError on unexpected Supabase query errors", async () => {
    mockFrom.mockReturnValueOnce({
      select: () => ({
        eq: () => ({
          order: async () => ({
            data: null,
            error: { code: "42501", message: "permission denied" },
          }),
        }),
      }),
    });

    await expect(leadsRepository.getByReportId(report1)).rejects.toThrow(
      DatabaseOperationError
    );
  });
});
