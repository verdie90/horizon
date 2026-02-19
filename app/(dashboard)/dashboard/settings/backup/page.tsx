"use client";

import { useState, useRef } from "react";
import { Download, Upload, FileText, CheckCircle, AlertCircle } from "lucide-react";
import { collection, getDocs } from "firebase/firestore";
import toast from "react-hot-toast";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { formatDate } from "@/lib/utils";

type BackupRecord = { id: string; createdAt: Date; collections: string[]; size: string; status: "success" | "failed" };

const COLLECTIONS = ["leads", "contacts", "deals", "roles", "notifications"];

export default function BackupSettingsPage() {
  const { tenant } = useAuth();
  const [exporting, setExporting] = useState(false);
  const [, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState<"idle" | "success" | "error">("idle");
  const [history, setHistory] = useState<BackupRecord[]>([
    { id: "1", createdAt: new Date(Date.now() - 86400000), collections: COLLECTIONS, size: "124 KB", status: "success" },
    { id: "2", createdAt: new Date(Date.now() - 172800000), collections: COLLECTIONS, size: "118 KB", status: "success" },
  ]);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    if (!tenant) return;
    setExporting(true);
    try {
      const backup: Record<string, unknown[] | Record<string, string>> = { _meta: { exportedAt: new Date().toISOString(), tenantId: tenant.id, tenantName: tenant.name } };
      for (const col of COLLECTIONS) {
        const snap = await getDocs(collection(db, "tenants", tenant.id, col));
        backup[col] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
      const json = JSON.stringify(backup, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `backup-${tenant.slug}-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);

      const sizeKB = Math.round(blob.size / 1024);
      setHistory((prev) => [{ id: Date.now().toString(), createdAt: new Date(), collections: COLLECTIONS, size: `${sizeKB} KB`, status: "success" }, ...prev]);
      toast.success("Backup berhasil diunduh");
    } catch {
      toast.error("Gagal membuat backup");
    } finally {
      setExporting(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !tenant) return;
    setImporting(true);
    setImportStatus("idle");
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      // Validate structure
      if (!data._meta || !data._meta.tenantId) throw new Error("Format tidak valid");
      setImportStatus("success");
      toast.success("File backup valid. Restore disimulasikan (tidak diterapkan pada data aktual dalam mode demo).");
    } catch {
      setImportStatus("error");
      toast.error("File backup tidak valid");
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="space-y-6">
      {/* Export */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Ekspor Data</CardTitle>
            <CardDescription>Unduh backup seluruh data tenant dalam format JSON</CardDescription>
          </div>
          <Button onClick={handleExport} loading={exporting}>
            <Download className="w-4 h-4" /> Ekspor Sekarang
          </Button>
        </CardHeader>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
          {COLLECTIONS.map((col) => (
            <div key={col} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/50 border border-border">
              <FileText className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs text-foreground">{col}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Import */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Restore Data</CardTitle>
            <CardDescription>Pulihkan data dari file backup JSON sebelumnya</CardDescription>
          </div>
        </CardHeader>
        <div className="mt-4 space-y-4">
          <div
            onClick={() => fileRef.current?.click()}
            className="relative flex flex-col items-center justify-center gap-3 p-8 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary hover:bg-(--primary)/5 transition-all"
          >
            <Upload className="w-8 h-8 text-muted-foreground" />
            <div className="text-center">
              <p className="text-sm font-medium text-foreground">Klik untuk memilih file</p>
              <p className="text-xs text-muted-foreground mt-0.5">Hanya file .json yang didukung</p>
            </div>
            <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImportFile} />
          </div>

          {importStatus === "success" && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
              <CheckCircle className="w-5 h-5 text-green-500 shrink-0" />
              <p className="text-sm text-green-700 dark:text-green-300">File backup valid. Dalam lingkungan produksi, data akan dipulihkan ke Firestore.</p>
            </div>
          )}
          {importStatus === "error" && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
              <p className="text-sm text-red-700 dark:text-red-300">File tidak valid atau format tidak dikenali.</p>
            </div>
          )}
        </div>
      </Card>

      {/* History */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Riwayat Backup</CardTitle>
            <CardDescription>Backup yang telah dilakukan sebelumnya</CardDescription>
          </div>
        </CardHeader>
        <div className="mt-4 space-y-2">
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">Belum ada riwayat backup</p>
          ) : history.map((rec) => (
            <div key={rec.id} className="flex items-center justify-between p-3 rounded-xl border border-border">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${rec.status === "success" ? "bg-green-100 dark:bg-green-900/30" : "bg-red-100 dark:bg-red-900/30"}`}>
                  {rec.status === "success" ? <CheckCircle className="w-4 h-4 text-green-500" /> : <AlertCircle className="w-4 h-4 text-red-500" />}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{formatDate(rec.createdAt)}</p>
                  <p className="text-xs text-muted-foreground">{rec.collections.length} koleksi · {rec.size}</p>
                </div>
              </div>
              <span className={`text-xs font-medium ${rec.status === "success" ? "text-green-500" : "text-red-500"}`}>
                {rec.status === "success" ? "Berhasil" : "Gagal"}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
