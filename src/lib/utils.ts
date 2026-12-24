import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ListingCondition } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = "usd") {
  const num = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDate(value?: string | Date | null) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function conditionLabel(condition: ListingCondition | string) {
  const map: Record<string, string> = {
    like_new: "Like New",
    excellent: "Excellent",
    good: "Good",
    fair: "Fair",
  };
  return map[condition] || condition;
}

export function conditionBadgeClass(condition: ListingCondition | string) {
  const map: Record<string, string> = {
    like_new: "bg-emerald-100 text-emerald-800 border-emerald-200",
    excellent: "bg-teal-100 text-teal-800 border-teal-200",
    good: "bg-amber-100 text-amber-800 border-amber-200",
    fair: "bg-stone-200 text-stone-800 border-stone-300",
  };
  return map[condition] || "bg-stone-100 text-stone-700 border-stone-200";
}

export function statusBadgeClass(status: string) {
  const map: Record<string, string> = {
    approved: "bg-emerald-100 text-emerald-800 border-emerald-200",
    active: "bg-emerald-100 text-emerald-800 border-emerald-200",
    paid: "bg-emerald-100 text-emerald-800 border-emerald-200",
    confirmed: "bg-sky-100 text-sky-800 border-sky-200",
    shipped: "bg-indigo-100 text-indigo-800 border-indigo-200",
    delivered: "bg-emerald-100 text-emerald-900 border-emerald-300",
    pending: "bg-amber-100 text-amber-800 border-amber-200",
    sold: "bg-stone-200 text-stone-700 border-stone-300",
    rejected: "bg-rose-100 text-rose-800 border-rose-200",
    cancelled: "bg-rose-100 text-rose-800 border-rose-200",
    refunded: "bg-purple-100 text-purple-800 border-purple-200",
    banned: "bg-rose-100 text-rose-900 border-rose-300",
  };
  return map[status] || "bg-stone-100 text-stone-700 border-stone-200";
}

export async function uploadImageToImgbb(file: File): Promise<string> {
  const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
  if (!apiKey) {
    throw new Error("ImgBB API key is not configured.");
  }

  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
    method: "POST",
    body: formData,
  });

  const payload = await response.json();
  if (!response.ok || !payload?.success || !payload?.data?.url) {
    throw new Error(payload?.error?.message || "Failed to upload image.");
  }

  return payload.data.url as string;
}
