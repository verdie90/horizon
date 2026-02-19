"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import toast from "react-hot-toast";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";

const LANGUAGES = [
  { code: "id", label: "Bahasa Indonesia", flag: "🇮🇩", native: "Indonesia" },
  { code: "en", label: "English", flag: "🇺🇸", native: "United States" },
];

export default function LanguageSettingsPage() {
  const { locale, setLocale, t } = useI18n();
  const [saving, setSaving] = useState(false);

  const handleChange = async (code: "id" | "en") => {
    setSaving(true);
    try {
      setLocale(code);
      toast.success("Bahasa diperbarui");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Pengaturan Bahasa</CardTitle>
            <CardDescription>Pilih bahasa tampilan untuk akun Anda</CardDescription>
          </div>
        </CardHeader>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {LANGUAGES.map((lang) => {
            const active = locale === lang.code;
            return (
              <button
                key={lang.code}
                onClick={() => handleChange(lang.code as "id" | "en")}
                disabled={saving}
                className={`relative flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all ${active ? "border-primary bg-(--primary)/5" : "border-border hover:border-(--primary)/50 hover:bg-(--accent)/50"}`}
              >
                <span className="text-3xl">{lang.flag}</span>
                <div>
                  <p className="text-sm font-semibold text-foreground">{lang.label}</p>
                  <p className="text-xs text-muted-foreground">{lang.native}</p>
                </div>
                {active && (
                  <span className="absolute top-3 right-3 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                    <Check className="w-3 h-3 text-white" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Translation Preview */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Pratinjau Terjemahan</CardTitle>
            <CardDescription>Contoh teks dalam bahasa yang dipilih</CardDescription>
          </div>
        </CardHeader>
        <div className="mt-4 space-y-2">
        {(["dashboard", "crm", "leads", "settings", "notifications"] as const).map((key) => (
            <div key={key} className="flex items-center justify-between py-2 border-b border-border last:border-0">
              <code className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">nav.{key}</code>
              <span className="text-sm text-foreground">{t.nav[key]}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
