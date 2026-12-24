"use client";

import React, { useState } from "react";
import { Mail, MapPin, MessageSquare, Phone, Send } from "lucide-react";
import { alertSuccess, toastError } from "@/lib/swal";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      toastError("Missing fields", "Please fill out your name, email, and message.");
      return;
    }
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 350));
    setSubmitting(false);
    await alertSuccess(
      "Message Received",
      "Thank you for reaching out to ECO-Buy Support. Our community team will reply within 24 hours."
    );
    setForm({ name: "", email: "", subject: "", message: "" });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="grid md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
              Support &amp; Trust
            </p>
            <h1 className="text-3xl font-bold text-stone-900 mt-1">Contact ECO-Buy</h1>
            <p className="text-sm text-stone-600 mt-2 leading-relaxed">
              Questions about seller verification, an order shipment, or Stripe payment receipts?
              Send us a message anytime.
            </p>
          </div>

          <div className="space-y-4 rounded-3xl border border-stone-200 bg-white p-6">
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-emerald-700 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-stone-900">Email Support</p>
                <p className="text-sm text-stone-500">support@eco-buy.community</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-5 w-5 text-emerald-700 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-stone-900">Community Desk</p>
                <p className="text-sm text-stone-500">Mon–Fri, 9:00 AM – 6:00 PM</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-emerald-700 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-stone-900">Marketplace Hub</p>
                <p className="text-sm text-stone-500">Circular Commerce Commons, Suite 204</p>
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="md:col-span-7 rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2 text-lg font-bold text-stone-900">
            <MessageSquare className="h-5 w-5 text-emerald-700" /> Send a Message
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">Your Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Alex Rivera"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="alex@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">Subject</label>
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="Order inquiry, seller onboarding, feedback..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">Message</label>
            <textarea
              required
              rows={5}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Tell us how we can help..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Sending..." : "Send Message"}
          </button>
        </form>
      </div>
    </div>
  );
}
