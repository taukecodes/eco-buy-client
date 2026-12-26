import Link from "next/link";
import { Github, Instagram, Mail, ShieldCheck, Recycle } from "lucide-react";
import { EcoBuyLogo } from "./Logo";

function XSocialIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M18.245 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="bg-emerald-950 text-emerald-100 border-t border-emerald-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-4">
          <EcoBuyLogo size="md" inverted />
          <p className="text-sm text-emerald-200/80 leading-relaxed">
            ECO-Buy connects local neighbors to buy and sell quality pre-owned
            goods, extending product lifecycles and reducing landfill waste.
          </p>
          <div className="flex items-center gap-3 pt-1">
            <a
              href="https://x.com"
              target="_blank"
              rel="noreferrer"
              aria-label="ECO-Buy on X"
              className="h-9 w-9 rounded-xl bg-emerald-900/80 hover:bg-emerald-800 flex items-center justify-center text-emerald-100 transition-colors"
            >
              <XSocialIcon />
            </a>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              aria-label="ECO-Buy on Instagram"
              className="h-9 w-9 rounded-xl bg-emerald-900/80 hover:bg-emerald-800 flex items-center justify-center text-emerald-100 transition-colors"
            >
              <Instagram className="h-4 w-4" />
            </a>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              aria-label="ECO-Buy on GitHub"
              className="h-9 w-9 rounded-xl bg-emerald-900/80 hover:bg-emerald-800 flex items-center justify-center text-emerald-100 transition-colors"
            >
              <Github className="h-4 w-4" />
            </a>
            <Link
              href="/contact"
              aria-label="Contact ECO-Buy"
              className="h-9 w-9 rounded-xl bg-emerald-900/80 hover:bg-emerald-800 flex items-center justify-center text-emerald-100 transition-colors"
            >
              <Mail className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
            Marketplace
          </h3>
          <ul className="space-y-2.5 text-sm text-emerald-200/80">
            <li>
              <Link
                href="/listings"
                className="hover:text-white transition-colors"
              >
                Browse All Listings
              </Link>
            </li>
            <li>
              <Link
                href="/categories"
                className="hover:text-white transition-colors"
              >
                Explore Categories
              </Link>
            </li>
            <li>
              <Link
                href="/become-seller"
                className="hover:text-white transition-colors"
              >
                Become a Verified Seller
              </Link>
            </li>
            <li>
              <Link
                href="/listings?condition=like_new"
                className="hover:text-white transition-colors"
              >
                Like-New Finds
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
            Community
          </h3>
          <ul className="space-y-2.5 text-sm text-emerald-200/80">
            <li>
              <Link
                href="/about"
                className="hover:text-white transition-colors"
              >
                Our Circular Mission
              </Link>
            </li>
            <li>
              <Link
                href="/contact"
                className="hover:text-white transition-colors"
              >
                Help & Support
              </Link>
            </li>
            <li>
              <Link
                href="/login"
                className="hover:text-white transition-colors"
              >
                Sign In
              </Link>
            </li>
            <li>
              <Link
                href="/register"
                className="hover:text-white transition-colors"
              >
                Create Account
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
            Trust & Safety
          </h3>
          <div className="rounded-2xl bg-emerald-900/50 border border-emerald-800/80 p-4 space-y-2.5 text-xs text-emerald-200/90">
            <div className="flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Admin-verified sellers & moderated listings before going live.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <Recycle className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Protected Stripe Checkout & transparent order lifecycle
                tracking.
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-emerald-900/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-emerald-300/75">
          <p>
            © {new Date().getFullYear()} ECO-Buy. Community Pre-Owned
            Marketplace.
          </p>
          <p>Built for sustainable circular commerce.</p>
        </div>
      </div>
    </footer>
  );
}
