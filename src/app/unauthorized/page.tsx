import Link from "next/link";
import { Home, ShieldAlert } from "lucide-react";

export default function UnauthorizedPage() {
  return (
    <div className="min-h-[65vh] flex flex-col items-center justify-center px-4 py-16 text-center space-y-5">
      <div className="h-16 w-16 rounded-3xl bg-rose-50 text-rose-600 flex items-center justify-center">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-rose-600">
          403 Unauthorized
        </p>
        <h1 className="text-4xl font-bold text-stone-900">Access Restricted</h1>
        <p className="text-sm text-stone-500 max-w-md mx-auto">
          You don&apos;t have the required account permissions or seller approval to view this
          section.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800"
        >
          <Home className="h-4 w-4" /> Return Home
        </Link>
        <Link
          href="/login"
          className="px-5 py-2.5 rounded-xl border border-stone-200 bg-white text-stone-800 text-sm font-semibold hover:bg-stone-50"
        >
          Switch Account
        </Link>
      </div>
    </div>
  );
}
