# eco-buy-client

Next.js App Router + Tailwind CSS + Framer Motion + BetterAuth frontend for **ECO-Buy**.

## Scripts

- `npm run dev` — Start Next.js development server
- `npm run typecheck` — Run TypeScript type checks (`tsc --noEmit`)
- `npm run lint` — Run ESLint checks
- `npm run build` — Build production Next.js bundle

## Environment Setup

Copy `.env.example` to `.env.local` and configure public keys (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_BETTER_AUTH_URL`, `NEXT_PUBLIC_IMGBB_API_KEY`) alongside server-only keys (`BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `JWT_SECRET`, `MONGODB_URI`, `MONGODB_DB_NAME`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `CHATBOT_REQUIRE_AUTH`). Use the same `MONGODB_URI` and `JWT_SECRET` as `eco-buy-server/.env` so BetterAuth JWT/JWKS verification and the grounded assistant catalog work.

## Placeholder Test Credentials

- Buyer: `buyer.demo@ecobuy.example` / `ChangeMeBuyer123!`
- Seller: `seller.demo@ecobuy.example` / `ChangeMeSeller123!`
- Admin: `admin.demo@ecobuy.example` / `ChangeMeAdmin123!`
  ..
  ....
