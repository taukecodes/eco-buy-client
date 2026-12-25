import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { getAuth } from "@/lib/auth";
import {
  buildAssistantSystemPrompt,
  fetchLiveCatalogContext,
} from "@/lib/ai/website-context";
import { sanitizeAssistantReply } from "@/lib/ai/assistant-format";
import { getExpressBaseUrl } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_MESSAGES = 12;
const CHAT_PERSISTENCE_CONFIG = { store: false };

async function isRequestAuthenticated(req) {
  try {
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: req.headers });
    if (session?.user) {
      return true;
    }
  } catch {
    // check bearer header fallback against Express API
  }

  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    try {
      const verifyRes = await fetch(`${getExpressBaseUrl()}/users/me`, {
        headers: { Authorization: authHeader },
        cache: "no-store",
      });
      if (verifyRes.ok) return true;
    } catch {
      return false;
    }
  }

  return false;
}

export async function POST(req) {
  try {
    if (process.env.CHATBOT_REQUIRE_AUTH === "true") {
      const authed = await isRequestAuthenticated(req);
      if (!authed) {
        return NextResponse.json(
          {
            success: false,
            message: "Authentication is required to use ECO-Buy Assistant.",
            code: "UNAUTHORIZED",
          },
          { status: 401 }
        );
      }
    }

    const body = await req.json().catch(() => null);
    const messages = body?.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "At least one chat message is required.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    if (messages.length > MAX_MESSAGES) {
      return NextResponse.json(
        {
          success: false,
          message: `Maximum ${MAX_MESSAGES} messages allowed per request.`,
          code: "MAX_MESSAGES_EXCEEDED",
        },
        { status: 400 }
      );
    }

    const normalizedMessages = [];
    for (const msg of messages) {
      const text = typeof msg?.content === "string" ? msg.content.trim() : "";
      if (!text || text.length > 1500) {
        return NextResponse.json(
          {
            success: false,
            message: "Each message must be 1 to 1500 characters.",
            code: "VALIDATION_ERROR",
          },
          { status: 400 }
        );
      }
      const role = msg?.role === "assistant" || msg?.role === "model" ? "model" : "user";
      normalizedMessages.push({
        role,
        parts: [{ text }],
      });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          message: "ECO-Buy Assistant AI service is not configured yet (missing GEMINI_API_KEY).",
          code: "AI_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const latestUserMsg =
      [...normalizedMessages].reverse().find((m) => m.role === "user")?.parts?.[0]?.text || "";
    const liveCatalog = await fetchLiveCatalogContext(latestUserMsg);
    const systemInstruction = buildAssistantSystemPrompt(liveCatalog);

    const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model,
      contents: normalizedMessages,
      config: {
        ...CHAT_PERSISTENCE_CONFIG,
        systemInstruction,
        temperature: 0.2,
        maxOutputTokens: 500,
      },
    });

    const reply = sanitizeAssistantReply(
      response?.text?.trim() ||
        "I could not generate a response right now. Please browse /listings or contact support."
    );

    return NextResponse.json({
      success: true,
      data: {
        reply,
        model,
        store: CHAT_PERSISTENCE_CONFIG.store,
      },
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "ECO-Buy Assistant is temporarily unavailable. Please try again or browse /listings.",
        code: "CHAT_ERROR",
      },
      { status: 500 }
    );
  }
}
