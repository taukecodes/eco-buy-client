export function ListingCardSkeleton() {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-stone-200" />
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="h-4 w-20 rounded-full bg-stone-200" />
          <div className="h-4 w-16 rounded-full bg-stone-200" />
        </div>
        <div className="h-5 w-4/5 rounded bg-stone-200" />
        <div className="h-4 w-2/3 rounded bg-stone-100" />
        <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
          <div className="h-6 w-20 rounded bg-stone-200" />
          <div className="h-8 w-24 rounded-xl bg-stone-200" />
        </div>
      </div>
    </div>
  );
}

export function CategoryCardSkeleton() {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 animate-pulse space-y-3">
      <div className="h-11 w-11 rounded-xl bg-stone-200" />
      <div className="h-5 w-2/3 rounded bg-stone-200" />
      <div className="h-4 w-full rounded bg-stone-100" />
      <div className="h-4 w-1/3 rounded bg-stone-200" />
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="h-28 rounded-2xl border border-stone-200 bg-white p-5 space-y-3">
            <div className="h-4 w-1/2 rounded bg-stone-200" />
            <div className="h-7 w-1/3 rounded bg-stone-200" />
          </div>
        ))}
      </div>
      <div className="h-72 rounded-2xl border border-stone-200 bg-white p-6" />
      <div className="h-64 rounded-2xl border border-stone-200 bg-white p-6" />
    </div>
  );
}
