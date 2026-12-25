import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { bearer, jwt } from "better-auth/plugins";
import type { Db } from "mongodb";
import { getServerMongoDb } from "./db";

const GLOBAL_KEY = "__ecoBuyBetterAuth";

const resolveBaseUrl = () => {
  const configured =
    process.env.BETTER_AUTH_URL?.trim() || process.env.NEXT_PUBLIC_BETTER_AUTH_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  if (process.env.VERCEL_URL?.trim()) return `https://${process.env.VERCEL_URL.trim()}`;
  return "http://localhost:3000";
};

const resolveTrustedOrigins = (baseURL: string) => {
  const origins = [
    baseURL,
    "http://localhost:3000",
    "https://eco-buy-client.vercel.app",
    "https://*.vercel.app",
    process.env.NEXT_PUBLIC_API_URL?.trim(),
    ...(process.env.ALLOWED_ORIGINS || "").split(",").map((o) => o.trim()),
  ].filter((o): o is string => Boolean(o));
  return Array.from(new Set(origins));
};

function createBetterAuthInstance(db: Db) {
  const baseURL = resolveBaseUrl();
  const secret =
    process.env.BETTER_AUTH_SECRET?.trim() || process.env.JWT_SECRET?.trim();

  if (!secret) {
    console.error(
      "[ECO-Buy Auth] Missing BETTER_AUTH_SECRET (and JWT_SECRET). Set it in the Vercel Dashboard; authentication will fail."
    );
  }
  if (!process.env.MONGODB_URI?.trim()) {
    console.error("[ECO-Buy Auth] Missing MONGODB_URI. Set it in the Vercel Dashboard.");
  }

  const isSecureContext = baseURL.startsWith("https://");

  return betterAuth({
    appName: "ECO-Buy",
    baseURL,
    secret,
    database: mongodbAdapter(db),
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
    },
    user: {
      modelName: "users",
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "user",
          input: true,
        },
        sellerStatus: {
          type: "string",
          required: false,
          input: true,
        },
        status: {
          type: "string",
          required: false,
          defaultValue: "active",
          input: false,
        },
        storeName: {
          type: "string",
          required: false,
          input: true,
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const isSellerIntent = user.role === "seller";
            return {
              data: {
                ...user,
                role: isSellerIntent ? "seller" : "user",
                sellerStatus: isSellerIntent ? "pending" : null,
                status: "active",
              },
            };
          },
        },
      },
    },
    plugins: [
      bearer(),
      jwt({
        jwt: {
          expirationTime: "7d",
        },
      }),
    ],
    trustedOrigins: resolveTrustedOrigins(baseURL),
    advanced: {
      defaultCookieAttributes: isSecureContext
        ? {
            secure: true,
            sameSite: "none",
            partitioned: true,
            httpOnly: true,
            path: "/",
          }
        : {
            secure: false,
            sameSite: "lax",
            httpOnly: true,
            path: "/",
          },
    },
  });
}

type BetterAuthInstance = ReturnType<typeof createBetterAuthInstance>;

interface AuthCache {
  key: string;
  instance: BetterAuthInstance | null;
}

const getCache = (): AuthCache => {
  const g = globalThis as unknown as Record<string, AuthCache | undefined>;
  if (!g[GLOBAL_KEY]) {
    g[GLOBAL_KEY] = { key: "", instance: null };
  }
  return g[GLOBAL_KEY];
};

export async function getAuth(): Promise<BetterAuthInstance> {
  const baseURL = resolveBaseUrl();
  const secret = process.env.BETTER_AUTH_SECRET?.trim() || process.env.JWT_SECRET?.trim();
  const cache = getCache();
  const key = `${baseURL}|${secret ? "configured" : "missing"}`;

  if (cache.instance && cache.key === key) {
    return cache.instance;
  }

  const { db } = await getServerMongoDb();
  const instance = createBetterAuthInstance(db);
  cache.key = key;
  cache.instance = instance;
  return instance;
}
