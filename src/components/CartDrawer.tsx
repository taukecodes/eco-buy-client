"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { CreditCard, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { alertError, toastError, toastInfo } from "@/lib/swal";

export function CartDrawer() {
  const router = useRouter();
  const {
    items,
    subtotal,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();
  const { user } = useAuth();

  const [checkingOut, setCheckingOut] = useState(false);
  const [address, setAddress] = useState({
    fullName: "",
    phone: "",
    street: "",
    city: "",
    state: "",
    postalCode: "",
    country: "US",
  });

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setIsCartOpen(false);
      toastInfo(
        "Sign in required",
        "Please sign in to complete your ECO-Buy purchase.",
      );
      router.push("/login?redirect=/listings");
      return;
    }
    if (!items.length) return;

    setCheckingOut(true);
    try {
      const orderRes = await apiRequest<{ id: string }>("/orders", {
        method: "POST",
        auth: true,
        body: JSON.stringify({
          items: items.map((item) => ({
            listingId: item.listing.id,
            quantity: item.quantity,
          })),
          shippingAddress: {
            fullName: address.fullName || user.name,
            phone: address.phone || user.phone || "000-000-0000",
            street: address.street,
            city: address.city,
            state: address.state,
            postalCode: address.postalCode,
            country: address.country || "US",
          },
        }),
      });

      const checkoutRes = await apiRequest<{ url: string; sessionId: string }>(
        "/payments/checkout-session",
        {
          method: "POST",
          auth: true,
          body: JSON.stringify({ orderId: orderRes.data.id }),
        },
      );

      if (!checkoutRes.data?.url) {
        throw new Error("Stripe Checkout URL was not returned.");
      }

      clearCart();
      setIsCartOpen(false);
      window.location.href = checkoutRes.data.url;
    } catch (err) {
      const message =
        (err as Error)?.message || "Unable to initiate Stripe Checkout.";
      toastError("Checkout error", message);
      await alertError("Checkout Failed", message);
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <AnimatePresence>
      {isCartOpen ? (
        <div className="fixed inset-0 z-51 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsCartOpen(false)}
            className="fixed inset-0 bg-stone-950/45 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col"
          >
            <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-emerald-700" />
                <h2 className="text-lg font-bold text-stone-900">
                  Your ECO-Buy Cart
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="p-2.5 rounded-xl hover:bg-stone-100 text-stone-600 cursor-pointer"
                aria-label="Close cart"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {items.length === 0 ? (
                <div className="text-center py-14 space-y-3">
                  <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                    <ShoppingBag className="h-7 w-7" />
                  </div>
                  <p className="font-semibold text-stone-900">
                    Your cart is empty
                  </p>
                  <p className="text-sm text-stone-500">
                    Discover curated pre-owned goods from verified community
                    sellers.
                  </p>
                  <Link
                    href="/listings"
                    onClick={() => setIsCartOpen(false)}
                    className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800"
                  >
                    Browse Marketplace
                  </Link>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {items.map(({ listing, quantity }) => (
                      <div
                        key={listing.id}
                        className="flex gap-3 p-3 rounded-2xl border border-stone-200 bg-stone-50/50"
                      >
                        <img
                          src={
                            listing.images?.[0] ||
                            "https://placehold.co/120x120?text=Item"
                          }
                          alt={listing.title}
                          className="h-16 w-16 rounded-xl object-cover shrink-0 bg-stone-100"
                        />
                        <div className="flex-1 min-w-0">
                          <Link
                            href={`/listings/${listing.id}`}
                            onClick={() => setIsCartOpen(false)}
                            className="text-sm font-semibold text-stone-900 hover:text-emerald-700 line-clamp-1"
                          >
                            {listing.title}
                          </Link>
                          <p className="text-xs text-stone-500">
                            {formatCurrency(listing.price)} each
                          </p>
                          <div className="mt-2 flex items-center justify-between">
                            <div className="inline-flex items-center rounded-lg border border-stone-200 bg-white">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(listing.id, quantity - 1)
                                }
                                className="p-1.5 text-stone-600 hover:text-stone-900 cursor-pointer"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="px-2.5 text-xs font-semibold">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(listing.id, quantity + 1)
                                }
                                className="p-1.5 text-stone-600 hover:text-stone-900 cursor-pointer"
                                aria-label="Increase quantity"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFromCart(listing.id)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                              aria-label="Remove item"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <form
                    id="cart-checkout-form"
                    onSubmit={handleCheckout}
                    className="pt-4 border-t border-stone-200 space-y-3"
                  >
                    <h3 className="text-sm font-bold text-stone-900">
                      Shipping Address
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        required
                        placeholder="Full name"
                        value={address.fullName || user?.name || ""}
                        onChange={(e) =>
                          setAddress({ ...address, fullName: e.target.value })
                        }
                        className="col-span-2 px-3 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                      <input
                        type="tel"
                        required
                        placeholder="Phone number"
                        value={address.phone}
                        onChange={(e) =>
                          setAddress({ ...address, phone: e.target.value })
                        }
                        className="col-span-2 px-3 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Street address"
                        value={address.street}
                        onChange={(e) =>
                          setAddress({ ...address, street: e.target.value })
                        }
                        className="col-span-2 px-3 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                      <input
                        type="text"
                        required
                        placeholder="City"
                        value={address.city}
                        onChange={(e) =>
                          setAddress({ ...address, city: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                      <input
                        type="text"
                        placeholder="Postal code"
                        value={address.postalCode}
                        onChange={(e) =>
                          setAddress({ ...address, postalCode: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>
                  </form>
                </>
              )}
            </div>

            {items.length > 0 ? (
              <div className="p-5 border-t border-stone-200 bg-stone-50 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-stone-600">
                    Subtotal (Free Community Shipping)
                  </span>
                  <span className="text-lg font-bold text-stone-900">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
                <button
                  type="submit"
                  form="cart-checkout-form"
                  disabled={checkingOut}
                  className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <CreditCard className="h-4 w-4" />
                  {checkingOut
                    ? "Redirecting to Stripe..."
                    : "Proceed to Stripe Checkout"}
                </button>
              </div>
            ) : null}
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
