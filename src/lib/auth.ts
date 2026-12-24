import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { bearer, jwt } from "better-auth/plugins";
import type { Db } from "mongodb";
import { getServerMongoDb } from "./db";

function createBetterAuthInstance(db: Db) {
  const baseURL = process.env.BETTER_AUTH_URL?.trim() || "http://localhost:3000";
  const secret =
    process.env.BETTER_AUTH_SECRET?.trim() || process.env.JWT_SECRET?.trim();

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
    trustedOrigins: [
      baseURL,
      process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000",
    ],
  });
}

type BetterAuthInstance = ReturnType<typeof createBetterAuthInstance>;
let cachedAuth: BetterAuthInstance | null = null;

export async function getAuth(): Promise<BetterAuthInstance> {
  if (cachedAuth) return cachedAuth;
  const { db } = await getServerMongoDb();
  cachedAuth = createBetterAuthInstance(db);
  return cachedAuth;
}
