/**
 * Demo Data Seed Script
 * Usage: npx ts-node -P tsconfig.json scripts/seed.ts
 *
 * Creates a demo tenant with 3 users, 20+ leads, 15+ contacts, 10+ deals,
 * pipeline stages, roles and notifications.
 */

import * as admin from "firebase-admin";
import { ServiceAccount } from "firebase-admin";

// ── Init ──────────────────────────────────────────────────────────────────────
const serviceAccount: ServiceAccount = {
  projectId: "jiwara-1f8e8",
  clientEmail: "firebase-adminsdk-fbsvc@jiwara-1f8e8.iam.gserviceaccount.com",
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n") ?? "",
};

if (!admin.apps.length) {
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
}

const db = admin.firestore();
const auth = admin.auth();

// ── Helpers ───────────────────────────────────────────────────────────────────
const ts = () => admin.firestore.FieldValue.serverTimestamp();
const id = () => db.collection("_").doc().id;
const rand = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const randN = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

// ── Data ──────────────────────────────────────────────────────────────────────
const TENANT_ID = "demo-tenant-001";
const TENANT_SLUG = "demo";

const PERMISSIONS_ALL = [
  "dashboard:view",
  "crm:leads:view","crm:leads:create","crm:leads:edit","crm:leads:delete",
  "crm:contacts:view","crm:contacts:create","crm:contacts:edit","crm:contacts:delete",
  "crm:deals:view","crm:deals:create","crm:deals:edit","crm:deals:delete",
  "crm:pipeline:view","crm:pipeline:manage",
  "whatsapp:send",
  "settings:website","settings:users","settings:roles","settings:language","settings:billing","settings:backup",
  "notifications:view",
];

const ROLES = [
  { id: "role-admin", name: "Super Admin", description: "Akses penuh ke semua fitur", permissions: PERMISSIONS_ALL, isSystem: true },
  { id: "role-manager", name: "Manager", description: "Kelola CRM dan tim", permissions: ["dashboard:view","crm:leads:view","crm:leads:create","crm:leads:edit","crm:contacts:view","crm:contacts:create","crm:contacts:edit","crm:deals:view","crm:deals:create","crm:deals:edit","crm:pipeline:view","crm:pipeline:manage","whatsapp:send","notifications:view","settings:users"], isSystem: false },
  { id: "role-staff", name: "Staff", description: "Akses CRM terbatas", permissions: ["dashboard:view","crm:leads:view","crm:leads:create","crm:contacts:view","crm:deals:view","crm:pipeline:view","notifications:view"], isSystem: false },
];

const USERS_DEF = [
  { uid: "demo-user-admin", email: "admin@demo.com", displayName: "Admin Demo", roleId: "role-admin", roleName: "Super Admin" },
  { uid: "demo-user-manager", email: "manager@demo.com", displayName: "Budi Santoso", roleId: "role-manager", roleName: "Manager" },
  { uid: "demo-user-staff", email: "staff@demo.com", displayName: "Sari Dewi", roleId: "role-staff", roleName: "Staff" },
];

const LEAD_SOURCES = ["website","referral","social_media","cold_call","email_campaign","event","other"];
const LEAD_STATUSES = ["new","contacted","qualified","unqualified","converted"];
const DEAL_STAGES = ["prospecting","qualification","proposal","negotiation","closed_won","closed_lost"];
const COMPANIES = ["PT Maju Bersama","CV Teknologi Nusantara","PT Sinar Abadi","UD Bintang Mas","PT Global Inovasi","PT Karya Mandiri","CV Prestasi Jaya","PT Digital Solusi","PT Nusa Kreasi","UD Mitra Sukses","PT Citra Cemerlang","PT Rajawali Utama"];
const FIRST_NAMES = ["Budi","Andi","Dian","Siti","Rini","Agus","Hendra","Dewi","Fitri","Wahyu","Rizki","Maya","Joko","Nurul","Bayu"];
const LAST_NAMES = ["Santoso","Wijaya","Kusuma","Rahayu","Pratama","Setiawan","Hidayat","Susanti","Purnama","Maharani","Nugroho","Lestari","Wibowo","Permata","Saputra"];
const name = () => `${rand(FIRST_NAMES)} ${rand(LAST_NAMES)}`;
const email = (n: string) => `${n.toLowerCase().replace(/\s+/g,".")}@example.com`;
const phone = () => `08${randN(10,99)}${randN(10000000,99999999)}`;
const pastDate = (daysAgo: number) => admin.firestore.Timestamp.fromDate(new Date(Date.now() - daysAgo * 86400000));

