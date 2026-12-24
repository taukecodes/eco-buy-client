"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail, ShoppingBag, Store, User, UserPlus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { alertSuccess, toastError, toastSuccess } from "@/lib/swal";
import { EcoBuyLogo } from "@/components/Logo";

function RegisterFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { registerWithEmail } = useAuth();

  const initialIntent = searchParams.get("intent") === "sell" ? "sell" : "buy";
  const [intent, setIntent] = useState<"buy" | "sell">(initialIntent);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [storeName, setStoreName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toastError("Weak password", "Please use at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const profile = await registerWithEmail({
        name,
        email,
        password,
        intent,
        storeName: intent === "sell" ? storeName : undefined,
      });

      if (intent === "sell" || profile.role === "seller") {
        await alertSuccess(
          "Seller Account Created!",
          "Your seller status is currently pending admin approval. Complete your storefront application on the next screen."
        );
        router.push("/become-seller");
      } else {
        toastSuccess("Account ready!", "Welcome to ECO-Buy.");
        router.push("/listings");
      }
    } catch (err) {
      toastError("Registration failed", (err as Error)?.message || "Could not register account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-12rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-8 shadow-sm space-y-6">
        <div className="space-y-2 text-center">
          <div className="flex justify-center">
            <EcoBuyLogo size="md" />
          </div>
          <h1 className="text-2xl font-bold text-stone-900 pt-2">Create your ECO-Buy account</h1>
          <p className="text-sm text-stone-500">
            Choose whether you want to shop pre-owned goods or apply to sell.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setIntent("buy")}
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
              intent === "buy"
                ? "border-emerald-700 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-600/20"
                : "border-stone-200 hover:bg-stone-50 text-stone-700"
            }`}
          >
            <ShoppingBag className="h-5 w-5 text-emerald-700 mb-1.5" />
            <p className="text-sm font-bold">I want to Buy</p>
            <p className="text-[11px] text-stone-500 mt-0.5">Active immediately</p>
          </button>

          <button
            type="button"
            onClick={() => setIntent("sell")}
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
              intent === "sell"
                ? "border-emerald-700 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-600/20"
                : "border-stone-200 hover:bg-stone-50 text-stone-700"
            }`}
          >
            <Store className="h-5 w-5 text-emerald-700 mb-1.5" />
            <p className="text-sm font-bold">I want to Sell</p>
            <p className="text-[11px] text-stone-500 mt-0.5">Pending admin approval</p>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">Full Name</label>
            <div className="relative">
              <User className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Taylor"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
          </div>

          {intent === "sell" ? (
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Preferred Store Name
              </label>
              <div className="relative">
                <Store className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="GreenThread Finds"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 text-sm"
                />
              </div>
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Password (min 8 characters)
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            {submitting
              ? "Creating account..."
              : intent === "sell"
              ? "Create Seller Account"
              : "Create Buyer Account"}
          </button>
        </form>

        <p className="text-center text-sm text-stone-600">
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-emerald-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-stone-500">Loading...</div>}>
      <RegisterFormContent />
    </Suspense>
  );
}
