"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, ShieldAlert, Store } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import type { SellerApplication } from "@/types";
import { alertSuccess, confirmAction, toastError } from "@/lib/swal";
import { formatDate } from "@/lib/utils";

export default function BecomeSellerPage() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const [application, setApplication] = useState<SellerApplication | null>(null);
  const [loadingApp, setLoadingApp] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    storeName: "",
    storeDescription: "",
    phone: "",
    city: "",
    categoriesInput: "",
  });

  const loadApplication = useCallback(async () => {
    if (!user) return;
    setLoadingApp(true);
    try {
      const res = await apiRequest<SellerApplication | null>("/seller-applications/me", {
        auth: true,
      });
      setApplication(res.data || null);
      if (user.storeName && !form.storeName) {
        setForm((prev) => ({ ...prev, storeName: user.storeName || "" }));
      }
    } catch {
      setApplication(null);
    } finally {
      setLoadingApp(false);
    }
  }, [user, form.storeName]);

  useEffect(() => {
    loadApplication();
  }, [loadApplication]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await confirmAction({
      title: "Submit Seller Application?",
      text: "An ECO-Buy administrator will review your storefront details before you can publish listings.",
      confirmText: "Submit Application",
    });
    if (!ok) return;

    setSubmitting(true);
    try {
      const categories = form.categoriesInput
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);

      const res = await apiRequest<{ application: SellerApplication }>("/seller-applications", {
        method: "POST",
        auth: true,
        body: JSON.stringify({
          storeName: form.storeName,
          storeDescription: form.storeDescription,
          phone: form.phone,
          city: form.city,
          categories,
        }),
      });

      setApplication(res.data.application);
      await refreshUser();
      await alertSuccess(
        "Application Submitted!",
        "Your seller application is now pending admin review."
      );
    } catch (err) {
      toastError("Submission failed", (err as Error)?.message || "Could not submit application.");
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loadingApp) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="h-64 rounded-3xl bg-stone-200 animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-5">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
          <Store className="h-7 w-7" />
        </div>
        <h1 className="text-3xl font-bold text-stone-900">Sell Pre-Owned Goods on ECO-Buy</h1>
        <p className="text-stone-600">
          Create a seller account or sign in first to submit your storefront for admin verification.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/register?intent=sell"
            className="px-6 py-3 rounded-xl bg-emerald-700 text-white font-bold text-sm hover:bg-emerald-800"
          >
            Register as Seller
          </Link>
          <Link
            href="/login?redirect=/become-seller"
            className="px-6 py-3 rounded-xl border border-stone-200 bg-white text-stone-800 font-bold text-sm hover:bg-stone-50"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (user.role === "seller" && user.sellerStatus === "approved") {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-8 text-center space-y-4">
          <CheckCircle2 className="h-12 w-12 text-emerald-700 mx-auto" />
          <h1 className="text-2xl font-bold text-emerald-950">You are an Approved Seller!</h1>
          <p className="text-sm text-emerald-800">
            Storefront <strong>{user.storeName || application?.storeName || user.name}</strong> is
            active. Manage your pre-owned listings and orders in your Seller Dashboard.
          </p>
          <Link
            href="/dashboard/seller"
            className="inline-flex px-6 py-3 rounded-xl bg-emerald-700 text-white font-bold text-sm hover:bg-emerald-800"
          >
            Open Seller Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (application?.status === "pending") {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-8 space-y-4">
          <div className="flex items-center gap-3">
            <Clock className="h-8 w-8 text-amber-600" />
            <div>
              <h1 className="text-xl font-bold text-amber-950">Application Under Review</h1>
              <p className="text-xs text-amber-800">Submitted on {formatDate(application.createdAt)}</p>
            </div>
          </div>
          <p className="text-sm text-amber-900">
            Your application for <strong>{application.storeName}</strong> is pending administrator
            approval. Once approved, you can publish listings from your Seller Dashboard.
          </p>
          <div className="flex gap-3 pt-2">
            <Link
              href="/dashboard/seller"
              className="px-4 py-2.5 rounded-xl bg-amber-700 text-white text-xs font-bold"
            >
              View Seller Status
            </Link>
            <Link
              href="/listings"
              className="px-4 py-2.5 rounded-xl bg-white border border-amber-300 text-amber-900 text-xs font-bold"
            >
              Browse Marketplace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      {application?.status === "rejected" ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-rose-900">Previous Application Declined</p>
            <p className="text-xs text-rose-700 mt-0.5">
              Reason: {application.rejectionReason || "Please update your store details and reapply."}
            </p>
          </div>
        </div>
      ) : null}

      <div className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Seller Onboarding
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 mt-1">
            Apply to Become an ECO-Buy Seller
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Tell our moderation team about the pre-owned goods you plan to sell.
          </p>
        </div>

        <form onSubmit={handleApply} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Store Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                placeholder="Oak & Loom Pre-Owned"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">City</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Austin, TX"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Contact Phone
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1 (555) 014-8900"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Planned Categories (comma-separated)
              </label>
              <input
                type="text"
                value={form.categoriesInput}
                onChange={(e) => setForm({ ...form, categoriesInput: e.target.value })}
                placeholder="Electronics, Vintage Decor, Books"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Store Description *
            </label>
            <textarea
              required
              minLength={10}
              rows={4}
              value={form.storeDescription}
              onChange={(e) => setForm({ ...form, storeDescription: e.target.value })}
              placeholder="Describe the quality standards, condition inspection, and items you specialize in..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold text-sm cursor-pointer"
          >
            {submitting ? "Submitting Application..." : "Submit Seller Application"}
          </button>
        </form>
      </div>
    </div>
  );
}
