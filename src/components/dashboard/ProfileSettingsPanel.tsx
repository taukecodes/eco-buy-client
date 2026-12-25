"use client";

import React, { useEffect, useState } from "react";
import { Save, Upload, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import type { UserProfile } from "@/types";
import { uploadImageToImgbb } from "@/lib/utils";
import { toastError, toastSuccess } from "@/lib/swal";

export function ProfileSettingsPanel() {
  const { user, refreshUser } = useAuth();

  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    address: user?.address || "",
    bio: user?.bio || "",
    avatar: user?.avatar || user?.avatarUrl || user?.image || "",
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || "",
      phone: user.phone || "",
      address: user.address || "",
      bio: user.bio || "",
      avatar: user.avatar || user.avatarUrl || user.image || "",
    });
  }, [user]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageToImgbb(file);
      setForm((prev) => ({ ...prev, avatar: url }));
      toastSuccess("Image uploaded", "Click Save Profile to apply your new avatar.");
    } catch (err) {
      toastError("Upload failed", (err as Error)?.message || "Could not upload image.");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest<UserProfile>("/users/me", {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim() || null,
          address: form.address.trim() || null,
          bio: form.bio.trim() || null,
          avatar: form.avatar.trim() || null,
        }),
      });
      const savedAvatar = res.data?.avatar ?? (form.avatar.trim() || null);
      try {
        // BetterAuth reads user.image from the shared users collection; keep it in sync.
        await authClient.updateUser({ image: savedAvatar || null });
      } catch (err) {
        console.warn("[ECO-Buy] Could not sync BetterAuth avatar:", err);
      }
      await refreshUser();
      toastSuccess("Profile updated", "Your ECO-Buy profile details have been saved.");
    } catch (err) {
      toastError("Update failed", (err as Error)?.message || "Could not save profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-6">
      <div className="flex items-center gap-2">
        <User className="h-5 w-5 text-emerald-700" />
        <h2 className="text-lg font-bold text-stone-900">Profile Settings</h2>
      </div>

      <form onSubmit={handleSave} className="space-y-4 max-w-2xl">
        <div className="flex items-center gap-4">
          <img
            src={
              form.avatar ||
              "https://placehold.co/120x120/ecfdf5/0f5132?text=ECO"
            }
            alt={form.name || "Avatar"}
            className="h-16 w-16 rounded-2xl object-cover border border-stone-200"
          />
          <div className="space-y-1.5">
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-xs font-semibold text-stone-700 cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Uploading..." : "Upload Avatar"}
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
                disabled={uploading}
              />
            </label>
            <p className="text-[11px] text-stone-400">Or paste an image URL below.</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">Full Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">Phone</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+1 555-0100"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">Avatar URL</label>
          <input
            type="url"
            value={form.avatar}
            onChange={(e) => setForm({ ...form, avatar: e.target.value })}
            placeholder="https://..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">
            Default Shipping Address
          </label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="123 Maple St, Austin, TX"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">Bio</label>
          <textarea
            rows={3}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            placeholder="Share a quick note about your eco-shopping interests..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </form>
    </div>
  );
}
