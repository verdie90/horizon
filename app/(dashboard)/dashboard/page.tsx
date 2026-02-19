"use client";

import { useEffect, useState } from "react";
import {
  UserPlus, Users, Handshake, TrendingUp, Activity,
  ArrowUpRight, ArrowDownRight, Zap
} from "lucide-react";
import { collection, query, where, getCountFromServer } from "firebase/firestore";
import dynamic from "next/dynamic";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useAnalytics } from "@/lib/hooks/useAnalytics";
import { useI18n } from "@/lib/i18n";
import { Card } from "@/components/ui/Card";
import { SkeletonStatCard } from "@/components/ui/Skeleton";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";

const RevenueChart = dynamic(() => import("@/components/dashboard/RevenueChart"), { ssr: false });
const ActivityChart = dynamic(() => import("@/components/dashboard/ActivityChart"), { ssr: false });

interface StatCard {
  label: string;
  value: string;
  change: number;
  icon: React.ReactNode;
  color: string;
}

export default function DashboardPage() {
  const { appUser, tenant } = useAuth();
  const { track } = useAnalytics();
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    leads: 0, contacts: 0, deals: 0, wonDeals: 0,
  });

  useEffect(() => {
    track("page_view", { page: "dashboard" });
  }, [track]);

  useEffect(() => {
    if (!appUser?.tenantId) return;
    const fetchStats = async () => {
      try {
        const [leadsSnap, contactsSnap, dealsSnap, wonSnap] = await Promise.all([
          getCountFromServer(query(collection(db, "leads"), where("tenantId", "==", appUser.tenantId))),
          getCountFromServer(query(collection(db, "contacts"), where("tenantId", "==", appUser.tenantId))),
          getCountFromServer(query(collection(db, "deals"), where("tenantId", "==", appUser.tenantId))),
          getCountFromServer(query(collection(db, "deals"),
            where("tenantId", "==", appUser.tenantId),
            where("stage", "==", "won")
          )),
        ]);
        setStats({
          leads: leadsSnap.data().count,
          contacts: contactsSnap.data().count,
          deals: dealsSnap.data().count,
          wonDeals: wonSnap.data().count,
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [appUser?.tenantId]);

  const statCards: StatCard[] = [
    {
      label: t.dashboard.totalLeads,
      value: stats.leads.toString(),
      change: 12.5,
      icon: <UserPlus className="w-5 h-5" />,
      color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
    {
      label: t.dashboard.totalContacts,
      value: stats.contacts.toString(),
      change: 8.3,
      icon: <Users className="w-5 h-5" />,
      color: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
    },
    {
      label: t.dashboard.totalDeals,
      value: stats.deals.toString(),
      change: -2.1,
      icon: <Handshake className="w-5 h-5" />,
      color: "bg-orange-500/10 text-orange-600 dark:text-orange-400",
    },
    {
      label: "Deal Menang",
      value: stats.wonDeals.toString(),
      change: 18.7,
      icon: <TrendingUp className="w-5 h-5" />,
      color: "bg-green-500/10 text-green-600 dark:text-green-400",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            {t.dashboard.welcome}, {appUser?.displayName?.split(" ")[0]} 👋
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {formatDate(new Date(), "EEEE, dd MMMM yyyy")} &bull; {tenant?.name}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={tenant?.subscriptionStatus === "active" ? "success" : "warning"}>
            {tenant?.plan?.toUpperCase() || "FREE"}
          </Badge>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <SkeletonStatCard key={i} />)
          : statCards.map((card) => (
              <Card key={card.label} className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">{card.label}</p>
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${card.color}`}>
                    {card.icon}
                  </div>
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{card.value}</p>
                  <div className="flex items-center gap-1 mt-1">
                    {card.change >= 0 ? (
                      <ArrowUpRight className="w-3.5 h-3.5 text-green-500" />
                    ) : (
                      <ArrowDownRight className="w-3.5 h-3.5 text-red-500" />
                    )}
                    <span
                      className={`text-xs font-medium ${card.change >= 0 ? "text-green-500" : "text-red-500"}`}
                    >
                      {Math.abs(card.change)}%
                    </span>
                    <span className="text-xs text-muted-foreground">vs bulan lalu</span>
                  </div>
                </div>
              </Card>
            ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <RevenueChart />
        </div>
        <div>
          <ActivityChart />
        </div>
      </div>

      {/* Quick Actions */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Aksi Cepat</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Tambah Lead", href: "/dashboard/crm/leads", color: "bg-blue-500/10 text-blue-600 dark:text-blue-400", icon: <UserPlus className="w-5 h-5" /> },
            { label: "Tambah Kontak", href: "/dashboard/crm/contacts", color: "bg-purple-500/10 text-purple-600 dark:text-purple-400", icon: <Users className="w-5 h-5" /> },
            { label: "Buat Deal", href: "/dashboard/crm/deals", color: "bg-orange-500/10 text-orange-600 dark:text-orange-400", icon: <Handshake className="w-5 h-5" /> },
            { label: "Kirim WA", href: "/dashboard/whatsapp", color: "bg-green-500/10 text-green-600 dark:text-green-400", icon: <Activity className="w-5 h-5" /> },
          ].map((a) => (
            <a
              key={a.label}
              href={a.href}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:bg-accent transition-all"
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${a.color}`}>
                {a.icon}
              </div>
              <span className="text-xs font-medium text-foreground text-center">{a.label}</span>
            </a>
          ))}
        </div>
      </Card>
    </div>
  );
}
