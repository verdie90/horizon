import { Timestamp } from "firebase/firestore";

// ─── Tenant ───────────────────────────────────────────────────────────────────
export interface Tenant {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  plan: SubscriptionPlan;
  subscriptionStatus: "active" | "inactive" | "trial" | "cancelled";
  subscriptionExpiresAt: Timestamp | null;
  settings: TenantSettings;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface TenantSettings {
  logoUrl?: string;
  primaryColor?: string;
  defaultLanguage: string;
  timezone: string;
  currency: string;
  features: Record<string, boolean>;
}

// ─── User ─────────────────────────────────────────────────────────────────────
export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  tenantId: string;
  roleId: string;
  roleName: string;
  permissions: string[];
  isEmailVerified: boolean;
  lastLoginAt: Timestamp | null;
  status: "active" | "inactive" | "suspended";
  language: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ─── Role & Permission ────────────────────────────────────────────────────────
export interface Role {
  id: string;
  tenantId: string;
  name: string;
  description: string;
  permissions: string[];
  isSystem: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export const ALL_PERMISSIONS = [
  // Dashboard
  "dashboard:view",
  // CRM
  "crm:leads:view", "crm:leads:create", "crm:leads:edit", "crm:leads:delete",
  "crm:contacts:view", "crm:contacts:create", "crm:contacts:edit", "crm:contacts:delete",
  "crm:deals:view", "crm:deals:create", "crm:deals:edit", "crm:deals:delete",
  "crm:pipeline:view", "crm:pipeline:manage",
  // WhatsApp
  "whatsapp:send",
  // Settings
  "settings:website", "settings:users", "settings:roles", "settings:language",
  "settings:billing", "settings:backup",
  // Notifications
  "notifications:view",
] as const;

export type Permission = typeof ALL_PERMISSIONS[number];

// ─── Subscription ─────────────────────────────────────────────────────────────
export type SubscriptionPlan = "free" | "starter" | "pro" | "enterprise";

export interface Subscription {
  id: string;
  tenantId: string;
  plan: SubscriptionPlan;
  status: "active" | "inactive" | "trial" | "cancelled" | "past_due";
  midtransOrderId: string;
  midtransTransactionId?: string;
  amount: number;
  currency: string;
  billingCycle: "monthly" | "annual";
  autoRenew: boolean;
  currentPeriodStart: Timestamp;
  currentPeriodEnd: Timestamp;
  cancelledAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Invoice {
  id: string;
  tenantId: string;
  subscriptionId: string;
  invoiceNumber: string;
  amount: number;
  currency: string;
  status: "paid" | "pending" | "failed";
  paidAt?: Timestamp;
  items: InvoiceItem[];
  createdAt: Timestamp;
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

// ─── CRM ──────────────────────────────────────────────────────────────────────
export type LeadStatus = "new" | "contacted" | "qualified" | "unqualified";
export type DealStage = "prospect" | "proposal" | "negotiation" | "won" | "lost";

export interface Lead {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  source: string;
  status: LeadStatus;
  assignedTo?: string;
  notes?: string;
  tags: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Contact {
  id: string;
  tenantId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  company?: string;
  position?: string;
  address?: string;
  leadId?: string;
  tags: string[];
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Deal {
  id: string;
  tenantId: string;
  title: string;
  contactId: string;
  contactName: string;
  value: number;
  currency: string;
  stage: DealStage;
  pipelineId: string;
  assignedTo?: string;
  expectedCloseDate?: Timestamp;
  notes?: string;
  tags: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Pipeline {
  id: string;
  tenantId: string;
  name: string;
  stages: PipelineStage[];
  isDefault: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PipelineStage {
  id: string;
  name: string;
  color: string;
  order: number;
}

// ─── Notification ─────────────────────────────────────────────────────────────
export interface AppNotification {
  id: string;
  tenantId: string;
  userId: string;
  title: string;
  message: string;
  type: "info" | "success" | "warning" | "error";
  isRead: boolean;
  link?: string;
  createdAt: Timestamp;
}

// ─── Analytics Event ──────────────────────────────────────────────────────────
export interface AnalyticsEvent {
  id: string;
  tenantId: string;
  userId: string;
  event: string;
  properties: Record<string, unknown>;
  createdAt: Timestamp;
}

// ─── Misc ─────────────────────────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
