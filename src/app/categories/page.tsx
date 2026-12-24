"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, Tag } from "lucide-react";
import { apiRequest } from "@/lib/api";
import type { Category } from "@/types";
import { CategoryCardSkeleton } from "@/components/Skeletons";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest<Category[]>("/categories?activeOnly=true")
      .then((res) => {
        if (active) setCategories(res.data || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = categories.filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.description.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Shop Sustainably
          </p>
          <h1 className="text-3xl font-bold text-stone-900 mt-1">All ECO-Buy Categories</h1>
          <p className="text-sm text-stone-500 mt-1">
            Explore curated second-hand categories from local community sellers.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter categories..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-white text-sm"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <CategoryCardSkeleton key={i} />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((cat) => (
            <Link
              key={cat.id}
              href={`/listings?category=${encodeURIComponent(cat.slug)}`}
              className="group rounded-2xl border border-stone-200 bg-white p-6 hover:border-emerald-300 hover:shadow-lg transition-all flex flex-col justify-between gap-4"
            >
              <div>
                <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4 group-hover:bg-emerald-700 group-hover:text-white transition-colors">
                  <Tag className="h-6 w-6" />
                </div>
                <h2 className="text-lg font-bold text-stone-900 group-hover:text-emerald-800">
                  {cat.name}
                </h2>
                <p className="text-sm text-stone-500 mt-1.5">
                  {cat.description || "Verified pre-owned goods in this aisle."}
                </p>
              </div>
              <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs font-semibold text-emerald-700">
                <span>{cat.listingCount} active listing(s)</span>
                <span className="inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Browse <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center text-sm text-stone-500">
          No categories match your filter.
        </div>
      )}
    </div>
  );
}
