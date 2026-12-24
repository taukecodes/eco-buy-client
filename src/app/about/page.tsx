import Link from "next/link";
import { Leaf, Recycle, ShieldCheck, Store, Users } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14">
      <section className="space-y-4 text-center max-w-3xl mx-auto">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
          <Leaf className="h-3.5 w-3.5" /> About ECO-Buy
        </span>
        <h1 className="text-4xl font-bold text-stone-900">
          Building a trusted circular marketplace for everyday neighbors.
        </h1>
        <p className="text-base text-stone-600 leading-relaxed">
          ECO-Buy exists to make buying and selling pre-owned goods as reliable, transparent, and
          delightful as shopping new — while keeping functional products out of landfills.
        </p>
      </section>

      <section className="grid md:grid-cols-3 gap-6">
        <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-3">
          <div className="h-11 w-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-stone-900">Admin-Approved Sellers</h2>
          <p className="text-sm text-stone-600 leading-relaxed">
            Every seller applies with storefront details and undergoes review before publishing
            listings, keeping marketplace trust high.
          </p>
        </div>

        <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-3">
          <div className="h-11 w-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Recycle className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-stone-900">Curated Quality Gate</h2>
          <p className="text-sm text-stone-600 leading-relaxed">
            Listings specify clear condition tiers — Like New, Excellent, Good, or Fair — and pass
            moderation before going live.
          </p>
        </div>

        <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-3">
          <div className="h-11 w-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Users className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-stone-900">Verified Community Reviews</h2>
          <p className="text-sm text-stone-600 leading-relaxed">
            Only buyers with confirmed, delivered orders can leave ratings — ensuring honest feedback
            for every community shop.
          </p>
        </div>
      </section>

      <section className="rounded-3xl bg-emerald-950 text-white p-8 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold">Ready to join the circular movement?</h2>
          <p className="text-sm text-emerald-200/85">
            Discover sustainable pre-owned bargains or open your verified ECO-Buy storefront.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            href="/listings"
            className="px-5 py-3 rounded-xl bg-white text-emerald-950 font-bold text-sm hover:bg-emerald-50"
          >
            Explore Listings
          </Link>
          <Link
            href="/become-seller"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 text-white font-bold text-sm hover:bg-emerald-600"
          >
            <Store className="h-4 w-4" /> Become a Seller
          </Link>
        </div>
      </section>
    </div>
  );
}
