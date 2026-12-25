"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Bell,
  CreditCard,
  LayoutDashboard,
  Package,
  Settings,
  Star,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import type { Order, Review } from "@/types";
import { formatCurrency, formatDate, statusBadgeClass } from "@/lib/utils";
import { alertError, confirmAction, toastError, toastSuccess } from "@/lib/swal";
import { DashboardShell, type DashboardNavItem } from "@/components/dashboard/DashboardShell";
import { NotificationsPanel } from "@/components/dashboard/NotificationsPanel";
import { ProfileSettingsPanel } from "@/components/dashboard/ProfileSettingsPanel";
import { DashboardSkeleton } from "@/components/Skeletons";

interface UserAnalytics {
  overview: {
    totalOrders: number;
    totalSpent: number;
    deliveredOrders: number;
    reviewsWritten: number;
  };
  monthlySpend: { month: string; spent: number; orders: number }[];
  statusBreakdown: { status: string; count: number }[];
}

function UserDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();

  const initialTab = searchParams.get("tab") || "overview";
  const [activeTab, setActiveTab] = useState(initialTab);
  const [analytics, setAnalytics] = useState<UserAnalytics | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab) setActiveTab(tab);
  }, [searchParams]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login?redirect=/dashboard/user");
    }
  }, [authLoading, user, router]);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [statsRes, ordersRes, revRes, notifRes] = await Promise.all([
        apiRequest<UserAnalytics>("/analytics/user", { auth: true }),
        apiRequest<Order[]>("/orders/my-orders?limit=30", { auth: true }),
        apiRequest<Review[]>("/reviews/my?limit=30", { auth: true }),
        apiRequest<unknown[]>("/notifications?limit=1", { auth: true }),
      ]);
      setAnalytics(statsRes.data);
      setOrders(ordersRes.data || []);
      setReviews(revRes.data || []);
      setUnreadCount(notifRes.meta?.unreadCount || 0);
    } catch {
      // ignore initial errors
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePayOrder = async (orderId: string) => {
    try {
      const res = await apiRequest<{ url: string }>("/payments/checkout-session", {
        method: "POST",
        auth: true,
        body: JSON.stringify({ orderId }),
      });
      if (res.data?.url) {
        window.location.href = res.data.url;
      }
    } catch (err) {
      const msg = (err as Error)?.message || "Could not start Stripe Checkout.";
      toastError("Payment error", msg);
      await alertError("Checkout Error", msg);
    }
  };

  const handleCancelOrder = async (order: Order) => {
    const ok = await confirmAction({
      title: `Cancel order ${order.orderNumber}?`,
      text: "This action cannot be undone.",
      confirmText: "Yes, Cancel Order",
      danger: true,
    });
    if (!ok) return;

    try {
      await apiRequest(`/orders/${order.id}/status`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({ status: "cancelled" }),
      });
      toastSuccess("Order cancelled", `${order.orderNumber} has been cancelled.`);
      await loadData();
    } catch (err) {
      toastError("Cannot cancel", (err as Error)?.message || "Unable to cancel order.");
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrder) return;
    setSubmittingReview(true);
    try {
      await apiRequest("/reviews", {
        method: "POST",
        auth: true,
        body: JSON.stringify({
          orderId: reviewOrder.id,
          listingId: reviewOrder.items[0]?.listingId,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      toastSuccess("Review published!", "Thank you for reviewing your delivered order.");
      setReviewOrder(null);
      setReviewComment("");
      setReviewRating(5);
      await loadData();
    } catch (err) {
      toastError("Review failed", (err as Error)?.message || "Could not submit review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <DashboardSkeleton />
      </div>
    );
  }

  const navItems: DashboardNavItem[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "orders", label: "My Orders", icon: <Package className="h-4 w-4" />, badge: orders.length },
    { id: "reviews", label: "My Reviews", icon: <Star className="h-4 w-4" /> },
    {
      id: "notifications",
      label: "Notifications",
      icon: <Bell className="h-4 w-4" />,
      badge: unreadCount,
    },
    { id: "profile", label: "Profile Settings", icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <DashboardShell
      title="Buyer Dashboard"
      subtitle="Track your pre-owned purchases, shipments, reviews, and profile."
      roleLabel="Buyer Account"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <>
          {activeTab === "overview" ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-stone-200 bg-white p-5">
                  <p className="text-xs font-semibold text-stone-500">Total Orders</p>
                  <p className="text-2xl font-bold text-stone-900 mt-1">
                    {analytics?.overview.totalOrders ?? orders.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-white p-5">
                  <p className="text-xs font-semibold text-stone-500">Total Spent</p>
                  <p className="text-2xl font-bold text-emerald-700 mt-1">
                    {formatCurrency(analytics?.overview.totalSpent ?? 0)}
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-white p-5">
                  <p className="text-xs font-semibold text-stone-500">Delivered Orders</p>
                  <p className="text-2xl font-bold text-stone-900 mt-1">
                    {analytics?.overview.deliveredOrders ?? 0}
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-white p-5">
                  <p className="text-xs font-semibold text-stone-500">Reviews Written</p>
                  <p className="text-2xl font-bold text-stone-900 mt-1">
                    {analytics?.overview.reviewsWritten ?? reviews.length}
                  </p>
                </div>
              </div>

              <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
                <h2 className="text-lg font-bold text-stone-900">Monthly Spending Trend</h2>
                {analytics?.monthlySpend?.length ? (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analytics.monthlySpend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="month" fontSize={12} />
                        <YAxis fontSize={12} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="spent"
                          stroke="#0f5132"
                          fill="#d1fae5"
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-stone-200 p-10 text-center text-sm text-stone-500">
                    Your spending trend chart will populate after your first paid ECO-Buy order.
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {activeTab === "orders" ? (
            <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-stone-900">My Orders</h2>
                <Link
                  href="/listings"
                  className="text-xs font-bold text-emerald-700 hover:underline"
                >
                  + Shop More
                </Link>
              </div>

              {orders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-200 p-10 text-center space-y-3">
                  <p className="text-sm font-semibold text-stone-700">No orders placed yet.</p>
                  <Link
                    href="/listings"
                    className="inline-flex px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold"
                  >
                    Browse Marketplace
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-stone-200 p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-stone-900">{order.orderNumber}</span>
                          <span className="text-xs text-stone-400 ml-2">
                            {formatDate(order.createdAt)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border capitalize ${statusBadgeClass(
                              order.paymentStatus
                            )}`}
                          >
                            Payment: {order.paymentStatus}
                          </span>
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border capitalize ${statusBadgeClass(
                              order.status
                            )}`}
                          >
                            {order.status}
                          </span>
                        </div>
                      </div>

                      <div className="divide-y divide-stone-100">
                        {order.items.map((item) => (
                          <div
                            key={item.listingId}
                            className="py-2 flex items-center justify-between gap-3 text-sm"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={item.image || "https://placehold.co/80x80?text=Item"}
                                alt={item.title}
                                className="h-11 w-11 rounded-xl object-cover bg-stone-100 shrink-0"
                              />
                              <div className="min-w-0">
                                <Link
                                  href={`/listings/${item.listingId}`}
                                  className="font-semibold text-stone-900 hover:text-emerald-700 truncate block"
                                >
                                  {item.title}
                                </Link>
                                <p className="text-xs text-stone-500">
                                  Qty {item.quantity} · {item.storeName || item.sellerName}
                                </p>
                              </div>
                            </div>
                            <span className="font-semibold text-stone-900 shrink-0">
                              {formatCurrency(item.lineTotal)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {order.trackingNumber ? (
                        <p className="text-xs text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-xl">
                          Tracking ({order.carrier || "Carrier"}):{" "}
                          <strong className="font-mono">{order.trackingNumber}</strong>
                        </p>
                      ) : null}

                      <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-sm font-bold text-stone-900">
                          Total: {formatCurrency(order.totalAmount)}
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {order.paymentStatus !== "paid" && order.status === "pending" ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handlePayOrder(order.id)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 cursor-pointer"
                              >
                                <CreditCard className="h-3.5 w-3.5" /> Pay Now
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCancelOrder(order)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold hover:bg-rose-50 cursor-pointer"
                              >
                                <XCircle className="h-3.5 w-3.5" /> Cancel
                              </button>
                            </>
                          ) : null}
                          {order.status === "delivered" ? (
                            <button
                              type="button"
                              onClick={() => setReviewOrder(order)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 cursor-pointer"
                            >
                              <Star className="h-3.5 w-3.5" /> Leave Review
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {activeTab === "reviews" ? (
            <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
              <h2 className="text-lg font-bold text-stone-900">My Submitted Reviews</h2>
              {reviews.length === 0 ? (
                <p className="text-sm text-stone-500 py-6 text-center">
                  You haven&apos;t reviewed any delivered orders yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="rounded-2xl border border-stone-200 p-4 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Link
                          href={`/listings/${rev.listingId}`}
                          className="font-bold text-sm text-stone-900 hover:text-emerald-700"
                        >
                          {rev.listingTitle}
                        </Link>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                          {rev.rating}/5
                        </span>
                      </div>
                      <p className="text-sm text-stone-700">{rev.comment}</p>
                      <p className="text-xs text-stone-400">{formatDate(rev.createdAt)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {activeTab === "notifications" ? (
            <NotificationsPanel onUnreadChange={setUnreadCount} />
          ) : null}

          {activeTab === "profile" ? <ProfileSettingsPanel /> : null}
        </>
      )}

      {reviewOrder ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-stone-900">
                Review Order {reviewOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setReviewOrder(null)}
                className="text-sm text-stone-500 cursor-pointer"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                  Rating (1–5)
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setReviewRating(n)}
                      className={`px-3 py-2 rounded-xl border text-sm font-bold cursor-pointer ${
                        reviewRating >= n
                          ? "bg-amber-400 border-amber-500 text-stone-950"
                          : "border-stone-200 text-stone-500"
                      }`}
                    >
                      {n} ★
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                  Your Review
                </label>
                <textarea
                  required
                  minLength={5}
                  rows={4}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share how the item condition and delivery experience were..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-3 rounded-xl bg-emerald-700 text-white font-bold text-sm hover:bg-emerald-800 cursor-pointer"
              >
                {submittingReview ? "Submitting..." : "Publish Verified Review"}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </DashboardShell>
  );
}

export default function UserDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-10">
          <DashboardSkeleton />
        </div>
      }
    >
      <UserDashboardContent />
    </Suspense>
  );
}
