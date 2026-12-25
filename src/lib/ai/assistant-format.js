// Client-safe helpers for rendering ECO-Buy Assistant replies in English or Bangla.
// Kept separate from website-context.js so client components never import server-only DB code.

export const ASSISTANT_ROUTES = [
  "/dashboard/admin",
  "/dashboard/seller",
  "/dashboard/user",
  "/payment/success",
  "/become-seller",
  "/categories",
  "/listings",
  "/register",
  "/login",
  "/about",
  "/contact",
  "/",
];

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Longest first so /dashboard/seller wins over /listings and /listings/<id> wins over /listings.
const ROUTE_ALTERNATIVES = [
  ...ASSISTANT_ROUTES.map(escapeRegExp),
  "/listings/[A-Za-z0-9_-]{6,}",
].sort((a, b) => b.length - a.length);

const ROUTE_REGEX = new RegExp(
  `(?<![\\w/.])(${ROUTE_ALTERNATIVES.join("|")})(?:[/?#][^\\s"'()[\]{}<>।,;:!?]*)?`,
  "g"
);

/**
 * Normalize raw model output into clean plain text (English or Bangla).
 * Removes markdown noise and quoted/parenthesized literals such as ('/listings') or ('seller').
 */
export function sanitizeAssistantReply(raw) {
  if (typeof raw !== "string") return "";

  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\\\//g, "/")
    .replace(/```[a-zA-Z0-9_-]*\s*([\s\S]*?)```/g, "$1")
    .replace(/```/g, "")
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, "$1 ($2)")
    .replace(/\(\s*['"`«“]\s*(\/?[^\s'"()«»“”`]{1,80})\s*['"`»”]\s*\)/g, "$1")
    .replace(/['"`«“](\/[^'"()«»“”`\s]{1,80})['"`»”]/g, "$1")
    .replace(
      /(?<![\p{L}\p{N}])['"`«“]([\p{L}\p{N}_/-]{1,40})['"`»”](?![\p{L}\p{N}])/gu,
      "$1"
    )
    .replace(/`([^`\n]*)`/g, "$1")
    .replace(/(\*\*|__)(.+?)\1/g, "$2")
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1$2")
    .replace(/(^|[^_])_([^_\n]+)_(?!_)/g, "$1$2")
    .replace(/^\s*#{1,6}\s+/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Split clean assistant text into plain text and clickable ECO-Buy route segments.
 */
export function splitAssistantSegments(text) {
  const cleaned = sanitizeAssistantReply(text);
  const segments = [];
  let cursor = 0;
  let match;

  ROUTE_REGEX.lastIndex = 0;
  while ((match = ROUTE_REGEX.exec(cleaned)) !== null) {
    if (match.index > cursor) {
      segments.push({ type: "text", text: cleaned.slice(cursor, match.index) });
    }
    segments.push({ type: "link", href: match[0].replace(/\/+$/, "") || "/" });
    cursor = match.index + match[0].length;
  }

  if (cursor < cleaned.length) {
    segments.push({ type: "text", text: cleaned.slice(cursor) });
  }

  return segments;
}
