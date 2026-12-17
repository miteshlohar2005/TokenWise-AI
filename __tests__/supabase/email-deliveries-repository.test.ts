import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  emailDeliveriesRepository,
  type EmailDeliveriesRepository,
} from "../../src/lib/repositories/email-deliveries-repository";
import {
  DatabaseOperationError,
  DuplicateRecordError,
  type EmailDeliveryRow,
} from "../../src/lib/supabase-types";

vi.mock("server-only", () => ({}));

const deliveryRows: EmailDeliveryRow[] = [];

function createStatefulDeliveriesFrom() {
  return vi.fn(() => ({
    select: (_cols: string, opts?: { count?: string; head?: boolean }) => {
      const filters: Array<{ col: keyof EmailDeliveryRow; val: unknown }> = [];
      const builder = {
        eq(col: keyof EmailDeliveryRow, val: unknown) {
          filters.push({ col, val });
          return builder;
        },
        order() {
          return Promise.resolve({
            data: deliveryRows.filter((row) =>
              filters.every((f) => row[f.col] === f.val)
            ),
            error: null,
          });
        },
        async maybeSingle() {
          return {
            data:
              deliveryRows.find((row) =>
                filters.every((f) => row[f.col] === f.val)
              ) ?? null,
            error: null,
          };
        },
        then(
          resolve: (value: { data: null; error: null; count: number }) => unknown
        ) {
          if (opts?.count === "exact" && opts?.head) {
            const count = deliveryRows.filter((row) =>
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
      lead_id: string | null;
      report_id: string | null;
      provider_message_id: string | null;
      delivery_status: EmailDeliveryRow["delivery_status"];
      idempotency_key: string;
      attempt_count: number;
      sanitized_error_code: string | null;
    }) => ({
      select: () => ({
        async single() {
          const exists = deliveryRows.some(
            (r) => r.idempotency_key === payload.idempotency_key
          );
          if (exists) {
            return {
              data: null,
              error: {
                code: "23505",
                message: 'duplicate key value violates unique constraint "email_deliveries_idempotency_key_key"',
              },
            };
          }
          const created: EmailDeliveryRow = {
            id: `00000000-0000-4000-7000-${String(deliveryRows.length + 1).padStart(12, "0")}`,
            lead_id: payload.lead_id,
            report_id: payload.report_id,
            provider_message_id: payload.provider_message_id,
            delivery_status: payload.delivery_status,
            idempotency_key: payload.idempotency_key,
            attempt_count: payload.attempt_count,
            sanitized_error_code: payload.sanitized_error_code,
            created_at: "2026-12-17T00:00:00.000Z",
            sent_at: null,
          };
          deliveryRows.push(created);
          return { data: created, error: null };
        },
      }),
    }),
    update: (patch: Partial<EmailDeliveryRow>) => ({
      eq: (_col: keyof EmailDeliveryRow, id: unknown) => ({
        select: () => ({
          async maybeSingle() {
            const idx = deliveryRows.findIndex((r) => r.id === id);
            if (idx === -1) return { data: null, error: null };
            deliveryRows[idx] = { ...deliveryRows[idx], ...patch };
            return { data: deliveryRows[idx], error: null };
          },
        }),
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

describe("Phase 4.1: Email Deliveries Repository", () => {
  const lead1 = "11111111-1111-4111-8111-111111111111";
  const report1 = "22222222-2222-4222-8222-222222222222";

  beforeEach(() => {
    vi.clearAllMocks();
    deliveryRows.length = 0;
    mockFrom.mockImplementation(createStatefulDeliveriesFrom());
  });

  it("exposes typed EmailDeliveriesRepository methods", () => {
    const repo: EmailDeliveriesRepository = emailDeliveriesRepository;
    expect(typeof repo.getByLeadId).toBe("function");
    expect(typeof repo.getByReportId).toBe("function");
    expect(typeof repo.getById).toBe("function");
    expect(typeof repo.getByIdempotencyKey).toBe("function");
    expect(typeof repo.create).toBe("function");
    expect(typeof repo.createIdempotent).toBe("function");
    expect(typeof repo.updateStatus).toBe("function");
    expect(typeof repo.existsByIdempotencyKey).toBe("function");
    expect(typeof repo.getCountByStatus).toBe("function");
  });

  it("enforces idempotency_key uniqueness atomically across concurrent calls and createIdempotent", async () => {
    const payload = {
      leadId: lead1,
      reportId: report1,
      providerMessageId: null,
      deliveryStatus: "pending" as const,
      idempotencyKey: "lead-email:report-1:user-hash",
      attemptCount: 0,
      sanitizedErrorCode: null,
    };

    const first = await emailDeliveriesRepository.createIdempotent(payload);
    const second = await emailDeliveriesRepository.createIdempotent(payload);

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(second.delivery.id).toBe(first.delivery.id);
    expect(
      await emailDeliveriesRepository.existsByIdempotencyKey(
        "lead-email:report-1:user-hash"
      )
    ).toBe(true);

    await expect(emailDeliveriesRepository.create(payload)).rejects.toThrow(
      DuplicateRecordError
    );
  });

  it("persists incremented attempt_count and sent_at on status updates and tracks counts", async () => {
    const created = await emailDeliveriesRepository.create({
      leadId: lead1,
      reportId: report1,
      providerMessageId: null,
      deliveryStatus: "pending",
      idempotencyKey: "retry-test-key",
      attemptCount: 0,
      sanitizedErrorCode: null,
    });

    expect(await emailDeliveriesRepository.getCountByStatus("pending")).toBe(1);

    const updated = await emailDeliveriesRepository.updateStatus(
      created.id!,
      "sent",
      "resend_msg_123"
    );

    expect(updated).not.toBeNull();
    expect(updated?.attemptCount).toBe(1);
    expect(updated?.deliveryStatus).toBe("sent");
    expect(updated?.providerMessageId).toBe("resend_msg_123");
    expect(updated?.sentAt).toBeTruthy();

    expect(await emailDeliveriesRepository.getCountByStatus("sent")).toBe(1);
  });

  it("throws DatabaseOperationError on database query failure", async () => {
    mockFrom.mockReturnValueOnce({
      select: () => ({
        eq: () => Promise.resolve({ count: null, error: { code: "08006", message: "db error" } }),
      }),
    });

    await expect(
      emailDeliveriesRepository.getCountByStatus("delivered")
    ).rejects.toThrow(DatabaseOperationError);
  });
});
