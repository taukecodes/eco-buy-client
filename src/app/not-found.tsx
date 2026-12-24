import Link from "next/link";
import { Compass, Home } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="min-h-[65vh] flex flex-col items-center justify-center px-4 py-16 text-center space-y-5">
      <div className="h-16 w-16 rounded-3xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
        <Compass className="h-8 w-8" />
      </div>
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Error 404</p>
        <h1 className="text-4xl font-bold text-stone-900">Page not found</h1>
        <p className="text-sm text-stone-500 max-w-md mx-auto">
          The page or pre-owned listing you are looking for doesn&apos;t exist or may have moved.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800"
        >
          <Home className="h-4 w-4" /> Back to Home
        </Link>
        <Link
          href="/listings"
          className="px-5 py-2.5 rounded-xl border border-stone-200 bg-white text-stone-800 text-sm font-semibold hover:bg-stone-50"
        >
          Browse Marketplace
        </Link>
      </div>
    </div>
  );
}
