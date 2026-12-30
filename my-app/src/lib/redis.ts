import Redis from "ioredis";

const globalForRedis = globalThis as unknown as {
  redisClient: Redis | null | undefined;
  redisDisabledUntil: number | undefined;
};

const REDIS_RETRY_COOLDOWN_MS = 15_000;

/**
 * Resolves the Redis connection URL for `ioredis` (TCP / TLS protocol).
 *
 * Priority:
 *  1. `REDIS_URL` (standard `redis://` or `rediss://` URL, e.g. local Redis or Upstash TCP URL)
 *  2. Derived from `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`:
 *     `https://<host>.upstash.io` + `<token>` -> `rediss://default:<token>@<host>:6379`
 */
function resolveRedisConnection(): {
  url: string;
  isTls: boolean;
  servername?: string;
} | null {
  const directUrl = process.env.REDIS_URL?.trim();
  if (directUrl) {
    try {
      const parsed = new URL(directUrl);
      const isTls = parsed.protocol === "rediss:";
      return {
        url: directUrl,
        isTls,
        servername: isTls ? parsed.hostname : undefined,
      };
    } catch {
      console.warn("[Redis] Invalid REDIS_URL format.");
      return null;
    }
  }

  const upstashRestUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (upstashRestUrl && upstashToken) {
    try {
      const parsed = new URL(upstashRestUrl);
      const host = parsed.hostname;
      if (!host) return null;

      return {
        url: `rediss://default:${encodeURIComponent(upstashToken)}@${host}:6379`,
        isTls: true,
        servername: host,
      };
    } catch {
      console.warn("[Redis] Invalid UPSTASH_REDIS_REST_URL format.");
      return null;
    }
  }

  return null;
}

export function isRedisConfigured(): boolean {
  return resolveRedisConnection() !== null;
}

/**
 * Returns a shared `ioredis` client configured for Upstash Redis Cloud (TLS)
 * or a standard `REDIS_URL`. Falls back cleanly to `null` when unconfigured or
 * temporarily unreachable.
 */
export function getRedisClient(): Redis | null {
  const conn = resolveRedisConnection();
  if (!conn) {
    return null;
  }

  const now = Date.now();
  if (
    globalForRedis.redisDisabledUntil &&
    now < globalForRedis.redisDisabledUntil
  ) {
    return null;
  }

  if (globalForRedis.redisClient) {
    return globalForRedis.redisClient;
  }

  const client = new Redis(conn.url, {
    lazyConnect: true,
    maxRetriesPerRequest: 2,
    connectTimeout: 5000,
    commandTimeout: 3000,
    enableOfflineQueue: false,
    ...(conn.isTls
      ? {
          tls: conn.servername ? { servername: conn.servername } : {},
        }
      : {}),
    retryStrategy(times) {
      if (times > 3) {
        globalForRedis.redisDisabledUntil = Date.now() + REDIS_RETRY_COOLDOWN_MS;
        return null;
      }
      return Math.min(times * 250, 1500);
    },
  });

  client.on("error", (err) => {
    globalForRedis.redisDisabledUntil = Date.now() + REDIS_RETRY_COOLDOWN_MS;
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        "[Redis] Connection unavailable, using DB fallback:",
        err.message
      );
    }
  });

  client.on("ready", () => {
    globalForRedis.redisDisabledUntil = undefined;
  });

  globalForRedis.redisClient = client;
  return client;
}

/**
 * Ensures the `ioredis` client is connected and ready.
 * Returns the ready client or `null` if unavailable.
 */
export async function getReadyRedis(): Promise<Redis | null> {
  const client = getRedisClient();
  if (!client) return null;

  try {
    if (
      client.status === "wait" ||
      client.status === "close" ||
      client.status === "end"
    ) {
      await client.connect();
    }

    if (client.status !== "ready") {
      return null;
    }

    return client;
  } catch {
    globalForRedis.redisDisabledUntil = Date.now() + REDIS_RETRY_COOLDOWN_MS;
    return null;
  }
}
