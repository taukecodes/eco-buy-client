"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { apiRequest, refreshBetterAuthJwt, setStoredBearerToken } from "@/lib/api";
import type { UserProfile } from "@/types";

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  intent: "buy" | "sell";
  storeName?: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  refreshUser: () => Promise<UserProfile | null>;
  loginWithEmail: (email: string, password: string) => Promise<UserProfile>;
  registerWithEmail: (input: RegisterInput) => Promise<UserProfile>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSyncedProfile = useCallback(async (): Promise<UserProfile | null> => {
    try {
      const sessionRes = await authClient.getSession();
      if (!sessionRes?.data?.user) {
        setStoredBearerToken(null);
        setUser(null);
        return null;
      }

      const token = await refreshBetterAuthJwt();
      if (!token) {
        const sessionToken = (sessionRes.data.session as { token?: string } | undefined)?.token;
        if (sessionToken) {
          setStoredBearerToken(sessionToken);
        }
      }

      try {
        const profileRes = await apiRequest<UserProfile>("/users/me", { auth: true });
        setUser(profileRes.data);
        return profileRes.data;
      } catch {
        const rawUser = sessionRes.data.user as unknown as Partial<UserProfile> & {
          id: string;
          email: string;
          name: string;
        };
        const fallbackProfile: UserProfile = {
          id: rawUser.id,
          _id: rawUser.id,
          name: rawUser.name || "",
          email: rawUser.email || "",
          role: rawUser.role || "user",
          sellerStatus: rawUser.sellerStatus ?? null,
          status: rawUser.status || "active",
          storeName: rawUser.storeName || null,
          avatar: rawUser.avatar || rawUser.avatarUrl || rawUser.image || null,
          phone: null,
          address: null,
          bio: null,
          createdAt: null,
          updatedAt: null,
        };
        setUser(fallbackProfile);
        return fallbackProfile;
      }
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      await fetchSyncedProfile();
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [fetchSyncedProfile]);

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<UserProfile> => {
      const res = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (res.error) {
        throw new Error(res.error.message || "Invalid email or password.");
      }

      const profile = await fetchSyncedProfile();
      if (!profile) {
        throw new Error("Signed in, but failed to load ECO-Buy profile.");
      }
      if (profile.status === "banned") {
        await authClient.signOut();
        setStoredBearerToken(null);
        setUser(null);
        throw new Error("Your account has been suspended by an administrator.");
      }
      return profile;
    },
    [fetchSyncedProfile]
  );

  const registerWithEmail = useCallback(
    async ({ name, email, password, intent, storeName }: RegisterInput): Promise<UserProfile> => {
      const isSeller = intent === "sell";
      const signUpPayload = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role: isSeller ? "seller" : "user",
        sellerStatus: isSeller ? "pending" : undefined,
        ...(isSeller && storeName?.trim() ? { storeName: storeName.trim() } : {}),
      };

      const res = await authClient.signUp.email(
        signUpPayload as Parameters<typeof authClient.signUp.email>[0]
      );

      if (res.error) {
        throw new Error(res.error.message || "Could not create your ECO-Buy account.");
      }

      const profile = await fetchSyncedProfile();
      if (!profile) {
        throw new Error("Account created, but unable to establish session.");
      }
      return profile;
    },
    [fetchSyncedProfile]
  );

  const logout = useCallback(async () => {
    try {
      await authClient.signOut();
    } finally {
      setStoredBearerToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        refreshUser: fetchSyncedProfile,
        loginWithEmail,
        registerWithEmail,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return ctx;
}
