"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Bell,
  Clock,
  Edit3,
  LayoutDashboard,
  Package,
  Plus,
  ShieldAlert,
  Star,
  Store,
  Trash2,
  Truck,
  Upload,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import type {
  Category,
  Listing,
  ListingCondition,
  Order,
  Review,
  SellerApplication,
} from "@/types";
import {
  conditionLabel,
  formatCurrency,
  formatDate,
  statusBadgeClass,
  uploadImageToImgbb,
} from "@/lib/utils";
import { confirmAction, toastError, toastSuccess } from "@/lib/swal";
import { DashboardShell, type DashboardNavItem } from "@/components/dashboard/DashboardShell";
import { NotificationsPanel } from "@/components/dashboard/NotificationsPanel";
import { DashboardSkeleton } from "@/components/Skeletons";

type CategoryOption = Pick<Category, "id" | "name">;

// Slug-based options accepted by the server when matching categories by id or slug.
const FALLBACK_CATEGORIES: CategoryOption[] = [
  { id: "electronics", name: "Electronics" },
  { id: "furniture", name: "Furniture" },
  { id: "fashion", name: "Fashion" },
  { id: "books", name: "Books" },
  { id: "home-garden", name: "Home & Garden" },
  { id: "sports-outdoors", name: "Sports & Outdoors" },
  { id: "toys-games", name: "Toys & Games" },
  { id: "collectibles", name: "Collectibles" },
  { id: "other", name: "Other" },
];

function parseCategories(payload: unknown): CategoryOption[] {
  const container =
    payload && typeof payload === "object" ? (payload as Record<string, unknown>) : null;
  const raw = Array.isArray(payload)
    ? payload
    : Array.isArray(container?.data)
    ? container.data
    : Array.isArray(container?.categories)
    ? container.categories
    : [];

  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => ({
      id: String(item.id || item._id || item.slug || ""),
      name: String(item.name || ""),
    }))
    .filter((item) => item.id && item.name);
}

interface SellerAnalytics {
  overview: {
    totalListings: number;
    approvedListings: number;
    pendingListings: number;
    soldListings: number;
    totalRevenue: number;
    totalUnitsSold: number;
    paidOrders: number;
    averageRating: number;
    totalReviews: number;
  };
  monthlySales: { month: string; revenue: number; units: number }[];
  topListings: { listingId: string; title: string; views: number; revenue: number; unitsSold: number }[];
}

function SellerDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState(searchParams.get("tab") || "overview");
  const [application, setApplication] = useState<SellerApplication | null>(null);
  const [analytics, setAnalytics] = useState<SellerAnalytics | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>(FALLBACK_CATEGORIES);
  const [usingFallbackCategories, setUsingFallbackCategories] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingListing, setSavingListing] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    originalPrice: "",
    condition: "excellent" as ListingCondition,
    categoryId: "",
    location: "",
    stock: "1",
    imageUrl: "",
    tagsInput: "",
    sustainabilityNote: "",
    isNegotiable: false,
  });

  const [shipOrder, setShipOrder] = useState<Order | null>(null);
  const [trackingForm, setTrackingForm] = useState({ carrier: "UPS", trackingNumber: "" });

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab) setActiveTab(tab);
  }, [searchParams]);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.replace("/login?redirect=/dashboard/seller");
      } else if (user.role !== "seller") {
        router.replace("/unauthorized");
      }
    }
  }, [authLoading, user, router]);

  const isApprovedSeller = user?.role === "seller" && user?.sellerStatus === "approved";

  const loadSellerData = useCallback(async () => {
    if (!user || user.role !== "seller") return;
    setLoading(true);
    try {
      if (!isApprovedSeller) {
        try {
          const appRes = await apiRequest<SellerApplication | null>("/seller-applications/me", {
            auth: true,
          });
          setApplication(appRes.data || null);
        } finally {
          setLoading(false);
        }
        return;
      }

      const [statsRes, listRes, ordRes, revRes, notifRes] = await Promise.all([
        apiRequest<SellerAnalytics>("/analytics/seller", { auth: true }),
        apiRequest<Listing[]>("/listings/seller/mine?limit=40", { auth: true }),
        apiRequest<Order[]>("/orders/seller/mine?limit=30", { auth: true }),
        apiRequest<Review[]>(`/reviews/seller/${user.id}?limit=30`),
        apiRequest<unknown[]>("/notifications?limit=1", { auth: true }),
      ]);

      setAnalytics(statsRes.data);
      setListings(listRes.data || []);
      setOrders(ordRes.data || []);
      setReviews(revRes.data || []);
      setUnreadCount(notifRes.meta?.unreadCount || 0);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, [user, isApprovedSeller]);

  const loadCategories = useCallback(async () => {
    try {
      const res = await apiRequest<unknown>("/categories?activeOnly=true");
      const loaded = parseCategories(res);
      if (loaded.length > 0) {
        setCategories(loaded);
        setUsingFallbackCategories(false);
      } else {
        console.warn(
          "[ECO-Buy] /categories?activeOnly=true returned no categories; using fallback options. Seed the categories collection."
        );
        setCategories(FALLBACK_CATEGORIES);
        setUsingFallbackCategories(true);
      }
    } catch (err) {
      console.error("[ECO-Buy] Failed to fetch categories from /categories?activeOnly=true:", err);
      setCategories(FALLBACK_CATEGORIES);
      setUsingFallbackCategories(true);
    }
  }, []);

  useEffect(() => {
    loadSellerData();
  }, [loadSellerData]);

  useEffect(() => {
    if (isApprovedSeller) loadCategories();
  }, [isApprovedSeller, loadCategories]);

  useEffect(() => {
    if (
      !usingFallbackCategories &&
      categories.length > 0 &&
      modalOpen &&
      !editingListing &&
      FALLBACK_CATEGORIES.some((cat) => cat.id === form.categoryId)
    ) {
      setForm((prev) => ({ ...prev, categoryId: categories[0].id }));
    }
  }, [usingFallbackCategories, categories, modalOpen, editingListing, form.categoryId]);

  const openCreateModal = () => {
    setEditingListing(null);
    setForm({
      title: "",
      description: "",
      price: "",
      originalPrice: "",
      condition: "excellent",
      categoryId: categories[0]?.id || "",
      location: "",
      stock: "1",
      imageUrl: "",
      tagsInput: "",
      sustainabilityNote: "",
      isNegotiable: false,
    });
    setModalOpen(true);
  };

  const openEditModal = (listing: Listing) => {
    setEditingListing(listing);
    setForm({
      title: listing.title,
      description: listing.description,
      price: String(listing.price),
      originalPrice: listing.originalPrice ? String(listing.originalPrice) : "",
      condition: listing.condition,
      categoryId: listing.categoryId,
      location: listing.location,
      stock: String(listing.stock),
      imageUrl: listing.images?.[0] || "",
      tagsInput: (listing.tags || []).join(", "),
      sustainabilityNote: listing.sustainabilityNote || "",
      isNegotiable: Boolean(listing.isNegotiable),
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const url = await uploadImageToImgbb(file);
      setForm((prev) => ({ ...prev, imageUrl: url }));
      toastSuccess("Image uploaded", "Product photo is ready.");
    } catch (err) {
      toastError("Upload failed", (err as Error)?.message || "Could not upload image.");
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.imageUrl.trim()) {
      toastError("Photo required", "Please upload an image or enter an image URL.");
      return;
    }

    setSavingListing(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        originalPrice: form.originalPrice ? Number(form.originalPrice) : null,
        condition: form.condition,
        categoryId: form.categoryId,
        images: [form.imageUrl.trim()],
        location: form.location.trim(),
        stock: Number(form.stock) || 1,
        tags: form.tagsInput
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        sustainabilityNote: form.sustainabilityNote.trim(),
        isNegotiable: form.isNegotiable,
      };

      if (editingListing) {
        await apiRequest(`/listings/${editingListing.id}`, {
          method: "PATCH",
          auth: true,
          body: JSON.stringify(payload),
        });
        toastSuccess("Listing updated", "Changes saved successfully.");
      } else {
        await apiRequest("/listings", {
          method: "POST",
          auth: true,
          body: JSON.stringify(payload),
        });
        toastSuccess("Listing submitted", "Submitted for admin approval.");
      }

      setModalOpen(false);
      await loadSellerData();
    } catch (err) {
      toastError("Save failed", (err as Error)?.message || "Could not save listing.");
    } finally {
      setSavingListing(false);
    }
  };

  const handleDeleteListing = async (listing: Listing) => {
    const ok = await confirmAction({
      title: `Delete "${listing.title}"?`,
      text: "This listing will be permanently removed.",
      confirmText: "Delete",
      danger: true,
    });
    if (!ok) return;

    try {
      await apiRequest(`/listings/${listing.id}`, { method: "DELETE", auth: true });
      toastSuccess("Listing deleted", `"${listing.title}" was removed.`);
      await loadSellerData();
    } catch (err) {
      toastError("Delete failed", (err as Error)?.message || "Cannot delete listing.");
    }
  };

  const handleOrderTransition = async (
    orderId: string,
    status: "confirmed" | "shipped" | "delivered",
    tracking?: { carrier?: string; trackingNumber?: string }
  ) => {
    try {
      await apiRequest(`/orders/${orderId}/status`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({
          status,
          ...(tracking?.carrier ? { carrier: tracking.carrier } : {}),
          ...(tracking?.trackingNumber ? { trackingNumber: tracking.trackingNumber } : {}),
        }),
      });
      toastSuccess("Order updated", `Order marked as ${status}.`);
      setShipOrder(null);
      await loadSellerData();
    } catch (err) {
      toastError("Update failed", (err as Error)?.message || "Could not update order.");
    }
  };

  if (authLoading || !user || user.role !== "seller") {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <DashboardSkeleton />
      </div>
    );
  }

  if (!isApprovedSeller) {
    const isRejected = user.sellerStatus === "rejected" || application?.status === "rejected";
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div
          className={`rounded-3xl border p-8 space-y-4 ${
            isRejected ? "border-rose-200 bg-rose-50" : "border-amber-200 bg-amber-50"
          }`}
        >
          <div className="flex items-center gap-3">
            {isRejected ? (
              <ShieldAlert className="h-9 w-9 text-rose-600" />
            ) : (
              <Clock className="h-9 w-9 text-amber-600" />
            )}
            <div>
              <h1 className="text-2xl font-bold text-stone-900">
                {isRejected ? "Seller Application Declined" : "Seller Approval Pending"}
              </h1>
              <p className="text-sm text-stone-600">
                Status: <strong className="capitalize">{user.sellerStatus || "pending"}</strong>
              </p>
            </div>
          </div>

          <p className="text-sm text-stone-700 leading-relaxed">
            {isRejected
              ? application?.rejectionReason ||
                "Your previous seller application was declined. Update your storefront details to reapply."
              : "Your ECO-Buy seller storefront is awaiting administrator verification. Once approved, you will unlock listing creation, analytics, and order fulfillment."}
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/become-seller"
              className="px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800"
            >
              {application ? "View / Update Application" : "Complete Store Application"}
            </Link>
            <Link
              href="/listings"
              className="px-5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-800 text-sm font-semibold"
            >
              Browse Marketplace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems: DashboardNavItem[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: "listings",
      label: "My Listings",
      icon: <Store className="h-4 w-4" />,
      badge: listings.length,
    },
    {
      id: "orders",
      label: "Store Orders",
      icon: <Package className="h-4 w-4" />,
      badge: orders.length,
    },
    { id: "reviews", label: "Store Reviews", icon: <Star className="h-4 w-4" /> },
    {
      id: "notifications",
      label: "Notifications",
      icon: <Bell className="h-4 w-4" />,
      badge: unreadCount,
    },
  ];

  return (
    <DashboardShell
      title={user.storeName || "Seller Studio"}
      subtitle="Publish pre-owned goods, monitor approval gates, and ship community orders."
      roleLabel="Verified Seller"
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
                  <p className="text-xs font-semibold text-stone-500">Total Revenue</p>
                  <p className="text-2xl font-bold text-emerald-700 mt-1">
                    {formatCurrency(analytics?.overview.totalRevenue ?? 0)}
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-white p-5">
                  <p className="text-xs font-semibold text-stone-500">Paid Orders</p>
                  <p className="text-2xl font-bold text-stone-900 mt-1">
                    {analytics?.overview.paidOrders ?? 0}
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-white p-5">
                  <p className="text-xs font-semibold text-stone-500">Approved / Pending</p>
                  <p className="text-2xl font-bold text-stone-900 mt-1">
                    {analytics?.overview.approvedListings ?? 0} /{" "}
                    <span className="text-amber-600">{analytics?.overview.pendingListings ?? 0}</span>
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-white p-5">
                  <p className="text-xs font-semibold text-stone-500">Store Rating</p>
                  <p className="text-2xl font-bold text-stone-900 mt-1">
                    {analytics?.overview.averageRating || "—"} ★
                  </p>
                </div>
              </div>

              <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
                <h2 className="text-lg font-bold text-stone-900">Monthly Sales Revenue</h2>
                {analytics?.monthlySales?.length ? (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.monthlySales}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="month" fontSize={12} />
                        <YAxis fontSize={12} />
                        <Tooltip />
                        <Bar dataKey="revenue" fill="#0f5132" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-stone-200 p-10 text-center text-sm text-stone-500">
                    Sales revenue charts appear once buyers complete Stripe Checkout on your items.
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {activeTab === "listings" ? (
            <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-stone-900">My Listings</h2>
                  <p className="text-xs text-stone-500">
                    New listings require admin approval before appearing in the public catalog.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Add Listing
                </button>
              </div>

              {listings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-200 p-12 text-center space-y-3">
                  <p className="text-sm font-semibold text-stone-800">No listings created yet.</p>
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Create Your First Listing
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {listings.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={item.images?.[0] || "https://placehold.co/100x100?text=Item"}
                          alt={item.title}
                          className="h-14 w-14 rounded-xl object-cover bg-stone-100 shrink-0"
                        />
                        <div className="min-w-0 space-y-1">
                          <Link
                            href={`/listings/${item.id}`}
                            className="font-bold text-stone-900 hover:text-emerald-700 truncate block"
                          >
                            {item.title}
                          </Link>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                            <span className="font-semibold text-stone-800">
                              {formatCurrency(item.price)}
                            </span>
                            <span>· {conditionLabel(item.condition)}</span>
                            <span>· Stock: {item.stock}</span>
                            <span>· {item.views} views</span>
                          </div>
                          {item.approvalStatus === "rejected" && item.rejectionReason ? (
                            <p className="text-xs text-rose-600">
                              Rejected: {item.rejectionReason}
                            </p>
                          ) : null}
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
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border capitalize ${statusBadgeClass(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="p-2 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-700 cursor-pointer"
                          aria-label="Edit listing"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteListing(item)}
                          className="p-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                          aria-label="Delete listing"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {activeTab === "orders" ? (
            <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
              <h2 className="text-lg font-bold text-stone-900">Store Orders &amp; Fulfillment</h2>
              {orders.length === 0 ? (
                <p className="text-sm text-stone-500 py-8 text-center">No customer orders yet.</p>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div key={order.id} className="rounded-2xl border border-stone-200 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-stone-900">{order.orderNumber}</span>
                          <span className="text-xs text-stone-500 ml-2">
                            Buyer: {order.buyerName} ({formatDate(order.createdAt)})
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border capitalize ${statusBadgeClass(
                              order.paymentStatus
                            )}`}
                          >
                            {order.paymentStatus}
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

                      <div className="text-xs text-stone-600">
                        Ship to: {order.shippingAddress?.fullName}, {order.shippingAddress?.street},{" "}
                        {order.shippingAddress?.city} ({order.shippingAddress?.phone})
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
                        <span className="text-sm font-bold text-stone-900">
                          {formatCurrency(order.totalAmount)}
                        </span>

                        <div className="flex flex-wrap gap-2">
                          {order.status === "pending" ? (
                            <button
                              type="button"
                              onClick={() => handleOrderTransition(order.id, "confirmed")}
                              className="px-3.5 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
                            >
                              Confirm Order
                            </button>
                          ) : null}
                          {order.status === "confirmed" ? (
                            <button
                              type="button"
                              onClick={() => {
                                setShipOrder(order);
                                setTrackingForm({ carrier: "UPS", trackingNumber: "" });
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                            >
                              <Truck className="h-3.5 w-3.5" /> Mark Shipped
                            </button>
                          ) : null}
                          {order.status === "shipped" ? (
                            <button
                              type="button"
                              onClick={() => handleOrderTransition(order.id, "delivered")}
                              className="px-3.5 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                            >
                              Mark Delivered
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
              <h2 className="text-lg font-bold text-stone-900">Store Reviews</h2>
              {reviews.length === 0 ? (
                <p className="text-sm text-stone-500 py-8 text-center">No buyer reviews yet.</p>
              ) : (
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="rounded-2xl border border-stone-200 p-4 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-stone-900">
                          {rev.buyerName} · {rev.listingTitle}
                        </span>
                        <span className="text-xs font-bold text-amber-600">{rev.rating}/5 ★</span>
                      </div>
                      <p className="text-sm text-stone-700">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {activeTab === "notifications" ? (
            <NotificationsPanel onUnreadChange={setUnreadCount} />
          ) : null}
        </>
      )}

      {/* Create / Edit Listing Modal */}
      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/50 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-stone-900">
                {editingListing ? "Edit Listing" : "Create Pre-Owned Listing"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-sm text-stone-500 cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSaveListing} className="space-y-3.5">
              <input
                type="text"
                required
                minLength={3}
                placeholder="Listing title (e.g. Vintage Canon AE-1 Camera)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />

              <div className="grid grid-cols-2 gap-3">
                <select
                  required
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white"
                >
                  <option value="">Select Category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>

                <select
                  value={form.condition}
                  onChange={(e) =>
                    setForm({ ...form, condition: e.target.value as ListingCondition })
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white"
                >
                  <option value="like_new">Like New</option>
                  <option value="excellent">Excellent</option>
                  <option value="good">Good</option>
                  <option value="fair">Fair</option>
                </select>
              </div>
              {usingFallbackCategories ? (
                <p className="text-[11px] text-amber-700">
                  Live categories are unavailable; showing default options. An admin should seed
                  categories before creating listings.
                </p>
              ) : null}

              <div className="grid grid-cols-3 gap-3">
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  placeholder="Price ($)"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  placeholder="Orig. Retail ($)"
                  value={form.originalPrice}
                  onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
                />
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="Stock"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
                />
              </div>

              <input
                type="text"
                required
                placeholder="City / Neighborhood (e.g. Austin, TX)"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    required
                    placeholder="Product Image URL (or upload via ImgBB)"
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold cursor-pointer shrink-0">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingImg ? "..." : "Upload"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      disabled={uploadingImg}
                    />
                  </label>
                </div>
              </div>

              <textarea
                required
                minLength={10}
                rows={3}
                placeholder="Describe condition, measurements, flaws, and accessories included..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />

              <input
                type="text"
                placeholder="Sustainability note (optional)"
                value={form.sustainabilityNote}
                onChange={(e) => setForm({ ...form, sustainabilityNote: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />

              <label className="flex items-center gap-2 text-xs font-semibold text-stone-700">
                <input
                  type="checkbox"
                  checked={form.isNegotiable}
                  onChange={(e) => setForm({ ...form, isNegotiable: e.target.checked })}
                  className="rounded border-stone-300"
                />
                Open to reasonable price offers
              </label>

              <button
                type="submit"
                disabled={savingListing}
                className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm cursor-pointer"
              >
                {savingListing
                  ? "Saving..."
                  : editingListing
                  ? "Update Listing"
                  : "Submit for Admin Approval"}
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {/* Ship Order Modal */}
      {shipOrder ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-stone-900">
              Ship Order {shipOrder.orderNumber}
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleOrderTransition(shipOrder.id, "shipped", trackingForm);
              }}
              className="space-y-3"
            >
              <input
                type="text"
                required
                placeholder="Carrier (e.g. UPS, FedEx, USPS)"
                value={trackingForm.carrier}
                onChange={(e) => setTrackingForm({ ...trackingForm, carrier: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Tracking Number"
                value={trackingForm.trackingNumber}
                onChange={(e) =>
                  setTrackingForm({ ...trackingForm, trackingNumber: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShipOrder(null)}
                  className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold cursor-pointer"
                >
                  Confirm Shipment
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </DashboardShell>
  );
}

export default function SellerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-10">
          <DashboardSkeleton />
        </div>
      }
    >
      <SellerDashboardContent />
    </Suspense>
  );
}
