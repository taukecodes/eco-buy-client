import type { ApiResponse } from "@/types";

export class ApiClientError extends Error {
  status: number;
  code: string;

  constructor(status: number, message: string, code = "API_ERROR") {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

const TOKEN_STORAGE_KEY = "ecobuy_auth_token";

const PRODUCTION_API_FALLBACK = "https://eco-buy-server.vercel.app";

export const getApiBaseUrl = () => {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!raw) {
    if (process.env.NODE_ENV === "production") {
      console.error(
        `[ECO-Buy API] NEXT_PUBLIC_API_URL is not set in production; falling back to ${PRODUCTION_API_FALLBACK}. Set it in the Vercel Dashboard.`
      );
      return `${PRODUCTION_API_FALLBACK}/api`;
    }
    return "http://localhost:8000/api";
  }
  const cleaned = raw.replace(/\/+$/, "");
  return cleaned.endsWith("/api") ? cleaned : `${cleaned}/api`;
};

export const getExpressBaseUrl = getApiBaseUrl;

export const getStoredBearerToken = (): string | null => {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
};

export const setStoredBearerToken = (token: string | null) => {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
};

export async function refreshBetterAuthJwt(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    const res = await fetch("/api/auth/token", {
      method: "GET",
      credentials: "include",
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.token) {
      setStoredBearerToken(data.token);
      return data.token as string;
    }
    return null;
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { auth?: boolean; timeoutMs?: number } = {}
): Promise<ApiResponse<T>> {
  const { auth = false, timeoutMs = 15000, headers, ...rest } = options;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${getApiBaseUrl()}${normalizedPath}`;

  let token = getStoredBearerToken();
  if (auth && !token) {
    token = await refreshBetterAuthJwt();
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...rest,
      credentials: "include",
      signal: options.signal || controller.signal,
      headers: {
        ...(rest.body && !(rest.body instanceof FormData)
          ? { "Content-Type": "application/json" }
          : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(headers || {}),
      },
    });

    const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;

    if (!response.ok) {
      if (response.status === 401 && auth && typeof window !== "undefined") {
        const refreshed = await refreshBetterAuthJwt();
        if (refreshed && refreshed !== token) {
          const retryRes = await fetch(url, {
            ...rest,
            credentials: "include",
            headers: {
              ...(rest.body && !(rest.body instanceof FormData)
                ? { "Content-Type": "application/json" }
                : {}),
              Authorization: `Bearer ${refreshed}`,
              ...(headers || {}),
            },
          });
          const retryPayload = (await retryRes.json().catch(() => null)) as ApiResponse<T> | null;
          if (retryRes.ok && retryPayload) {
            return retryPayload;
          }
          throw new ApiClientError(
            retryRes.status,
            retryPayload?.message || "Request failed.",
            retryPayload?.code || "API_ERROR"
          );
        }
      }

      throw new ApiClientError(
        response.status,
        payload?.message || `Request failed with status ${response.status}.`,
        payload?.code || "API_ERROR"
      );
    }

    if (!payload) {
      throw new ApiClientError(response.status, "Empty response from server.", "EMPTY_RESPONSE");
    }

    return payload;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    if ((error as Error)?.name === "AbortError") {
      throw new ApiClientError(408, "Request timed out. Please try again.", "REQUEST_TIMEOUT");
    }
    throw new ApiClientError(
      503,
      (error as Error)?.message || "Unable to connect to ECO-Buy API server.",
      "NETWORK_ERROR"
    );
  } finally {
    clearTimeout(timeout);
  }
}
