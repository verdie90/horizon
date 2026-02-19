"use client";

import { useState, useEffect } from "react";
import { Check, Zap, Star, Crown } from "lucide-react";
import { collection, query, where, onSnapshot, orderBy } from "firebase/firestore";
import { db, auth } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/lib/i18n";
import { PLAN_FEATURES, PLAN_PRICES, PLAN_LABELS } from "@/lib/constants/plans";
import { formatCurrency, formatDate } from "@/lib/utils";
import { SubscriptionPlan, Subscription, Invoice } from "@/lib/types";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import toast from "react-hot-toast";

const PLAN_ICONS: Record<SubscriptionPlan, React.ReactNode> = {
  free: <Zap className="w-5 h-5" />,
  starter: <Star className="w-5 h-5" />,
  pro: <Crown className="w-5 h-5" />,
  enterprise: <Crown className="w-5 h-5 text-yellow-500" />,
};

export default function BillingPage() {
  const { appUser, tenant } = useAuth();
  useI18n();
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");
  const [loadingPlan, setLoadingPlan] = useState<string>("");
  const [, setSubscriptions] = useState<Subscription[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  useEffect(() => {
    if (!appUser?.tenantId) return;
    const q = query(collection(db, "subscriptions"), where("tenantId", "==", appUser.tenantId), orderBy("createdAt", "desc"));
    return onSnapshot(q, (snap) => setSubscriptions(snap.docs.map(d => ({ id: d.id, ...d.data() }) as Subscription)));
  }, [appUser?.tenantId]);

  useEffect(() => {
    if (!appUser?.tenantId) return;
    const q = query(collection(db, "invoices"), where("tenantId", "==", appUser.tenantId), orderBy("createdAt", "desc"));
    return onSnapshot(q, (snap) => setInvoices(snap.docs.map(d => ({ id: d.id, ...d.data() }) as Invoice)));
  }, [appUser?.tenantId]);

  const handleUpgrade = async (plan: SubscriptionPlan) => {
    if (plan === "free") return;
    setLoadingPlan(plan);
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch("/api/midtrans/create-token", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ plan, billingCycle }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membuat token pembayaran");

      // Open Midtrans Snap popup
      if (typeof window !== "undefined" && (window as unknown as { snap?: { pay: (token: string, opts: Record<string, unknown>) => void } }).snap) {
        (window as unknown as { snap: { pay: (token: string, opts: Record<string, unknown>) => void } }).snap.pay(data.token, {
          onSuccess: () => toast.success("Pembayaran berhasil!"),
          onPending: () => toast("Menunggu pembayaran..."),
          onError: () => toast.error("Pembayaran gagal"),
          onClose: () => {},
        });
      } else {
        window.location.href = data.redirect_url;
      }
    } catch (err: unknown) {
      toast.error((err as Error).message);
    } finally {
      setLoadingPlan("");
    }
  };

  const plans: SubscriptionPlan[] = ["free", "starter", "pro", "enterprise"];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold text-foreground">Tagihan & Langganan</h1>
        <p className="text-sm text-(--muted-foreground)">Kelola paket dan pembayaran Anda</p>
      </div>

      {/* Current Plan */}
      <Card>
        <CardHeader>
          <CardTitle>Paket Aktif</CardTitle>
          <StatusBadge status={tenant?.subscriptionStatus || "inactive"} />
        </CardHeader>
        <div className="flex items-center gap-4 mt-2">
          <div className="w-12 h-12 bg-(--primary)/10 rounded-xl flex items-center justify-center text-primary">
            {PLAN_ICONS[tenant?.plan || "free"]}
          </div>
          <div>
            <p className="text-lg font-bold text-foreground">{PLAN_LABELS[tenant?.plan || "free"]}</p>
            {tenant?.subscriptionExpiresAt && (
              <p className="text-sm text-(--muted-foreground)">
                Berakhir: {formatDate(tenant.subscriptionExpiresAt)}
              </p>
            )}
          </div>
        </div>
      </Card>

      {/* Billing cycle toggle */}
      <div className="flex items-center gap-4">
        <h2 className="text-base font-semibold text-foreground">Pilih Paket</h2>
        <div className="flex rounded-lg border border-border overflow-hidden">
          <button
            onClick={() => setBillingCycle("monthly")}
            className={`px-4 py-1.5 text-sm font-medium transition-colors ${billingCycle === "monthly" ? "bg-primary text-white" : "bg-card text-(--muted-foreground)"}`}
          >
            Bulanan
          </button>
          <button
            onClick={() => setBillingCycle("annual")}
            className={`px-4 py-1.5 text-sm font-medium transition-colors ${billingCycle === "annual" ? "bg-primary text-white" : "bg-card text-(--muted-foreground)"}`}
          >
            Tahunan <span className="ml-1 text-xs bg-green-500 text-white px-1.5 rounded-full">-20%</span>
          </button>
        </div>
      </div>

      {/* Plan cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {plans.map((plan) => {
          const price = PLAN_PRICES[plan][billingCycle];
          const features = PLAN_FEATURES[plan];
          const isCurrent = tenant?.plan === plan;
          const isPro = plan === "pro";

          return (
            <div
              key={plan}
              className={`relative rounded-xl border p-5 flex flex-col gap-4 ${isPro ? "border-primary shadow-lg shadow-(--primary)/10" : "border-border"} bg-card`}
            >
              {isPro && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-xs font-bold px-3 py-1 rounded-full">Populer</div>}
              <div>
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-2 ${isPro ? "bg-primary text-white" : "bg-(--muted) text-foreground"}`}>
                  {PLAN_ICONS[plan]}
                </div>
                <h3 className="font-bold text-foreground">{PLAN_LABELS[plan]}</h3>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-foreground">
                    {price === 0 ? "Gratis" : formatCurrency(price)}
                  </span>
                  {price > 0 && <span className="text-xs text-(--muted-foreground)">/{billingCycle === "monthly" ? "bln" : "thn"}</span>}
                </div>
              </div>

              <ul className="space-y-2 flex-1">
                {[
                  `${features.maxUsers === 999 ? "Tanpa batas" : features.maxUsers} pengguna`,
                  `${features.maxLeads >= 999999 ? "Tanpa batas" : features.maxLeads.toLocaleString()} leads`,
                  features.crmEnabled ? "CRM lengkap" : null,
                  features.whatsappEnabled ? "WhatsApp Business" : null,
                  features.analyticsEnabled ? "Analytics lanjutan" : null,
                  features.backupEnabled ? "Backup & Restore" : null,
                ].filter(Boolean).map((f, i) => (
                  <li key={i} className="flex items-center gap-2 text-xs text-(--muted-foreground)">
                    <Check className="w-3.5 h-3.5 text-green-500 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>

              <Button
                variant={isCurrent ? "secondary" : isPro ? "primary" : "outline"}
                className="w-full"
                onClick={() => !isCurrent && handleUpgrade(plan)}
                loading={loadingPlan === plan}
                disabled={isCurrent || plan === "free"}
              >
                {isCurrent ? "Paket Aktif" : plan === "free" ? "Mulai Gratis" : "Pilih Paket"}
              </Button>
            </div>
          );
        })}
      </div>

      {/* Invoice history */}
      {invoices.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Riwayat Faktur</CardTitle></CardHeader>
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  {["No. Faktur", "Tanggal", "Jumlah", "Status"].map(h => (
                    <th key={h} className="text-left px-3 py-2 text-xs font-medium text-(--muted-foreground)">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} className="border-b border-border hover:bg-(--accent)/50">
                    <td className="px-3 py-3 font-mono text-sm text-foreground">{inv.invoiceNumber}</td>
                    <td className="px-3 py-3 text-(--muted-foreground)">{formatDate(inv.createdAt)}</td>
                    <td className="px-3 py-3 font-semibold text-foreground">{formatCurrency(inv.amount, inv.currency)}</td>
                    <td className="px-3 py-3"><StatusBadge status={inv.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