async function seed() {
  console.log("🌱 Starting seed...\n");

  // ── 1. Tenant ────────────────────────────────────────────────────────────────
  await db.doc(`tenants/${TENANT_ID}`).set({
    id: TENANT_ID,
    name: "Demo Company",
    slug: TENANT_SLUG,
    email: "admin@demo.com",
    plan: "pro",
    status: "active",
    ownerId: "demo-user-admin",
    createdAt: ts(),
    updatedAt: ts(),
    settings: { timezone: "Asia/Jakarta", currency: "IDR", language: "id", logoUrl: "", primaryColor: "#6366f1" },
  });
  console.log("✅ Tenant created");

  // ── 2. Roles ─────────────────────────────────────────────────────────────────
  for (const role of ROLES) {
    await db.doc(`tenants/${TENANT_ID}/roles/${role.id}`).set({ ...role, tenantId: TENANT_ID, createdAt: ts(), updatedAt: ts() });
  }
  console.log("✅ Roles created (3)");

  // ── 3. Auth Users + Firestore user docs ───────────────────────────────────────
  for (const u of USERS_DEF) {
    try {
      await auth.createUser({ uid: u.uid, email: u.email, displayName: u.displayName, password: "Demo@1234", emailVerified: true });
    } catch (e: any) { if (e.code !== "auth/uid-already-exists" && e.code !== "auth/email-already-exists") throw e; }
    const role = ROLES.find((r) => r.id === u.roleId)!;
    await db.doc(`tenants/${TENANT_ID}/users/${u.uid}`).set({
      id: u.uid, uid: u.uid, tenantId: TENANT_ID,
      displayName: u.displayName, email: u.email, photoURL: null,
      roleId: u.roleId, roleName: u.roleName, permissions: role.permissions,
      status: "active", createdAt: ts(), updatedAt: ts(), lastLoginAt: ts(),
    });
  }
  console.log("✅ Users created (3)");

  // ── 4. Leads (20) ────────────────────────────────────────────────────────────
  const batch1 = db.batch();
  for (let i = 0; i < 20; i++) {
    const n = name();
    const ref = db.collection(`tenants/${TENANT_ID}/leads`).doc();
    batch1.set(ref, {
      id: ref.id, tenantId: TENANT_ID,
      firstName: n.split(" ")[0], lastName: n.split(" ")[1],
      email: email(n), phone: phone(),
      company: rand(COMPANIES), source: rand(LEAD_SOURCES), status: rand(LEAD_STATUSES),
      notes: "Lead dari program marketing Q1",
      assignedTo: rand(USERS_DEF).uid, assignedToName: rand(USERS_DEF).displayName,
      createdBy: "demo-user-admin",
      createdAt: pastDate(randN(1, 90)), updatedAt: pastDate(randN(0, 30)),
    });
  }
  await batch1.commit();
  console.log("✅ Leads created (20)");

  // ── 5. Contacts (15) ─────────────────────────────────────────────────────────
  const batch2 = db.batch();
  for (let i = 0; i < 15; i++) {
    const n = name();
    const ref = db.collection(`tenants/${TENANT_ID}/contacts`).doc();
    batch2.set(ref, {
      id: ref.id, tenantId: TENANT_ID,
      firstName: n.split(" ")[0], lastName: n.split(" ")[1],
      email: email(n), phone: phone(),
      company: rand(COMPANIES), jobTitle: rand(["CEO","CTO","Marketing Manager","Sales Director","IT Manager","Owner"]),
      notes: "Kontak strategis",
      assignedTo: rand(USERS_DEF).uid, assignedToName: rand(USERS_DEF).displayName,
      createdBy: "demo-user-admin",
      createdAt: pastDate(randN(1, 120)), updatedAt: pastDate(randN(0, 30)),
    });
  }
  await batch2.commit();
  console.log("✅ Contacts created (15)");

  // ── 6. Deals (10) ────────────────────────────────────────────────────────────
  const batch3 = db.batch();
  for (let i = 0; i < 10; i++) {
    const n = name();
    const ref = db.collection(`tenants/${TENANT_ID}/deals`).doc();
    batch3.set(ref, {
      id: ref.id, tenantId: TENANT_ID,
      name: `Deal ${rand(COMPANIES)} #${randN(100,999)}`,
      contactName: n, contactEmail: email(n),
      value: randN(5000000, 500000000),
      currency: "IDR",
      stage: rand(DEAL_STAGES),
      probability: randN(10, 95),
      expectedCloseDate: admin.firestore.Timestamp.fromDate(new Date(Date.now() + randN(7, 180) * 86400000)),
      notes: "Deal prospek tinggi",
      assignedTo: rand(USERS_DEF).uid, assignedToName: rand(USERS_DEF).displayName,
      createdBy: "demo-user-admin",
      createdAt: pastDate(randN(1, 60)), updatedAt: pastDate(randN(0, 20)),
    });
  }
  await batch3.commit();
  console.log("✅ Deals created (10)");

  // ── 7. Pipeline ───────────────────────────────────────────────────────────────
  const pipeline = db.collection(`tenants/${TENANT_ID}/pipelines`).doc("default");
  await pipeline.set({
    id: "default", tenantId: TENANT_ID, name: "Pipeline Utama", isDefault: true,
    stages: DEAL_STAGES.map((s, i) => ({ id: s, name: s.replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase()), order: i, color: ["#6366f1","#3b82f6","#f59e0b","#10b981","#22c55e","#ef4444"][i] })),
    createdAt: ts(), updatedAt: ts(),
  });
  console.log("✅ Pipeline created");

  // ── 8. Notifications (5 per user) ────────────────────────────────────────────
  const NOTIF_TYPES = ["lead_new","deal_won","contact_added","payment_received","system_alert"];
  const NOTIF_MSGS: Record<string, string> = {
    lead_new: "Lead baru ditambahkan ke sistem",
    deal_won: "Deal berhasil ditutup!",
    contact_added: "Kontak baru ditambahkan",
    payment_received: "Pembayaran berhasil diterima",
    system_alert: "Pembaruan sistem telah diterapkan",
  };
  const batch4 = db.batch();
  for (const u of USERS_DEF) {
    for (let i = 0; i < 5; i++) {
      const type = rand(NOTIF_TYPES) as string;
      const ref = db.collection(`tenants/${TENANT_ID}/notifications`).doc();
      batch4.set(ref, {
        id: ref.id, tenantId: TENANT_ID, userId: u.uid,
        type, title: (type as string).replace(/_/g," ").replace(/\b\w/g,(c: string)=>c.toUpperCase()),
        message: NOTIF_MSGS[type], read: Math.random() > 0.5,
        link: "/dashboard", createdAt: pastDate(randN(0, 14)),
      });
    }
  }
  await batch4.commit();
  console.log("✅ Notifications created (15 total)");

  // ── Done ─────────────────────────────────────────────────────────────────────
  console.log(`
🎉 Seed complete!

Demo Credentials:
  Admin:   admin@demo.com   / Demo@1234
  Manager: manager@demo.com / Demo@1234
  Staff:   staff@demo.com   / Demo@1234

Tenant slug: ${TENANT_SLUG}
`);
  process.exit(0);
}

seed().catch((err) => { console.error("❌ Seed failed:", err); process.exit(1); });
