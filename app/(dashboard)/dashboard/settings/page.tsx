"use client";

import { useState, useEffect } from "react";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import toast from "react-hot-toast";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/firebase/client";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";

export default function WebsiteSettingsPage() {
  const { tenant, refreshUser } = useAuth();
  const [name, setName] = useState("");
  const [timezone, setTimezone] = useState("Asia/Jakarta");
  const [currency, setCurrency] = useState("IDR");
  const [language, setLanguage] = useState("id");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (tenant) {
      setName(tenant.name);
      setTimezone(tenant.settings.timezone);
      setCurrency(tenant.settings.currency);
      setLanguage(tenant.settings.defaultLanguage);
    }
  }, [tenant]);

  const handleSave = async () => {
    if (!tenant) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, "tenants", tenant.id), {
        name,
        "settings.timezone": timezone,
        "settings.currency": currency,
        "settings.defaultLanguage": language,
        updatedAt: serverTimestamp(),
      });
      await refreshUser();
      toast.success("Pengaturan disimpan");
    } catch { toast.error("Gagal menyimpan"); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Pengaturan Website</CardTitle>
            <CardDescription>Konfigurasi umum tenant Anda</CardDescription>
          </div>
        </CardHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          <div className="col-span-2">
            <Input label="Nama Perusahaan / Tenant" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <Select
            label="Timezone"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            options={[
              { value: "Asia/Jakarta", label: "WIB (Asia/Jakarta)" },
              { value: "Asia/Makassar", label: "WITA (Asia/Makassar)" },
              { value: "Asia/Jayapura", label: "WIT (Asia/Jayapura)" },
              { value: "UTC", label: "UTC" },
            ]}
          />
          <Select
            label="Mata Uang"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            options={[
              { value: "IDR", label: "IDR - Rupiah" },
              { value: "USD", label: "USD - US Dollar" },
              { value: "SGD", label: "SGD - Singapore Dollar" },
            ]}
          />
          <Select
            label="Bahasa Default"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            options={[
              { value: "id", label: "Bahasa Indonesia" },
              { value: "en", label: "English" },
            ]}
          />
        </div>
        <div className="flex justify-end mt-6">
          <Button onClick={handleSave} loading={saving}>Simpan Perubahan</Button>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Informasi Tenant</CardTitle>
            <CardDescription>Detail teknis tenant Anda</CardDescription>
          </div>
        </CardHeader>
        <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
          {[
            { label: "Tenant ID", value: tenant?.id || "-" },
            { label: "Paket", value: tenant?.plan?.toUpperCase() || "-" },
            { label: "Status", value: tenant?.subscriptionStatus || "-" },
            { label: "Owner ID", value: tenant?.ownerId || "-" },
          ].map(({ label, value }) => (
            <div key={label} className="flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">{label}</span>
              <span className="font-mono text-xs text-foreground bg-muted px-2 py-1 rounded truncate">{value}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
