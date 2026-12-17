import { createHash } from "node:crypto";

/**
 * Recursive canonical serializer for deterministic hashing.
 *
 * Provides deterministic serialization of arbitrary JSON-like objects for
 * cryptographic fingerprinting. Handles nested structures and arrays.
 *
 * Security: Rejects NaN, Infinity, and other unsupported values that could
 * cause collisions or security issues.
 */
export interface SerializationOptions {
  /** Maximum depth for recursive serialization */
  maxDepth?: number;
  /** Prevent infinite recursion from circular references */
  maxArrayElements?: number;
  /** Include enum-like fields in sorting order */
  includeTypes?: boolean;
}

const DEFAULT_OPTIONS: Required<SerializationOptions> = {
  maxDepth: 20,
  maxArrayElements: 10000,
  includeTypes: true,
};

/**
 * Recursively serializes an object/array into a canonical string.
 *
 * @param value - The value to serialize (object, array, primitive)
 * @param options - Serialization options
 * @param depth - Current recursion depth (internal use)
 * @param path - Current serialization path for error reporting (internal use)
 * @returns Canonical string representation of the value
 *
 * @throws Error for circular references or values that cannot be serialized
 */
function serializeValue(
  value: unknown,
  options: Required<SerializationOptions>,
  depth: number = 0,
  path: string = ""
): string {
  // Guard against recursion depth
  if (depth > options.maxDepth) {
    throw new Error(
      `Serialization depth exceeded maximum of ${options.maxDepth} at key: ${path}`
    );
  }

  // Handle null/undefined
  if (value === null || value === undefined) {
    return "null";
  }

  // Handle primitives
  if (typeof value === "string") {
    return `"str:${escapeString(value)}"`;
  }

  if (typeof value === "number") {
    // Reject NaN and Infinity
    if (!Number.isFinite(value)) {
      throw new Error(`Cannot serialize non-finite number: ${value} at key: ${path}`);
    }
    return `num:${value}`;
  }

  if (typeof value === "boolean") {
    return value ? "bool:true" : "bool:false";
  }

  // Handle arrays
  if (Array.isArray(value)) {
    // Guard against excessively large arrays
    if (value.length > options.maxArrayElements) {
      throw new Error(
        `Array exceeds maximum size of ${options.maxArrayElements} at key: ${path}`
      );
    }

    // Serialize each array element (arrays don't need sorting)
    const elements: string[] = [];
    for (let i = 0; i < value.length; i++) {
      elements.push(
        serializeValue(value[i], options, depth + 1, `${path}[${i}]`)
      );
    }
    return `arr[${elements.join(",")}]`;
  }

  // Handle objects
  if (typeof value === "object") {
    // Reject arrays that were incorrectly caught
    if (Array.isArray(value)) {
      return `arr[${Array.from(value).map((v, i) =>
        serializeValue(v, options, depth + 1, `${path}[${i}]`)
      ).join(",")}]`;
    }

    const sortedEntries = Object.entries(value)
      .filter(([, val]) => val !== undefined)
      .sort(([keyA], [keyB]) => keyA.localeCompare(keyB))
      .map(([key, val]) => {
        const serialized = serializeValue(
          val,
          options,
          depth + 1,
          `${path ? `${path}.` : ""}${key}`
        );
        return `${key}:${serialized}`;
      });

    return `obj{${sortedEntries.join(",")}}`;
  }

  // Reject unknown types
  throw new Error(`Cannot serialize type: ${typeof value} at key: ${path}`);
}

/**
 * Escapes special characters in strings for canonical comparison.
 */
function escapeString(str: string): string {
  return str.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");
}

/**
 * Serializes a value to a canonical format using recursion and sorting.
 *
 * @param value - Value to serialize (object, array, or primitive)
 * @param options - Serialization options
 * @returns Canonical string representation
 *
 * @example
 * serializeCanonical({ sort: [3, 1, 2], nested: { z: 1, a: 2 } })
 * // Returns: 'obj{sort:arr[num:3,num:1,num:2],nested:obj{a:num:2,z:num:1}}'
 */
export function serializeCanonical(
  value: unknown,
  options: SerializationOptions = {}
): string {
  const validatedOptions = { ...DEFAULT_OPTIONS, ...options };

  try {
    return serializeValue(value, validatedOptions);
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Canonical serialization failed: ${error.message}`);
    }
    throw new Error("Canonical serialization failed with unknown error");
  }
}

/**
 * Generates a synchronous SHA-256 hex digest from recursive canonical serialization.
 */
export function generateSHA256Fingerprint(value: unknown): string {
  const serialized = serializeCanonical(value);
  return createHash("sha256").update(serialized).digest("hex");
}

// Export component types for testing - kept minimal
// export { ComponentType };