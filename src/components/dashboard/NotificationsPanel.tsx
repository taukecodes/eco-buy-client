"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/api";
import type { NotificationItem } from "@/types";
import { formatDate } from "@/lib/utils";
import { toastError, toastSuccess } from "@/lib/swal";

export function NotificationsPanel({ onUnreadChange }: { onUnreadChange?: (count: number) => void }) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<NotificationItem[]>("/notifications?limit=30", { auth: true });
      const list = res.data || [];
      const unread = res.meta?.unreadCount ?? list.filter((n) => !n.isRead).length;
      setItems(list);
      setUnreadCount(unread);
      onUnreadChange?.(unread);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [onUnreadChange]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id: string) => {
    try {
      await apiRequest(`/notifications/${id}/read`, { method: "PATCH", auth: true });
      await loadNotifications();
    } catch (err) {
      toastError("Failed", (err as Error)?.message || "Could not update notification.");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest("/notifications/read-all", { method: "PATCH", auth: true });
      toastSuccess("All caught up", "Notifications marked as read.");
      await loadNotifications();
    } catch (err) {
      toastError("Failed", (err as Error)?.message || "Could not mark all read.");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/notifications/${id}`, { method: "DELETE", auth: true });
      await loadNotifications();
    } catch (err) {
      toastError("Failed", (err as Error)?.message || "Could not delete notification.");
    }
  };

  return (
    <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-emerald-700" />
          <h2 className="text-lg font-bold text-stone-900">Notifications</h2>
          {unreadCount > 0 ? (
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
              {unreadCount} unread
            </span>
          ) : null}
        </div>
        {unreadCount > 0 ? (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 cursor-pointer"
          >
            <CheckCheck className="h-4 w-4" /> Mark all read
          </button>
        ) : null}
      </div>

      {loading ? (
        <div className="space-y-2.5 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 rounded-2xl bg-stone-100" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-200 p-10 text-center text-sm text-stone-500">
          No notifications yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl border p-4 flex items-start justify-between gap-4 ${
                n.isRead ? "border-stone-200 bg-white" : "border-emerald-200 bg-emerald-50/40"
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-stone-900">{n.title}</p>
                  {!n.isRead ? (
                    <span className="h-2 w-2 rounded-full bg-emerald-600" />
                  ) : null}
                </div>
                <p className="text-xs text-stone-600">{n.message}</p>
                <div className="flex items-center gap-3 pt-1 text-[11px] text-stone-400">
                  <span>{formatDate(n.createdAt)}</span>
                  {n.link ? (
                    <Link href={n.link} className="text-emerald-700 font-semibold hover:underline">
                      Open link
                    </Link>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!n.isRead ? (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n.id)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    Mark read
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => handleDelete(n.id)}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  aria-label="Delete notification"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
