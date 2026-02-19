import { SubscriptionPlan } from "@/lib/types";

export interface PlanFeatures {
  maxUsers: number;
  maxLeads: number;
  maxDeals: number;
  whatsappEnabled: boolean;
  analyticsEnabled: boolean;
  apiAccess: boolean;
  crmEnabled: boolean;
  backupEnabled: boolean;
}

export const PLAN_FEATURES: Record<SubscriptionPlan, PlanFeatures> = {
  free: {
    maxUsers: 2,
    maxLeads: 50,
    maxDeals: 10,
    whatsappEnabled: false,
    analyticsEnabled: false,
    apiAccess: false,
    crmEnabled: true,
    backupEnabled: false,
  },
  starter: {
    maxUsers: 5,
    maxLeads: 500,
    maxDeals: 100,
    whatsappEnabled: true,
    analyticsEnabled: false,
    apiAccess: false,
    crmEnabled: true,
    backupEnabled: false,
  },
  pro: {
    maxUsers: 20,
    maxLeads: 5000,
    maxDeals: 1000,
    whatsappEnabled: true,
    analyticsEnabled: true,
    apiAccess: true,
    crmEnabled: true,
    backupEnabled: true,
  },
  enterprise: {
    maxUsers: 999,
    maxLeads: 999999,
    maxDeals: 999999,
    whatsappEnabled: true,
    analyticsEnabled: true,
    apiAccess: true,
    crmEnabled: true,
    backupEnabled: true,
  },
};

export const PLAN_PRICES: Record<SubscriptionPlan, { monthly: number; annual: number }> = {
  free: { monthly: 0, annual: 0 },
  starter: { monthly: 149000, annual: 1490000 },
  pro: { monthly: 499000, annual: 4990000 },
  enterprise: { monthly: 1499000, annual: 14990000 },
};

export const PLAN_LABELS: Record<SubscriptionPlan, string> = {
  free: "Gratis",
  starter: "Starter",
  pro: "Pro",
  enterprise: "Enterprise",
};
