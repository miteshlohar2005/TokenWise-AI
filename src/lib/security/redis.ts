import Redis from "ioredis";

export interface RedisMultiPipeline {
  incr: (key: string) => RedisMultiPipeline;
  pexpire: (key: string, ms: number) => RedisMultiPipeline;
  pttl: (key: string) => RedisMultiPipeline;
  exec: () => Promise<Array<[Error | null, unknown]> | null>;
}

export interface RedisClientAdapter {
  ping: () => Promise<string>;
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string | number) => Promise<string | null>;
  del: (key: string) => Promise<number>;
  incr: (key: string) => Promise<number>;
  pexpire: (key: string, ms: number) => Promise<number>;
  pttl: (key: string) => Promise<number>;
  hgetall: (key: string) => Promise<Record<string, string>>;
  eval: (
    script: string,
    numkeys: number,
    ...args: Array<string | number>
  ) => Promise<unknown>;
  multi: () => RedisMultiPipeline;
  quit: () => Promise<string>;
}

let cachedClient: RedisClientAdapter | null = null;
let cachedConfigSignature: string | null = null;

function stripSurroundingQuotes(value: string): string {
  return value.trim().replace(/^['"]|['"]$/g, "");
}

function parseHgetallResult(raw: unknown): Record<string, string> {
  if (Array.isArray(raw)) {
    const out: Record<string, string> = {};
    for (let i = 0; i + 1 < raw.length; i += 2) {
      out[String(raw[i])] = String(raw[i + 1]);
    }
    return out;
  }
  if (raw && typeof raw === "object") {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) {
      out[k] = String(v);
    }
    return out;
  }
  return {};
}

function createUpstashRestAdapter(
  restUrl: string,
  restToken: string
): RedisClientAdapter {
  const baseUrl = restUrl.replace(/\/+$/, "");

  const executeCommand = async (
    command: Array<string | number>
  ): Promise<unknown> => {
    const response = await fetch(baseUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${restToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Upstash REST request failed with status ${response.status}`);
    }

    const payload = (await response.json()) as {
      result?: unknown;
      error?: string;
    };

    if (payload.error) {
      throw new Error(payload.error);
    }

    return payload.result;
  };

  const executePipeline = async (
    commands: Array<Array<string | number>>
  ): Promise<Array<[Error | null, unknown]>> => {
    const response = await fetch(`${baseUrl}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${restToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(
        `Upstash REST pipeline failed with status ${response.status}`
      );
    }

    const payload = (await response.json()) as Array<{
      result?: unknown;
      error?: string;
    }>;

    return payload.map((item) =>
      item.error ? [new Error(item.error), null] : [null, item.result]
    );
  };

  return {
    async ping() {
      const res = await executeCommand(["PING"]);
      return String(res ?? "");
    },
    async get(key: string) {
      const res = await executeCommand(["GET", key]);
      return res === null || res === undefined ? null : String(res);
    },
    async set(key: string, value: string | number) {
      const res = await executeCommand(["SET", key, String(value)]);
      return res === null || res === undefined ? null : String(res);
    },
    async del(key: string) {
      const res = await executeCommand(["DEL", key]);
      return Number(res) || 0;
    },
    async incr(key: string) {
      const res = await executeCommand(["INCR", key]);
      return Number(res) || 0;
    },
    async pexpire(key: string, ms: number) {
      const res = await executeCommand(["PEXPIRE", key, ms]);
      return Number(res) || 0;
    },
    async pttl(key: string) {
      const res = await executeCommand(["PTTL", key]);
      return Number(res) || 0;
    },
    async hgetall(key: string) {
      const res = await executeCommand(["HGETALL", key]);
      return parseHgetallResult(res);
    },
    async eval(script: string, numkeys: number, ...args: Array<string | number>) {
      return executeCommand(["EVAL", script, numkeys, ...args]);
    },
    multi() {
      const queue: Array<Array<string | number>> = [];
      const pipeline: RedisMultiPipeline = {
        incr(key: string) {
          queue.push(["INCR", key]);
          return pipeline;
        },
        pexpire(key: string, ms: number) {
          queue.push(["PEXPIRE", key, ms]);
          return pipeline;
        },
        pttl(key: string) {
          queue.push(["PTTL", key]);
          return pipeline;
        },
        async exec() {
          if (queue.length === 0) return [];
          return executePipeline(queue);
        },
      };
      return pipeline;
    },
    async quit() {
      return "OK";
    },
  };
}

export function getRedisClient(): RedisClientAdapter | null {
  const rawUrl = process.env.UPSTASH_REDIS_REST_URL;
  const rawToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!rawUrl || !rawToken) {
    return null;
  }

  const url = stripSurroundingQuotes(rawUrl);
  const token = stripSurroundingQuotes(rawToken);
  if (!url || !token) {
    return null;
  }

  const signature = `${url}|${token.length}`;
  if (cachedClient && cachedConfigSignature === signature) {
    return cachedClient;
  }

  try {
    if (url.startsWith("https://") || url.startsWith("http://")) {
      cachedClient = createUpstashRestAdapter(url, token);
      cachedConfigSignature = signature;
      return cachedClient;
    }

    const ioredisClient = new Redis(url, {
      password: token,
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 5000,
    });
    cachedClient = ioredisClient as unknown as RedisClientAdapter;
    cachedConfigSignature = signature;
    return cachedClient;
  } catch {
    return null;
  }
}

export async function isRedisAvailable(): Promise<boolean> {
  const client = getRedisClient();
  if (!client) {
    return false;
  }

  try {
    const reply = await client.ping();
    return reply.toUpperCase() === "PONG";
  } catch {
    return false;
  }
}

export async function closeRedis(): Promise<void> {
  if (cachedClient) {
    await cachedClient.quit();
    cachedClient = null;
    cachedConfigSignature = null;
  }
}
