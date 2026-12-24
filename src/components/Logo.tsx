import Link from "next/link";

export function EcoBuyLogo({
  href = "/",
  size = "md",
  inverted = false,
}: {
  href?: string;
  size?: "sm" | "md" | "lg";
  inverted?: boolean;
}) {
  const iconSize = size === "sm" ? "h-8 w-8" : size === "lg" ? "h-11 w-11" : "h-9 w-9";
  const textSize = size === "sm" ? "text-lg" : size === "lg" ? "text-2xl" : "text-xl";

  return (
    <Link href={href} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <span
        className={`${iconSize} rounded-xl flex items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-105 ${
          inverted
            ? "bg-emerald-400 text-emerald-950"
            : "bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-600 text-white"
        }`}
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
          <path
            d="M19.5 4.5C13.5 4.5 8.5 7.5 6.2 12.2C4.8 15 5.1 18.2 7 20C9 21.8 12.3 21.7 15.1 19.8C19.2 17 20.5 11.2 19.5 4.5Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7 20C9.5 15.5 13 12 18.5 7.5"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <circle cx="15.5" cy="15.5" r="1.5" fill="currentColor" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`${textSize} font-bold tracking-tight ${
            inverted ? "text-white" : "text-stone-900"
          }`}
        >
          ECO-<span className={inverted ? "text-emerald-300" : "text-emerald-700"}>Buy</span>
        </span>
        <span
          className={`text-[10px] font-medium tracking-widest uppercase ${
            inverted ? "text-emerald-200/80" : "text-stone-500"
          }`}
        >
          Circular Market
        </span>
      </span>
    </Link>
  );
}
