import { NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MISSING_ENV_MESSAGE =
  "BetterAuth requires MONGODB_URI, BETTER_AUTH_SECRET (or JWT_SECRET), and BETTER_AUTH_URL in the Vercel Dashboard.";

const describeConfigError = (error: unknown) => {
  const message = (error as Error)?.message || "";
  if (/MONGODB_URI|BETTER_AUTH_SECRET|JWT_SECRET|BETTER_AUTH_URL/.test(message)) {
    return { status: 503, message: MISSING_ENV_MESSAGE, code: "AUTH_CONFIG_MISSING" };
  }
  return {
    status: 500,
    message: "Authentication service unavailable. Check Vercel function logs.",
    code: "AUTH_SERVICE_UNAVAILABLE",
  };
};

async function handleAuthRequest(req: Request, method: "GET" | "POST") {
  try {
    const auth = await getAuth();
    const handlers = toNextJsHandler(auth);
    return method === "GET" ? handlers.GET(req) : handlers.POST(req);
  } catch (error) {
    console.error("[ECO-Buy Auth] /api/auth request failed:", error);
    const { status, message, code } = describeConfigError(error);
    return NextResponse.json({ success: false, message, code }, { status });
  }
}

export async function GET(req: Request) {
  return handleAuthRequest(req, "GET");
}

export async function POST(req: Request) {
  return handleAuthRequest(req, "POST");
}

export async function OPTIONS(req: Request) {
  const origin = req.headers.get("origin");
  const allowOrigin = origin && (origin === "http://localhost:3000" || origin.endsWith(".vercel.app"))
    ? origin
    : null;
  return new Response(null, {
    status: 204,
    headers: {
      ...(allowOrigin ? { "Access-Control-Allow-Origin": allowOrigin, Vary: "Origin" } : {}),
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
