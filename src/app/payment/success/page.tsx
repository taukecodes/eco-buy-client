"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Package, RefreshCw, ShoppingBag } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import type { Order, PaymentRecord } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { toastError, toastSuccess } from "@/lib/swal";

interface VerifyResult {
  idempotent: boolean;
  payment: PaymentRecord;
  order: Order;
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const { user, loading: authLoading } = useAuth();
  const { clearCart } = useCart();

  const verifiedSessionRef = useRef<string | null>(null);

  const [verifying, setVerifying] = useState(true);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const verifyPayment = useCallback(
    async (sid: string) => {
      setVerifying(true);
      setErrorMsg(null);
      try {
        const res = await apiRequest<VerifyResult>("/payments/checkout-verify", {
          method: "POST",
          auth: true,
          timeoutMs: 15000,
          body: JSON.stringify({ sessionId: sid }),
        });
        setResult(res.data);
        clearCart();
        toastSuccess("Payment Verified!", `Order ${res.data.order.orderNumber} is confirmed.`);
      } catch (err) {
        const message =
          (err as Error)?.message || "Could not verify payment status with Stripe.";
        setErrorMsg(message);
        toastError("Verification Failed", message);
      } finally {
        setVerifying(false);
      }
    },
    [clearCart]
  );

  useEffect(() => {
    if (authLoading) return;
    if (!sessionId) {
      setVerifying(false);
      setErrorMsg("Missing Stripe checkout session_id in URL.");
      return;
    }
    if (!user) {
      setVerifying(false);
      return;
    }
    if (verifiedSessionRef.current === sessionId) {
      return;
    }
    verifiedSessionRef.current = sessionId;
    verifyPayment(sessionId);
  }, [authLoading, sessionId, user, verifyPayment]);

  if (authLoading || verifying) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <Loader2 className="h-12 w-12 text-emerald-700 animate-spin mx-auto" />
        <h1 className="text-2xl font-bold text-stone-900">Verifying your ECO-Buy payment...</h1>
        <p className="text-sm text-stone-500">
          Confirming Stripe Checkout status and updating your order. Please do not close this tab.
        </p>
      </div>
    );
  }

  if (!user && sessionId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <AlertCircle className="h-12 w-12 text-amber-600 mx-auto" />
        <h1 className="text-2xl font-bold text-stone-900">Sign in to verify your payment</h1>
        <p className="text-sm text-stone-600">
          Please sign in with the buyer account used at checkout to confirm this order.
        </p>
        <Link
          href={`/login?redirect=${encodeURIComponent(`/payment/success?session_id=${sessionId}`)}`}
          className="inline-flex px-6 py-3 rounded-xl bg-emerald-700 text-white font-bold text-sm"
        >
          Sign In to Continue
        </Link>
      </div>
    );
  }

  if (errorMsg || !result) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20">
        <div className="rounded-3xl border border-rose-200 bg-white p-8 text-center space-y-4 shadow-sm">
          <AlertCircle className="h-12 w-12 text-rose-600 mx-auto" />
          <h1 className="text-2xl font-bold text-stone-900">Payment Verification Issue</h1>
          <p className="text-sm text-stone-600">{errorMsg || "Unable to verify payment."}</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {sessionId ? (
              <button
                type="button"
                onClick={() => verifyPayment(sessionId)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" /> Retry Verification
              </button>
            ) : null}
            <Link
              href="/dashboard/user?tab=orders"
              className="px-5 py-2.5 rounded-xl border border-stone-200 text-stone-800 text-sm font-semibold hover:bg-stone-50"
            >
              View My Orders
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-14">
      <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-bold text-stone-900">Payment Confirmed!</h1>
          <p className="text-sm text-stone-600">
            Thank you for supporting circular commerce on ECO-Buy.
          </p>
        </div>

        <div className="rounded-2xl bg-stone-50 border border-stone-200 p-5 space-y-2.5 text-sm">
          <div className="flex justify-between">
            <span className="text-stone-500">Order Number</span>
            <span className="font-bold text-stone-900">{result.order.orderNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Order Status</span>
            <span className="font-semibold text-emerald-700 capitalize">{result.order.status}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Amount Paid</span>
            <span className="font-bold text-stone-900">
              {formatCurrency(result.payment.amount, result.payment.currency)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Transaction ID</span>
            <span className="font-mono text-xs text-stone-700">
              {result.payment.transactionId || result.payment.sessionId}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">Items</p>
          {result.order.items.map((item) => (
            <div
              key={item.listingId}
              className="flex items-center justify-between text-sm py-2 border-b border-stone-100 last:border-0"
            >
              <span className="font-medium text-stone-800">
                {item.title} × {item.quantity}
              </span>
              <span className="font-semibold text-stone-900">{formatCurrency(item.lineTotal)}</span>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/dashboard/user?tab=orders"
            className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm"
          >
            <Package className="h-4 w-4" /> Track My Order
          </Link>
          <Link
            href="/listings"
            className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 py-3 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-800 font-bold text-sm"
          >
            <ShoppingBag className="h-4 w-4" /> Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-xl mx-auto px-4 py-20 text-center text-sm text-stone-500">
          Loading payment confirmation...
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
