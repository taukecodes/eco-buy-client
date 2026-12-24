import { NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handleAuthRequest(req: Request, method: "GET" | "POST") {
  try {
    const auth = await getAuth();
    const handlers = toNextJsHandler(auth);
    return method === "GET" ? handlers.GET(req) : handlers.POST(req);
  } catch (error) {
    const message =
      (error as Error)?.message?.includes("MONGODB_URI")
        ? "BetterAuth MongoDB connection is not configured in .env.local."
        : (error as Error)?.message || "Authentication service unavailable.";
    return NextResponse.json(
      { success: false, message, code: "AUTH_SERVICE_UNAVAILABLE" },
      { status: 503 }
    );
  }
}

export async function GET(req: Request) {
  return handleAuthRequest(req, "GET");
}

export async function POST(req: Request) {
  return handleAuthRequest(req, "POST");
}
