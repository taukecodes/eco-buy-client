"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  ShoppingBag,
  Store,
  X,
} from "lucide-react";
import { EcoBuyLogo } from "./Logo";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { toastSuccess } from "@/lib/swal";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/listings", label: "Marketplace" },
  { href: "/categories", label: "Categories" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { totalItems, setIsCartOpen } = useCart();

  const [searchQuery, setSearchQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const avatarUrl = user?.avatarUrl || user?.avatar || user?.image || "";
  useEffect(() => {
    setAvatarFailed(false);
  }, [avatarUrl]);

  const dashboardHref =
    user?.role === "admin"
      ? "/dashboard/admin"
      : user?.role === "seller"
        ? "/dashboard/seller"
        : "/dashboard/user";

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    router.push(
      trimmed ? `/listings?q=${encodeURIComponent(trimmed)}` : "/listings",
    );
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    await logout();
    toastSuccess("Signed out", "You have logged out of ECO-Buy.");
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <EcoBuyLogo size="md" />
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? "bg-emerald-50 text-emerald-800 font-semibold"
                      : "text-stone-600 hover:text-stone-900 hover:bg-stone-100/70"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="hidden md:flex flex-1 max-w-sm"
        >
          <div className="relative w-full">
            <Search className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search pre-owned gems..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-200 bg-stone-50/70 text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
            />
          </div>
        </form>

        <div className="flex items-center gap-2.5">
          {!user || user.role === "user" ? (
            <Link
              href="/become-seller"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/70 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition-colors"
            >
              <Store className="h-3.5 w-3.5" />
              Become a Seller
            </Link>
          ) : null}

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="relative p-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 cursor-pointer"
            aria-label="Open shopping cart"
          >
            <ShoppingBag className="h-4 w-4" />
            {totalItems > 0 ? (
              <span className="absolute -top-1.5 -right-1.5 h-5 min-w-5 px-1 rounded-full bg-emerald-700 text-white text-[10px] font-bold flex items-center justify-center">
                {totalItems}
              </span>
            ) : null}
          </button>

          {loading ? (
            <div className="h-9 w-24 rounded-xl bg-stone-200 animate-pulse" />
          ) : user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen((v) => !v)}
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 transition-colors cursor-pointer"
              >
                {avatarUrl && !avatarFailed ? (
                  <img
                    src={avatarUrl}
                    alt={user.name || "Profile avatar"}
                    onError={() => setAvatarFailed(true)}
                    className="h-7 w-7 rounded-lg object-cover border border-emerald-100 bg-emerald-50"
                  />
                ) : (
                  <span className="h-7 w-7 rounded-lg bg-emerald-700 text-white text-xs font-bold flex items-center justify-center uppercase">
                    {user.name?.slice(0, 2) || "EB"}
                  </span>
                )}
                <span className="hidden sm:block text-left">
                  <span className="block text-xs font-semibold text-stone-900 max-w-[100px] truncate">
                    {user.name}
                  </span>
                  <span className="block text-[10px] text-emerald-700 font-medium capitalize">
                    {user.role === "seller" && user.sellerStatus === "pending"
                      ? "Seller (Pending)"
                      : user.role}
                  </span>
                </span>
                <ChevronDown className="h-4 w-4 text-stone-400" />
              </button>

              {dropdownOpen ? (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-stone-200 bg-white shadow-xl py-2 z-20">
                    <div className="px-4 py-2 border-b border-stone-100">
                      <p className="text-xs font-semibold text-stone-900 truncate">
                        {user.name}
                      </p>
                      <p className="text-[11px] text-stone-500 truncate">
                        {user.email}
                      </p>
                    </div>
                    <Link
                      href={dashboardHref}
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-stone-700 hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Dashboard
                    </Link>
                    {user.role === "seller" &&
                    user.sellerStatus === "approved" ? (
                      <Link
                        href="/dashboard/seller?tab=listings"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-stone-700 hover:bg-emerald-50 hover:text-emerald-800"
                      >
                        <Store className="h-4 w-4" />
                        My Listings
                      </Link>
                    ) : null}
                    <Link
                      href="/dashboard/user?tab=orders"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-stone-700 hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      <Package className="h-4 w-4" />
                      My Orders
                    </Link>
                    <Link
                      href="/dashboard/user?tab=profile"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-stone-700 hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      <Settings className="h-4 w-4" />
                      Profile Settings
                    </Link>
                    <div className="mt-1 pt-1 border-t border-stone-100">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        Logout
                      </button>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                href="/login"
                className="px-3.5 py-2 rounded-xl text-sm font-semibold text-stone-700 hover:bg-stone-100"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold shadow-xs"
              >
                Join Free
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl border border-stone-200 text-stone-700 cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <div className="lg:hidden border-t border-stone-200 bg-white px-4 py-4 space-y-4">
          <form onSubmit={handleSearchSubmit}>
            <div className="relative">
              <Search className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pre-owned goods..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
              />
            </div>
          </form>

          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-xl text-sm font-medium text-stone-700 hover:bg-emerald-50"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/become-seller"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl text-sm font-semibold text-emerald-800 bg-emerald-50"
            >
              Become a Seller
            </Link>
          </div>

          {!user ? (
            <div className="flex gap-2 pt-2 border-t border-stone-100">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2.5 rounded-xl border border-stone-200 text-sm font-semibold"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold"
              >
                Join Free
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}
