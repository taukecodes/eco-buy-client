"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Leaf,
  Recycle,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import type { Category, Listing } from "@/types";
import { ListingCard } from "@/components/ListingCard";
import { CategoryCardSkeleton, ListingCardSkeleton } from "@/components/Skeletons";

export default function HomePage() {
  const router = useRouter();
  const [heroSearch, setHeroSearch] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [catRes, listRes] = await Promise.all([
          apiRequest<Category[]>("/categories?activeOnly=true"),
          apiRequest<Listing[]>("/listings?limit=8&sort=newest"),
        ]);
        if (!active) return;
        setCategories(catRes.data || []);
        setListings(listRes.data || []);
      } catch {
        // graceful empty state if API is offline
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim();
    router.push(q ? `/listings?q=${encodeURIComponent(q)}` : "/listings");
  };

  return (
    <div className="space-y-20 pb-20">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, #34d399 0, transparent 42%), radial-gradient(circle at 85% 75%, #10b981 0, transparent 38%)",
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 grid lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-800/70 border border-emerald-600/40 text-emerald-200 text-xs font-semibold">
              <Leaf className="h-3.5 w-3.5 text-emerald-300" />
              Community Buy &amp; Sell for Pre-Owned Goods
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08]">
              Give great things a <span className="text-emerald-300">second life</span> in your
              neighborhood.
            </h1>

            <p className="text-base sm:text-lg text-emerald-100/85 max-w-2xl leading-relaxed">
              Shop curated second-hand electronics, vintage furniture, apparel, and home finds from
              admin-verified local sellers — protected by Stripe Checkout.
            </p>

            <form onSubmit={handleHeroSearch} className="flex flex-col sm:flex-row gap-3 max-w-xl">
              <div className="relative flex-1">
                <Search className="h-5 w-5 text-emerald-700 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Try &ldquo;vintage camera&rdquo;, &ldquo;oak desk&rdquo;, &ldquo;bike&rdquo;..."
                  className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white text-stone-900 placeholder:text-stone-400 text-sm shadow-lg focus:outline-none focus:ring-2 focus:ring-emerald-300"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3.5 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-bold text-sm transition-colors cursor-pointer shrink-0"
              >
                Explore Finds
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs sm:text-sm text-emerald-200/90">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-300" />
                Verified Sellers
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                Moderated Listings
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Recycle className="h-4 w-4 text-emerald-300" />
                Circular Savings
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="rounded-3xl bg-white/10 border border-white/15 backdrop-blur-md p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                  Why ECO-Buy?
                </span>
                <Sparkles className="h-4 w-4 text-emerald-300" />
              </div>
              <div className="grid grid-cols-2 gap-3.5">
                <div className="rounded-2xl bg-emerald-950/60 border border-emerald-700/40 p-4">
                  <p className="text-2xl font-bold text-white">Up to 70%</p>
                  <p className="text-xs text-emerald-200/80 mt-1">Savings vs. buying brand new</p>
                </div>
                <div className="rounded-2xl bg-emerald-950/60 border border-emerald-700/40 p-4">
                  <p className="text-2xl font-bold text-emerald-300">100%</p>
                  <p className="text-xs text-emerald-200/80 mt-1">Admin-approved storefronts</p>
                </div>
                <div className="rounded-2xl bg-emerald-950/60 border border-emerald-700/40 p-4">
                  <p className="text-2xl font-bold text-white">Stripe</p>
                  <p className="text-xs text-emerald-200/80 mt-1">Verified Checkout protection</p>
                </div>
                <div className="rounded-2xl bg-emerald-950/60 border border-emerald-700/40 p-4">
                  <p className="text-2xl font-bold text-emerald-300">Zero Waste</p>
                  <p className="text-xs text-emerald-200/80 mt-1">Community reuse impact</p>
                </div>
              </div>
              <div className="pt-2 flex items-center justify-between gap-3">
                <Link
                  href="/become-seller"
                  className="flex-1 text-center py-3 rounded-xl bg-white text-emerald-950 font-bold text-sm hover:bg-emerald-50 transition-colors"
                >
                  Start Selling
                </Link>
                <Link
                  href="/listings"
                  className="flex-1 text-center py-3 rounded-xl border border-emerald-400/50 text-white font-semibold text-sm hover:bg-emerald-800/50 transition-colors"
                >
                  Shop Now
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
              Curated Aisles
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 mt-1">
              Browse by Category
            </h2>
          </div>
          <Link
            href="/categories"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
          >
            All Categories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <CategoryCardSkeleton key={i} />
            ))}
          </div>
        ) : categories.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {categories.slice(0, 8).map((cat) => (
              <Link
                key={cat.id}
                href={`/listings?category=${encodeURIComponent(cat.slug)}`}
                className="group rounded-2xl border border-stone-200 bg-white p-5 hover:border-emerald-300 hover:shadow-md transition-all"
              >
                <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3 group-hover:bg-emerald-700 group-hover:text-white transition-colors">
                  <Tag className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-stone-900 group-hover:text-emerald-800">{cat.name}</h3>
                <p className="text-xs text-stone-500 mt-1 line-clamp-2">
                  {cat.description || "Pre-owned community finds ready for reuse."}
                </p>
                <p className="text-xs font-semibold text-emerald-700 mt-3">
                  {cat.listingCount} active listing{cat.listingCount === 1 ? "" : "s"}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
            Categories will appear here as administrators add aisles to ECO-Buy.
          </div>
        )}
      </section>

      {/* Latest Pre-Owned Listings */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
              Fresh Arrivals
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 mt-1">
              Verified Pre-Owned Goods
            </h2>
          </div>
          <Link
            href="/listings"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
          >
            View Marketplace <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <ListingCardSkeleton key={i} />
            ))}
          </div>
        ) : listings.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {listings.map((item, idx) => (
              <ListingCard key={item.id} listing={item} index={idx} />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-12 text-center space-y-3">
            <p className="text-base font-semibold text-stone-900">
              No approved listings published yet
            </p>
            <p className="text-sm text-stone-500 max-w-md mx-auto">
              Become an ECO-Buy seller to publish your first pre-owned item, or check back soon
              once moderators approve new listings.
            </p>
            <Link
              href="/become-seller"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800"
            >
              <Store className="h-4 w-4" /> Apply as Seller
            </Link>
          </div>
        )}
      </section>

      {/* How Circular Commerce Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-emerald-950 text-white p-8 sm:p-12 grid md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <span className="inline-flex h-10 w-10 rounded-xl bg-emerald-800 text-emerald-300 items-center justify-center font-bold">
              01
            </span>
            <h3 className="text-lg font-bold">Curated &amp; Moderated</h3>
            <p className="text-sm text-emerald-200/80 leading-relaxed">
              Every seller is admin-verified and every pre-owned item passes quality moderation before
              appearing on ECO-Buy.
            </p>
          </div>
          <div className="space-y-2">
            <span className="inline-flex h-10 w-10 rounded-xl bg-emerald-800 text-emerald-300 items-center justify-center font-bold">
              02
            </span>
            <h3 className="text-lg font-bold">Protected Stripe Checkout</h3>
            <p className="text-sm text-emerald-200/80 leading-relaxed">
              Checkout securely with Stripe. Order totals, currency, and payment verification are
              checked server-side with zero double-charging.
            </p>
          </div>
          <div className="space-y-2">
            <span className="inline-flex h-10 w-10 rounded-xl bg-emerald-800 text-emerald-300 items-center justify-center font-bold">
              03
            </span>
            <h3 className="text-lg font-bold">Tracked Delivery &amp; Reviews</h3>
            <p className="text-sm text-emerald-200/80 leading-relaxed">
              Follow shipment progress from confirmation to delivery, then leave verified buyer
              reviews once your item arrives.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
