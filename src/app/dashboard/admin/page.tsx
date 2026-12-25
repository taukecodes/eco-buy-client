"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CheckCircle2,
  CreditCard,
  LayoutDashboard,
  Package,
  Plus,
  ShieldCheck,
  Store,
  Tag,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import type {
  Category,
  Listing,
  Order,
  PaymentRecord,
  SellerApplication,
  UserProfile,
} from "@/types";
import { formatCurrency, formatDate, statusBadgeClass } from "@/lib/utils";
import { alertError, confirmAction, promptReason, toastError, toastSuccess } from "@/lib/swal";
import { DashboardShell, type DashboardNavItem } from "@/components/dashboard/DashboardShell";
import { DashboardSkeleton } from "@/components/Skeletons";

interface AdminAnalytics {
  overview: {
    totalUsers: number;
    approvedSellers: number;
    pendingSellerApplications: number;
    totalListings: number;
    pendingListings: number;
    approvedListings: number;
    totalOrders: number;
    totalRevenue: number;
    paidOrders: number;
    averageOrderValue: number;
  };
  monthlyRevenue: { month: string; revenue: number; orders: number }[];
  ordersByStatus: { status: string; count: number }[];
  topCategories: { categoryName: string; revenue: number; unitsSold: number }[];
  topSellers: { sellerId: string; sellerName: string; revenue: number; unitsSold: number }[];
}

function AdminDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState(searchParams.get("tab") || "overview");
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [applications, setApplications] = useState<SellerApplication[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [catForm, setCatForm] = useState({ name: "", description: "" });
  const [savingCat, setSavingCat] = useState(false);

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab) setActiveTab(tab);
  }, [searchParams]);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.replace("/login?redirect=/dashboard/admin");
      } else if (user.role !== "admin") {
        router.replace("/unauthorized");
      }
    }
  }, [authLoading, user, router]);

  const loadAdminData = useCallback(async () => {
    if (!user || user.role !== "admin") return;
    setLoading(true);
    try {
      const [statsRes, appsRes, listRes, catRes, usersRes, ordRes, payRes] = await Promise.all([
        apiRequest<AdminAnalytics>("/analytics/admin", { auth: true }),
        apiRequest<SellerApplication[]>("/seller-applications?limit=40", { auth: true }),
        apiRequest<Listing[]>("/listings/admin/all?limit=40", { auth: true }),
        apiRequest<Category[]>("/categories"),
        apiRequest<UserProfile[]>("/users?limit=40", { auth: true }),
        apiRequest<Order[]>("/orders?limit=40", { auth: true }),
        apiRequest<PaymentRecord[]>("/payments?limit=40", { auth: true }),
      ]);
      setAnalytics(statsRes.data);
      setApplications(appsRes.data || []);
      setListings(listRes.data || []);
      setCategories(catRes.data || []);
      setUsers(usersRes.data || []);
      setOrders(ordRes.data || []);
      setPayments(payRes.data || []);
    } catch {
      // handled cleanly
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleReviewSellerApp = async (app: SellerApplication, status: "approved" | "rejected") => {
    let rejectionReason: string | undefined;
    if (status === "rejected") {
      const reason = await promptReason({
        title: `Reject ${app.storeName}?`,
        text: "Provide a clear reason for the seller applicant.",
        confirmText: "Reject Application",
      });
      if (!reason) return;
      rejectionReason = reason;
    } else {
      const ok = await confirmAction({
        title: `Approve ${app.storeName}?`,
        text: `${app.userName} will be granted verified seller privileges.`,
        confirmText: "Approve Seller",
      });
      if (!ok) return;
    }

    try {
      await apiRequest(`/seller-applications/${app.id}/review`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({ status, rejectionReason }),
      });
      toastSuccess("Application updated", `${app.storeName} has been ${status}.`);
      await loadAdminData();
    } catch (err) {
      toastError("Review failed", (err as Error)?.message || "Could not review application.");
    }
  };

  const handleReviewListing = async (listing: Listing, approvalStatus: "approved" | "rejected") => {
    let rejectionReason: string | undefined;
    if (approvalStatus === "rejected") {
      const reason = await promptReason({
        title: `Reject "${listing.title}"?`,
        confirmText: "Reject Listing",
      });
      if (!reason) return;
      rejectionReason = reason;
    } else {
      const ok = await confirmAction({
        title: `Approve "${listing.title}"?`,
        text: "It will immediately become visible in the public marketplace.",
        confirmText: "Approve Listing",
      });
      if (!ok) return;
    }

    try {
      await apiRequest(`/listings/${listing.id}/review`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({ approvalStatus, rejectionReason }),
      });
      toastSuccess("Listing moderated", `Listing ${approvalStatus}.`);
      await loadAdminData();
    } catch (err) {
      toastError("Moderation failed", (err as Error)?.message || "Could not moderate listing.");
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCat(true);
    try {
      await apiRequest("/categories", {
        method: "POST",
        auth: true,
        body: JSON.stringify(catForm),
      });
      toastSuccess("Category created", `"${catForm.name}" is now live.`);
      setCatForm({ name: "", description: "" });
      await loadAdminData();
    } catch (err) {
      toastError("Category error", (err as Error)?.message || "Could not create category.");
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    const ok = await confirmAction({
      title: `Delete category "${cat.name}"?`,
      text: "Deletion is blocked automatically if listings belong to this category.",
      confirmText: "Delete Category",
      danger: true,
    });
    if (!ok) return;

    try {
      await apiRequest(`/categories/${cat.id}`, { method: "DELETE", auth: true });
      toastSuccess("Category deleted", `"${cat.name}" removed.`);
      await loadAdminData();
    } catch (err) {
      const msg = (err as Error)?.message || "Cannot delete category.";
      toastError("Delete blocked", msg);
      await alertError("Cannot Delete Category", msg);
    }
  };

  const handleUpdateUserStatus = async (
    target: UserProfile,
    updates: { role?: string; sellerStatus?: string | null; status?: string },
    label: string
  ) => {
    const ok = await confirmAction({
      title: `${label} (${target.name})?`,
      confirmText: "Confirm",
      danger: updates.status === "banned",
    });
    if (!ok) return;

    try {
      await apiRequest(`/users/${target.id}/status`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify(updates),
      });
      toastSuccess("User updated", `${target.name} updated successfully.`);
      await loadAdminData();
    } catch (err) {
      toastError("Update failed", (err as Error)?.message || "Could not update user.");
    }
  };

  const handleAdminOrderStatus = async (order: Order, status: string) => {
    const ok = await confirmAction({
      title: `Mark ${order.orderNumber} as ${status}?`,
      confirmText: "Update Order",
      danger: status === "refunded" || status === "cancelled",
    });
    if (!ok) return;

    try {
      await apiRequest(`/orders/${order.id}/status`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({ status }),
      });
      toastSuccess("Order updated", `${order.orderNumber} is now ${status}.`);
      await loadAdminData();
    } catch (err) {
      toastError("Update failed", (err as Error)?.message || "Could not update order.");
    }
  };

  if (authLoading || !user || user.role !== "admin") {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <DashboardSkeleton />
      </div>
    );
  }

  const pendingApps = applications.filter((a) => a.status === "pending").length;
  const pendingLists = listings.filter((l) => l.approvalStatus === "pending").length;

  const navItems: DashboardNavItem[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: "sellers",
      label: "Seller Approvals",
      icon: <Store className="h-4 w-4" />,
      badge: pendingApps,
    },
    {
      id: "listings",
      label: "Listing Queue",
      icon: <ShieldCheck className="h-4 w-4" />,
      badge: pendingLists,
    },
    { id: "categories", label: "Categories", icon: <Tag className="h-4 w-4" /> },
    { id: "users", label: "Users", icon: <Users className="h-4 w-4" /> },
    { id: "orders", label: "Orders & Payments", icon: <Package className="h-4 w-4" /> },
  ];

  return (
    <DashboardShell
      title="Admin Control Center"
      subtitle="Moderate sellers and listings, manage categories, and monitor ECO-Buy revenue."
      roleLabel="Platform Admin"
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
                  <p className="text-xs font-semibold text-stone-500">Total Revenue (GMV)</p>
                  <p className="text-2xl font-bold text-emerald-700 mt-1">
                    {formatCurrency(analytics?.overview.totalRevenue ?? 0)}
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-white p-5">
                  <p className="text-xs font-semibold text-stone-500">Users / Approved Sellers</p>
                  <p className="text-2xl font-bold text-stone-900 mt-1">
                    {analytics?.overview.totalUsers ?? 0} / {analytics?.overview.approvedSellers ?? 0}
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-white p-5">
                  <p className="text-xs font-semibold text-stone-500">Pending Reviews</p>
                  <p className="text-2xl font-bold text-amber-600 mt-1">
                    {pendingApps} sellers · {pendingLists} listings
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-white p-5">
                  <p className="text-xs font-semibold text-stone-500">Total Orders</p>
                  <p className="text-2xl font-bold text-stone-900 mt-1">
                    {analytics?.overview.totalOrders ?? 0}
                  </p>
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
                  <h2 className="text-base font-bold text-stone-900">Monthly Platform Revenue</h2>
                  {analytics?.monthlyRevenue?.length ? (
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={analytics.monthlyRevenue}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis dataKey="month" fontSize={12} />
                          <YAxis fontSize={12} />
                          <Tooltip />
                          <Area
                            type="monotone"
                            dataKey="revenue"
                            stroke="#0f5132"
                            fill="#d1fae5"
                            strokeWidth={2}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="text-sm text-stone-500 py-12 text-center">No paid order data yet.</p>
                  )}
                </div>

                <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
                  <h2 className="text-base font-bold text-stone-900">Top Categories by Revenue</h2>
                  {analytics?.topCategories?.length ? (
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.topCategories}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis dataKey="categoryName" fontSize={11} />
                          <YAxis fontSize={12} />
                          <Tooltip />
                          <Bar dataKey="revenue" fill="#10b981" radius={[8, 8, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="text-sm text-stone-500 py-12 text-center">
                      Category sales breakdown appears after paid orders.
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : null}

          {activeTab === "sellers" ? (
            <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
              <h2 className="text-lg font-bold text-stone-900">Seller Applications</h2>
              {applications.length === 0 ? (
                <p className="text-sm text-stone-500 py-8 text-center">No seller applications found.</p>
              ) : (
                <div className="space-y-3">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-stone-900">{app.storeName}</span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${statusBadgeClass(
                              app.status
                            )}`}
                          >
                            {app.status}
                          </span>
                        </div>
                        <p className="text-xs text-stone-500">
                          {app.userName} ({app.userEmail}) · {app.city || "Location N/A"}
                        </p>
                        <p className="text-xs text-stone-700">{app.storeDescription}</p>
                      </div>

                      {app.status === "pending" ? (
                        <div className="flex gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleReviewSellerApp(app, "approved")}
                            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReviewSellerApp(app, "rejected")}
                            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold cursor-pointer"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {activeTab === "listings" ? (
            <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
              <h2 className="text-lg font-bold text-stone-900">Listing Moderation Queue</h2>
              {listings.length === 0 ? (
                <p className="text-sm text-stone-500 py-8 text-center">No listings submitted yet.</p>
              ) : (
                <div className="space-y-3">
                  {listings.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.images?.[0] || "https://placehold.co/80x80?text=Item"}
                          alt={item.title}
                          className="h-12 w-12 rounded-xl object-cover shrink-0 bg-stone-100"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-stone-900 truncate">{item.title}</p>
                          <p className="text-xs text-stone-500">
                            {formatCurrency(item.price)} · {item.categoryName} · {item.storeName}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border capitalize ${statusBadgeClass(
                            item.approvalStatus
                          )}`}
                        >
                          {item.approvalStatus}
                        </span>
                        {item.approvalStatus !== "approved" ? (
                          <button
                            type="button"
                            onClick={() => handleReviewListing(item, "approved")}
                            className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                          >
                            Approve
                          </button>
                        ) : null}
                        {item.approvalStatus !== "rejected" ? (
                          <button
                            type="button"
                            onClick={() => handleReviewListing(item, "rejected")}
                            className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold cursor-pointer"
                          >
                            Reject
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {activeTab === "categories" ? (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateCategory}
                className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4"
              >
                <h2 className="text-lg font-bold text-stone-900">Create New Category</h2>
                <div className="grid sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    minLength={2}
                    placeholder="Category name (e.g. Audio & Vinyl)"
                    value={catForm.name}
                    onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Short description"
                    value={catForm.description}
                    onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={savingCat}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    {savingCat ? "Adding..." : "Add Category"}
                  </button>
                </div>
              </form>

              <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-3">
                <h3 className="text-base font-bold text-stone-900">Existing Categories</h3>
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="rounded-2xl border border-stone-200 p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-bold text-stone-900">{cat.name}</p>
                      <p className="text-xs text-stone-500">
                        Slug: {cat.slug} · {cat.listingCount} active listing(s)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat)}
                      className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      aria-label={`Delete ${cat.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {activeTab === "users" ? (
            <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
              <h2 className="text-lg font-bold text-stone-900">Community Users</h2>
              <div className="space-y-3">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-stone-900">
                        {u.name}{" "}
                        <span className="text-xs font-normal text-stone-500">({u.email})</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        <span className="px-2 py-0.5 rounded-full bg-stone-100 text-[11px] font-semibold capitalize">
                          Role: {u.role}
                        </span>
                        {u.sellerStatus ? (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${statusBadgeClass(
                              u.sellerStatus
                            )}`}
                          >
                            Seller: {u.sellerStatus}
                          </span>
                        ) : null}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${statusBadgeClass(
                            u.status
                          )}`}
                        >
                          {u.status}
                        </span>
                      </div>
                    </div>

                    {u.id !== user.id ? (
                      <div className="flex flex-wrap gap-2">
                        {u.role === "seller" && u.sellerStatus !== "approved" ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateUserStatus(
                                u,
                                { role: "seller", sellerStatus: "approved" },
                                "Approve seller"
                              )
                            }
                            className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                          >
                            Approve Seller
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateUserStatus(
                              u,
                              { status: u.status === "banned" ? "active" : "banned" },
                              u.status === "banned" ? "Unban user" : "Ban user"
                            )
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                            u.status === "banned"
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                              : "border border-rose-200 text-rose-600"
                          }`}
                        >
                          {u.status === "banned" ? "Unban" : "Ban"}
                        </button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {activeTab === "orders" ? (
            <div className="space-y-6">
              <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
                <h2 className="text-lg font-bold text-stone-900">All Orders</h2>
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-stone-900">
                        {ord.orderNumber} · {formatCurrency(ord.totalAmount)}
                      </p>
                      <p className="text-xs text-stone-500">
                        Buyer: {ord.buyerName} · Payment: {ord.paymentStatus} · Status: {ord.status}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {ord.status !== "refunded" && ord.paymentStatus === "paid" ? (
                        <button
                          type="button"
                          onClick={() => handleAdminOrderStatus(ord, "refunded")}
                          className="px-3 py-1.5 rounded-xl border border-purple-200 text-purple-700 text-xs font-bold cursor-pointer"
                        >
                          Mark Refunded
                        </button>
                      ) : null}
                      {ord.status === "confirmed" ? (
                        <button
                          type="button"
                          onClick={() => handleAdminOrderStatus(ord, "shipped")}
                          className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                        >
                          Ship
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-3">
                <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-emerald-700" /> Stripe Payments Log
                </h3>
                {payments.length === 0 ? (
                  <p className="text-sm text-stone-500">No payments logged yet.</p>
                ) : (
                  payments.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl border border-stone-100 bg-stone-50 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-mono text-stone-700">
                        {p.transactionId || p.sessionId}
                      </span>
                      <span className="font-bold text-stone-900">
                        {formatCurrency(p.amount, p.currency)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold border capitalize ${statusBadgeClass(
                          p.status
                        )}`}
                      >
                        {p.status}
                      </span>
                      <span className="text-stone-400">{formatDate(p.createdAt)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : null}
        </>
      )}
    </DashboardShell>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-10">
          <DashboardSkeleton />
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
