"use client";

import { createAuthClient } from "better-auth/react";

const resolveBaseUrl = () => {
  if (typeof window !== "undefined") return window.location.origin;
  if (typeof process !== "undefined") {
    const configured =
      process.env.NEXT_PUBLIC_BETTER_AUTH_URL?.trim() || process.env.BETTER_AUTH_URL?.trim();
    if (configured) return configured.replace(/\/+$/, "");
    if (process.env.VERCEL_URL?.trim()) return `https://${process.env.VERCEL_URL.trim()}`;
  }
  return "http://localhost:3000";
};

export const authClient = createAuthClient({
  baseURL: resolveBaseUrl(),
  fetchOptions: {
    credentials: "include",
  },
});
