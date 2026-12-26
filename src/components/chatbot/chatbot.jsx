"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Loader2, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { getStoredBearerToken } from "@/lib/api";
import {
  sanitizeAssistantReply,
  splitAssistantSegments,
} from "@/lib/ai/assistant-format";

const STARTER_PROMPTS = [
  "What categories are on ECO-Buy?",
  "How do I become a seller?",
  "How does Stripe checkout work?",
  "Show available pre-owned items",
];

const MAX_CLIENT_MESSAGES = 12;

export function EcoBuyChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi! I am the ECO-Buy Assistant. Ask me about live pre-owned listings, categories, seller onboarding, or order & Stripe payment steps.",
    },
  ]);

  const listEndRef = useRef(null);

  const renderAssistantContent = (content) =>
    splitAssistantSegments(sanitizeAssistantReply(content)).map((segment, i) =>
      segment.type === "link" ? (
        <Link
          key={i}
          href={segment.href}
          onClick={() => setOpen(false)}
          className="font-semibold text-emerald-700 underline decoration-emerald-300 underline-offset-2 hover:text-emerald-900"
        >
          {segment.href}
        </Link>
      ) : (
        <React.Fragment key={i}>{segment.text}</React.Fragment>
      ),
    );

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const sendMessage = async (textToSend) => {
    const cleanText = String(textToSend || "").trim();
    if (!cleanText || sending) return;

    const nextMessages = [
      ...messages,
      { role: "user", content: cleanText },
    ].slice(-MAX_CLIENT_MESSAGES);
    setMessages(nextMessages);
    setInput("");
    setSending(true);
    setNeedsAuth(false);

    try {
      const token = getStoredBearerToken();
      const res = await fetch("/api/chat", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const payload = await res.json().catch(() => null);

      if (res.status === 401) {
        setNeedsAuth(true);
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content:
              "Please sign in to your ECO-Buy account to chat with the assistant.",
          },
        ]);
        return;
      }

      if (!res.ok || !payload?.data?.reply) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content:
              payload?.message ||
              "ECO-Buy Assistant is temporarily unavailable. You can still browse /listings directly.",
          },
        ]);
        return;
      }

      setMessages((prev) =>
        [...prev, { role: "assistant", content: payload.data.reply }].slice(
          -MAX_CLIENT_MESSAGES,
        ),
      );
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Network error while contacting ECO-Buy Assistant. Please try again.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="mb-3 w-[calc(100vw-2.5rem)] sm:w-96 rounded-3xl border border-stone-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[540px]"
          >
            <div className="px-5 py-3.5 bg-emerald-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl bg-emerald-400 text-emerald-950 flex items-center justify-center">
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold leading-tight">
                    ECO-Buy Assistant
                  </p>
                  <p className="text-[11px] text-emerald-200/80 flex items-center gap-1">
                    <Sparkles className="h-3 w-3" /> Grounded in live
                    marketplace data
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-xl hover:bg-emerald-900 text-emerald-100 cursor-pointer"
                aria-label="Close ECO-Buy Assistant"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-stone-50/70">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === "user"
                        ? "bg-emerald-700 text-white rounded-br-xs"
                        : "bg-white border border-stone-200 text-stone-800 rounded-bl-xs shadow-2xs"
                    }`}
                  >
                    {msg.role === "user"
                      ? sanitizeAssistantReply(msg.content)
                      : renderAssistantContent(msg.content)}
                  </div>
                </div>
              ))}

              {needsAuth ? (
                <div className="text-center pt-1">
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="inline-flex px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold"
                  >
                    Sign In Now
                  </Link>
                </div>
              ) : null}

              {sending ? (
                <div className="flex items-center gap-2 text-xs text-stone-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-700" />
                  Checking live ECO-Buy catalog...
                </div>
              ) : null}
              <div ref={listEndRef} />
            </div>

            {messages.length <= 2 ? (
              <div className="px-3 py-2 border-t border-stone-100 bg-white flex flex-wrap gap-1.5">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-medium cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            ) : null}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="p-3 border-t border-stone-200 bg-white flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about listings, orders, selling..."
                maxLength={1500}
                className="flex-1 px-3.5 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="p-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white cursor-pointer"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="h-13 px-4 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white shadow-xl flex items-center gap-2 font-bold text-sm transition-transform hover:scale-105 cursor-pointer"
        aria-label="Open ECO-Buy Assistant"
      >
        <MessageCircle className="h-5 w-5" />
        <span className="hidden sm:inline">ECO-Buy Assistant</span>
      </button>
    </div>
  );
}
