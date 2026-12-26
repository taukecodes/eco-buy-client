"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { MapPin, ShoppingBag, Sparkles, Store } from "lucide-react";
import type { Listing } from "@/types";
import {
  conditionBadgeClass,
  conditionLabel,
  formatCurrency,
} from "@/lib/utils";
import { useCart } from "@/context/CartContext";
import { toastSuccess } from "@/lib/swal";

export function ListingCard({
  listing,
  index = 0,
}: {
  listing: Listing;
  index?: number;
}) {
  const { addToCart, setIsCartOpen } = useCart();

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(listing, 1);
    toastSuccess("Added to cart", listing.title);
    setIsCartOpen(true);
  };

  const savingsPct =
    listing.originalPrice && listing.originalPrice > listing.price
      ? Math.round(
          ((listing.originalPrice - listing.price) / listing.originalPrice) *
            100,
        )
      : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.27, delay: Math.min(index * 0.05, 0.24) }}
      className="group rounded-2xl border border-stone-200/90 bg-white overflow-hidden shadow-xs hover:shadow-lg hover:border-emerald-200 transition-all duration-300 flex flex-col"
    >
      <Link
        href={`/listings/${listing.id}`}
        className="relative aspect-[4/3] bg-stone-100 overflow-hidden"
      >
        <img
          src={
            listing.images?.[0] ||
            "https://placehold.co/600x450/ecfdf5/0f5132?text=ECO-Buy"
          }
          alt={listing.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border backdrop-blur-xs ${conditionBadgeClass(
              listing.condition,
            )}`}
          >
            {conditionLabel(listing.condition)}
          </span>
          {savingsPct ? (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-700 text-white shadow-xs">
              Save {savingsPct}%
            </span>
          ) : null}
        </div>
        {listing.status === "sold" ? (
          <div className="absolute inset-0 bg-stone-900/55 flex items-center justify-center">
            <span className="px-4 py-1.5 rounded-full bg-white text-stone-900 text-xs font-bold uppercase tracking-wider">
              Sold Out
            </span>
          </div>
        ) : null}
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-stone-500 mb-1.5">
            <span className="font-medium text-emerald-700 truncate">
              {listing.categoryName}
            </span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <MapPin className="h-3 w-3" />
              {listing.location}
            </span>
          </div>

          <Link
            href={`/listings/${listing.id}`}
            className="font-semibold text-stone-900 group-hover:text-emerald-800 transition-colors line-clamp-2 text-base leading-snug"
          >
            {listing.title}
          </Link>

          <p className="mt-1 text-xs text-stone-500 flex items-center gap-1.5 truncate">
            <Store className="h-3.5 w-3.5 text-stone-400 shrink-0" />
            <span className="truncate">
              {listing.storeName || listing.sellerName}
            </span>
            {listing.isNegotiable ? (
              <span className="inline-flex items-center gap-0.5 text-amber-700 font-medium ml-auto shrink-0">
                <Sparkles className="h-3 w-3" /> Negotiable
              </span>
            ) : null}
          </p>
        </div>

        <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
          <div>
            <div className="text-lg font-bold text-stone-900">
              {formatCurrency(listing.price)}
            </div>
            {listing.originalPrice && listing.originalPrice > listing.price ? (
              <div className="text-xs text-stone-400 line-through">
                {formatCurrency(listing.originalPrice)}
              </div>
            ) : null}
          </div>

          {listing.status === "active" && listing.stock > 0 ? (
            <button
              type="button"
              onClick={handleQuickAdd}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-700 text-emerald-800 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Add
            </button>
          ) : (
            <Link
              href={`/listings/${listing.id}`}
              className="px-3 py-2 rounded-xl bg-stone-100 text-stone-700 text-xs font-semibold"
            >
              View
            </Link>
          )}
        </div>
      </div>
    </motion.div>
  );
}
