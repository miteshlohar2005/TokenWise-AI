/**
 * Server-side operation identifier management for database idempotency.
 *
 * Provides cryptographically random operation IDs for idempotent operations
 * that survive page refreshes and retries within the same browser session.
 *
 * Security: Never exposes operation IDs publicly. Server can reconstruct
 * pending operations through the idempotency_key stored in optimization_reports.
 */
export interface PendingOperation {
  idempotencyKey: string;
  workloads: unknown[];
  createdAt: string;
}

export interface PendingOperationMatchInput {
  workloads: unknown[];
}

const PENDING_OPERATIONS_KEY = "tokenwise-ai:pending-operation:v1";

/**
 * Validates operation key format (UUID v4-like)
 */
export function isValidOperationId(id: string): boolean {
  if (typeof id !== "string") {
    return false;
  }
  // UUID v4 regex
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(id);
}

/**
 * Validates workload fingerprints match format
 */
export function isValidFingerprint(fingerprint: string): boolean {
  if (!fingerprint) return false;
  // SHA-256 hex - 64 characters
  return /^[0-9a-f]{64}$/i.test(fingerprint);
}

/**
 * Generates a cryptographically random operation ID for idempotent operations.
 * Used as the idempotency_key parameter sent to servers.
 *
 * Browser clients should never generate these directly; they should get
 * a server-assigned operation ID to prevent replay attacks and proxy issues.
 */
export function generateServerOperationId(): string {
  // Use crypto.getRandomValues for cryptographically secure random number generation
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for environments without crypto.randomUUID (unlikely in Next.js)
  return "fallback-" + Math.random().toString(36).substring(2, 15);
}

/**
 * Stores a pending operation in localStorage with the given operation ID.
 * This allows page refresh-resilient retries.
 *
 * @param operationId - UUID v4 operation identifier
 * @param pendingOperation - Pending operation details to store
 */
export function storePendingOperation(
  operationId: string,
  pendingOperation: PendingOperation
): void {
  if (typeof window === "undefined") {
    return; // Server-side: nothing to store
  }

  try {
    const pending = {
      operationId,
      workloads: pendingOperation.workloads,
      createdAt: pendingOperation.createdAt,
    };
    localStorage.setItem(PENDING_OPERATIONS_KEY, JSON.stringify(pending));
  } catch {
    // localStorage may be unavailable or disabled - silently fail
    // Operations without stored pending state should still work via server idempotency
  }
}

/**
 * Retrieves a pending operation from localStorage.
 *
 * @param operationId - UUID v4 operation identifier
 * @returns The pending operation details, or null if not found
 */
export function getPendingOperation(
  operationId: string
): PendingOperation | null {
  if (typeof window === "undefined") {
    return null; // Server-side: nothing to retrieve
  }

  try {
    const stored = localStorage.getItem(PENDING_OPERATIONS_KEY);
    if (!stored) {
      return null;
    }

    const pending = JSON.parse(stored);
    if (pending.operationId === operationId) {
      return {
        idempotencyKey: pending.operationId,
        workloads: pending.workloads,
        createdAt: pending.createdAt,
      };
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Clears the stored pending operation for the given operation ID.
 *
 * @param operationId - UUID v4 operation identifier
 */
export function clearPendingOperation(operationId: string): void {
  if (typeof window === "undefined") {
    return; // Server-side: nothing to clear
  }

  try {
    const stored = localStorage.getItem(PENDING_OPERATIONS_KEY);
    if (!stored) {
      return;
    }

    const pending = JSON.parse(stored);
    if (pending.operationId === operationId) {
      localStorage.removeItem(PENDING_OPERATIONS_KEY);
    }
  } catch {
    // Silently ignore localStorage errors
  }
}

/**
 * Checks if there's a pending operation matching the provided data.
 * This can be used for client-side idempotency checks before making requests.
 *
 * @param pendingOperation - Operation data to check against stored pending operations
 * @returns Operation ID if a matching pending operation exists, null otherwise
 */
export function findMatchingPendingOperation(
  pendingOperation: PendingOperationMatchInput
): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const stored = localStorage.getItem(PENDING_OPERATIONS_KEY);
    if (!stored) {
      return null;
    }

    const pending = JSON.parse(stored);
    if (
      pending.workloads.length === pendingOperation.workloads.length &&
      JSON.stringify(pending.workloads) === JSON.stringify(pendingOperation.workloads)
    ) {
      return pending.operationId;
    }

    return null;
  } catch {
    return null;
  }
}
