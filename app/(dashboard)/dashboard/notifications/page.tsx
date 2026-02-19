"use client";

import { Bell, CheckCheck } from "lucide-react";
import { useNotifications } from "@/lib/hooks/useNotifications";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { AppNotification } from "@/lib/types";

const typeStyles: Record<AppNotification["type"], string> = {
  info: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
  success: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400",
  warning: "bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400",
  error: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
};

export default function NotificationsPage() {
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } = useNotifications();
  const { t } = useI18n();

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">{t.notifications.title}</h1>
          <p className="text-sm text-muted-foreground">
            {unreadCount > 0 ? `${unreadCount} notifikasi belum dibaca` : "Semua notifikasi telah dibaca"}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={markAllAsRead}>
            <CheckCheck className="w-4 h-4" />
            {t.notifications.markAllRead}
          </Button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : notifications.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-12 text-center">
          <Bell className="w-12 h-12 text-muted-foreground mb-3" />
          <p className="text-foreground font-medium">{t.notifications.noNotifications}</p>
          <p className="text-sm text-muted-foreground mt-1">Anda akan menerima notifikasi di sini</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.isRead && markAsRead(n.id)}
              className={cn(
                "flex gap-4 p-4 rounded-xl border border-border transition-all cursor-pointer",
                !n.isRead
                  ? "bg-(--primary)/5 border-(--primary)/20"
                  : "bg-card hover:bg-accent"
              )}
            >
              <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0", typeStyles[n.type])}>
                <Bell className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className={cn("text-sm", !n.isRead ? "font-semibold text-foreground" : "font-medium text-muted-foreground")}>
                    {n.title}
                  </p>
                  {!n.isRead && <span className="w-2 h-2 bg-primary rounded-full mt-1 shrink-0" />}
                </div>
                <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>
                <p className="text-xs text-muted-foreground mt-2">
                  {formatDate(n.createdAt, "dd MMM yyyy, HH:mm")}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
