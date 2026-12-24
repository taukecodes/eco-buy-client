"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Leaf,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import type { Listing, Review } from "@/types";
import { conditionBadgeClass, conditionLabel, formatCurrency, formatDate } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { alertError, toastError, toastInfo, toastSuccess } from "@/lib/swal";

export default function ListingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { addToCart, setIsCartOpen } = useCart();

  const [listing, setListing] = useState<Listing | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [ratingStats, setRatingStats] = useState({ averageRating: 0, totalReviews: 0 });
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [notFoundErr, setNotFoundErr] = useState(false);

  const [buyModalOpen, setBuyModalOpen] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [shipping, setShipping] = useState({
    fullName: "",
    phone: "",
    street: "",
    city: "",
    state: "",
    postalCode: "",
    country: "US",
  });

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await apiRequest<Listing>(`/listings/${encodeURIComponent(id)}`, {
          auth: Boolean(user),
        });
        if (!active) return;
        setListing(res.data);

        const revRes = await apiRequest<Review[]>(
          `/reviews/listing/${encodeURIComponent(res.data.id)}`
        ).catch(() => null);
        if (active && revRes) {
          setReviews(revRes.data || []);
          setRatingStats({
            averageRating: revRes.meta?.averageRating || 0,
            totalReviews: revRes.meta?.totalReviews || 0,
          });
        }
      } catch {
        if (active) setNotFoundErr(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, user]);

  const handleBuyNowClick = () => {
    if (!user) {
      toastInfo("Sign in required", "Please sign in to purchase this item.");
      router.push(`/login?redirect=/listings/${id}`);
      return;
    }
    if (listing && user.id === listing.sellerId) {
      toastError("Action not allowed", "You cannot purchase your own listing.");
      return;
    }
    setShipping((prev) => ({
      ...prev,
      fullName: prev.fullName || user.name || "",
      phone: prev.phone || user.phone || "",
    }));
    setBuyModalOpen(true);
  };

  const handleStripeCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing) return;

    setCheckingOut(true);
    try {
      const orderRes = await apiRequest<{ id: string }>("/orders", {
        method: "POST",
        auth: true,
        body: JSON.stringify({
          items: [{ listingId: listing.id, quantity }],
          shippingAddress: shipping,
        }),
      });

      const sessionRes = await apiRequest<{ url: string }>("/payments/checkout-session", {
        method: "POST",
        auth: true,
        body: JSON.stringify({ orderId: orderRes.data.id }),
      });

      if (!sessionRes.data?.url) {
        throw new Error("Stripe Checkout URL was not returned.");
      }

      window.location.href = sessionRes.data.url;
    } catch (err) {
      const message = (err as Error)?.message || "Could not start checkout.";
      toastError("Checkout error", message);
      await alertError("Checkout Failed", message);
    } finally {
      setCheckingOut(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid md:grid-cols-2 gap-10 animate-pulse">
        <div className="aspect-square rounded-3xl bg-stone-200" />
        <div className="space-y-4">
          <div className="h-6 w-32 rounded-full bg-stone-200" />
          <div className="h-10 w-3/4 rounded bg-stone-200" />
          <div className="h-8 w-40 rounded bg-stone-200" />
          <div className="h-32 w-full rounded-2xl bg-stone-100" />
        </div>
      </div>
    );
  }

  if (notFoundErr || !listing) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-3xl font-bold text-stone-900">Listing Not Found</h1>
        <p className="text-stone-500">
          This pre-owned listing may have been removed or is awaiting moderator approval.
        </p>
        <Link
          href="/listings"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Marketplace
        </Link>
      </div>
    );
  }

  const images = listing.images?.length
    ? listing.images
    : ["https://placehold.co/800x600/ecfdf5/0f5132?text=ECO-Buy"];
  const isAvailable =
    listing.approvalStatus === "approved" && listing.status === "active" && listing.stock > 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      <div>
        <Link
          href="/listings"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-emerald-700 mb-6"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Marketplace
        </Link>

        <div className="grid lg:grid-cols-12 gap-10">
          {/* Gallery */}
          <div className="lg:col-span-6 space-y-3">
            <div className="aspect-[4/3] rounded-3xl overflow-hidden border border-stone-200 bg-white">
              <img
                src={images[activeImage]}
                alt={listing.title}
                className="h-full w-full object-cover"
              />
            </div>
            {images.length > 1 ? (
              <div className="grid grid-cols-5 gap-2.5">
                {images.map((img, i) => (
                  <button
                    key={img + i}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    className={`aspect-square rounded-xl overflow-hidden border-2 cursor-pointer ${
                      i === activeImage ? "border-emerald-700" : "border-stone-200"
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Info & Purchase */}
          <div className="lg:col-span-6 space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/listings?category=${encodeURIComponent(listing.categorySlug)}`}
                className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200"
              >
                {listing.categoryName}
              </Link>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold border ${conditionBadgeClass(
                  listing.condition
                )}`}
              >
                {conditionLabel(listing.condition)}
              </span>
              {listing.approvalStatus !== "approved" ? (
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
                  Approval: {listing.approvalStatus}
                </span>
              ) : null}
            </div>

            <h1 className="text-3xl font-bold text-stone-900 leading-tight">{listing.title}</h1>

            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-emerald-800">
                {formatCurrency(listing.price)}
              </span>
              {listing.originalPrice && listing.originalPrice > listing.price ? (
                <span className="text-base text-stone-400 line-through">
                  {formatCurrency(listing.originalPrice)}
                </span>
              ) : null}
              <span className="ml-auto text-xs font-medium text-stone-500">
                {listing.stock > 0 ? `${listing.stock} in stock` : "Sold Out"}
              </span>
            </div>

            <p className="text-stone-700 leading-relaxed whitespace-pre-line">
              {listing.description}
            </p>

            {listing.sustainabilityNote ? (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
                <Leaf className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                    Circular Impact
                  </p>
                  <p className="text-sm text-emerald-900 mt-0.5">{listing.sustainabilityNote}</p>
                </div>
              </div>
            ) : null}

            <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                    <Store className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-stone-900">
                      {listing.storeName || listing.sellerName}
                    </p>
                    <p className="text-xs text-stone-500 inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {listing.location}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" /> Verified Seller
                </span>
              </div>
            </div>

            {isAvailable ? (
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-3">
                  <label className="text-xs font-semibold text-stone-600">Qty</label>
                  <input
                    type="number"
                    min={1}
                    max={listing.stock}
                    value={quantity}
                    onChange={(e) =>
                      setQuantity(Math.min(listing.stock, Math.max(1, Number(e.target.value) || 1)))
                    }
                    className="w-20 px-3 py-2 rounded-xl border border-stone-200 text-sm font-semibold"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleBuyNowClick}
                    className="py-3.5 px-5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                  >
                    <CreditCard className="h-4 w-4" /> Buy Now with Stripe
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(listing, quantity);
                      toastSuccess("Added to cart", listing.title);
                      setIsCartOpen(true);
                    }}
                    className="py-3.5 px-5 rounded-2xl border border-emerald-700 text-emerald-800 hover:bg-emerald-50 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShoppingBag className="h-4 w-4" /> Add to Cart
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-stone-100 border border-stone-200 p-4 text-sm font-semibold text-stone-700">
                This item is currently unavailable for purchase.
              </div>
            )}

            <div className="flex items-center gap-2 text-xs text-stone-500">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              Protected by ECO-Buy Stripe Checkout verification &amp; order tracking.
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="pt-8 border-t border-stone-200 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-stone-900">Buyer Reviews</h2>
            <p className="text-sm text-stone-500">
              Only verified buyers of delivered orders can post a review.
            </p>
          </div>
          {ratingStats.totalReviews > 0 ? (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-50 border border-amber-200">
              <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
              <span className="font-bold text-stone-900">{ratingStats.averageRating}</span>
              <span className="text-xs text-stone-600">({ratingStats.totalReviews} reviews)</span>
            </div>
          ) : null}
        </div>

        {reviews.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-4">
            {reviews.map((rev) => (
              <div key={rev.id} className="rounded-2xl border border-stone-200 bg-white p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-stone-900">{rev.buyerName}</span>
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
        ) : (
          <div className="rounded-2xl border border-dashed border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
            No reviews yet for this listing.
          </div>
        )}
      </section>

      {/* Buy Now Checkout Modal */}
      {buyModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-stone-900">Complete Order &amp; Pay</h3>
              <button
                type="button"
                onClick={() => setBuyModalOpen(false)}
                className="text-sm text-stone-500 hover:text-stone-900 cursor-pointer"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-stone-500">
              {listing.title} × {quantity} — Total:{" "}
              <strong className="text-stone-900">
                {formatCurrency(listing.price * quantity)}
              </strong>
            </p>
            <form onSubmit={handleStripeCheckout} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Full name"
                value={shipping.fullName}
                onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
              <input
                type="tel"
                required
                placeholder="Phone number"
                value={shipping.phone}
                onChange={(e) => setShipping({ ...shipping, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Street address"
                value={shipping.street}
                onChange={(e) => setShipping({ ...shipping, street: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="City"
                  value={shipping.city}
                  onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
                />
                <input
                  type="text"
                  placeholder="Postal code"
                  value={shipping.postalCode}
                  onChange={(e) => setShipping({ ...shipping, postalCode: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={checkingOut}
                className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold text-sm cursor-pointer"
              >
                {checkingOut ? "Redirecting to Stripe..." : "Continue to Stripe Checkout"}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
