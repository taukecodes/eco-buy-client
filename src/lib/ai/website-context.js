import { getServerMongoDb } from "@/lib/db";
import { getExpressBaseUrl } from "@/lib/api";

export const WEBSITE_FACTS = {
  brand: "ECO-Buy",
  tagline: "Community Buy & Sell Marketplace for Pre-Owned Goods",
  routes: [
    { path: "/", purpose: "Home page with featured categories and curated pre-owned arrivals" },
    { path: "/listings", purpose: "Search, filter by category/condition/price/location, sort, and browse approved items" },
    { path: "/categories", purpose: "Browse all active marketplace categories and item counts" },
    { path: "/become-seller", purpose: "Apply to open a verified seller storefront or check application status" },
    { path: "/register", purpose: "Create a Buyer account (active immediately) or Seller account (pending admin approval)" },
    { path: "/login", purpose: "Email and password sign-in" },
    { path: "/dashboard/user", purpose: "Buyer orders, Stripe payment completion, delivered order reviews, notifications, and profile" },
    { path: "/dashboard/seller", purpose: "Verified seller listing CRUD, analytics, and order shipment updates" },
    { path: "/dashboard/admin", purpose: "Admin seller/listing approvals, category management, users, and platform analytics" },
  ],
  workflows: [
    "Buyers sign up with email/password and can browse and checkout immediately.",
    "Sellers apply via /become-seller or register with sell intent; sellerStatus starts as pending until an admin approves.",
    "New seller listings start as pending and appear in the public /listings catalog only after admin approval.",
    "Payments use Stripe Checkout and are verified idempotently on /payment/success.",
    "Verified buyer reviews can be submitted once per delivered order.",
  ],
};

export async function fetchLiveCatalogContext(queryText = "") {
  if (process.env.MONGODB_URI?.trim()) {
    try {
      const { db } = await getServerMongoDb();
      const filter = { approvalStatus: "approved", status: "active" };
      if (queryText) {
        const escaped = String(queryText)
          .trim()
          .slice(0, 60)
          .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (escaped) {
          const regex = new RegExp(escaped, "i");
          filter.$or = [
            { title: regex },
            { categoryName: regex },
            { location: regex },
            { description: regex },
          ];
        }
      }

      const [categories, matchedListings, totalActive] = await Promise.all([
        db
          .collection("categories")
          .find({ isActive: { $ne: false } })
          .sort({ name: 1 })
          .limit(20)
          .toArray(),
        db
          .collection("listings")
          .find(filter)
          .sort({ views: -1, createdAt: -1 })
          .limit(10)
          .toArray(),
        db.collection("listings").countDocuments({ approvalStatus: "approved", status: "active" }),
      ]);

      return {
        source: "mongodb",
        totalActiveListings: totalActive,
        categories: categories.map((c) => ({ name: c.name, slug: c.slug })),
        listings: matchedListings.map((l) => ({
          id: String(l._id),
          title: l.title,
          price: Number(l.price),
          currency: l.currency || "usd",
          condition: l.condition,
          categoryName: l.categoryName,
          location: l.location,
          stock: Number.isInteger(l.stock) ? l.stock : 1,
          storeName: l.storeName || l.sellerName || "",
        })),
      };
    } catch {
      // fall through to API fetch
    }
  }

  try {
    const apiBase = getExpressBaseUrl();
    const res = await fetch(
      `${apiBase}/chat/context?q=${encodeURIComponent(String(queryText || "").slice(0, 60))}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const payload = await res.json();
      if (payload?.data) {
        return { source: "api", ...payload.data };
      }
    }
  } catch {
    // offline or server stopped
  }

  return {
    source: "unavailable",
    totalActiveListings: 0,
    categories: [],
    listings: [],
  };
}

export function buildAssistantSystemPrompt(liveCatalog) {
  return [
    "You are the ECO-Buy Assistant for ECO-Buy, a community buy & sell marketplace for pre-owned goods.",
    "STRICT GROUNDING RULES:",
    "1. Answer ONLY using the verified ECO-Buy facts and live catalog JSON below.",
    "2. NEVER invent listing titles, prices, stock numbers, discounts, shipping rates, refund timeframes, or policies not present below.",
    "3. If no live listings match or live catalog data is empty/unavailable, state that honestly and point the shopper to /listings or /categories.",
    "4. Keep replies concise, helpful, and focused on ECO-Buy.",
    "5. Reply in the same language as the user's message (English or Bangla).",
    "6. Use plain natural prose only: NO markdown (backticks, asterisks, bold, headings, code fences) and NO quoted or parenthesized literals such as ('/listings'), ('seller'), or \"/listings\". Write ECO-Buy routes plainly as /listings and refer to roles, statuses, and policies in plain words without quotes or parentheses.",
    "",
    "VERIFIED ECO-BUY FACTS:",
    JSON.stringify(WEBSITE_FACTS),
    "",
    "LIVE PLATFORM DATA:",
    JSON.stringify(liveCatalog),
  ].join("\n");
}
