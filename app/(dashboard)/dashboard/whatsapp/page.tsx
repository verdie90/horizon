"use client";

import { useState } from "react";
import { MessageCircle, Send, Phone } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { auth } from "@/lib/firebase/client";
import { useTenantCollection } from "@/lib/hooks/useFirestore";
import { Contact } from "@/lib/types";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

const schema = z.object({
  to: z.string().min(10, "Nomor telepon tidak valid").regex(/^[0-9+]+$/, "Hanya angka dan +"),
  message: z.string().min(1, "Pesan tidak boleh kosong").max(4096, "Maks 4096 karakter"),
  contactId: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface WaLog {
  id: string;
  to: string;
  message: string;
  status: string;
  createdAt: { toDate: () => Date };
}

export default function WhatsAppPage() {
  const { data: contacts } = useTenantCollection<Contact>("contacts");
  const { data: logs } = useTenantCollection<WaLog>("whatsappLogs");
  const [isSending, setIsSending] = useState(false);

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } =
    useForm<FormData>({ resolver: zodResolver(schema) });

  const contactOptions = contacts.map((c) => ({
    value: c.id,
    label: `${c.firstName} ${c.lastName} - ${c.phone || c.email}`,
  }));

  const onContactChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const c = contacts.find((c) => c.id === e.target.value);
    if (c?.phone) {
      setValue("to", c.phone.replace(/\D/g, ""));
    }
  };

  const onSubmit = async (data: FormData) => {
    setIsSending(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const resp = await fetch("/api/whatsapp/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      const result = await resp.json();
      if (!resp.ok) throw new Error(result.error || "Gagal mengirim pesan");

      toast.success(`Pesan berhasil dikirim ke ${data.to}`);
      reset();
    } catch (err: unknown) {
      toast.error((err as Error).message || "Terjadi kesalahan");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">WhatsApp Business</h1>
        <p className="text-sm text-muted-foreground">Kirim pesan WhatsApp langsung ke kontak CRM Anda</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Send Form */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                <MessageCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
              </div>
              <CardTitle>Kirim Pesan</CardTitle>
            </div>
          </CardHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Pilih Kontak (Opsional)
              </label>
              <select
                className="w-full px-3 py-2 text-sm rounded-lg border border-input bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  {...register("contactId", { onChange: onContactChange })}
              >
                <option value="">-- Pilih dari kontak CRM --</option>
                {contactOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            <Input
              label="Nomor WhatsApp"
              placeholder="628123456789"
              icon={<Phone className="w-4 h-4" />}
              error={errors.to?.message}
              {...register("to")}
            />

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Pesan <span className="text-muted-foreground">({watch("message")?.length || 0}/4096)</span>
              </label>
              <textarea
                rows={6}
                placeholder="Tulis pesan WhatsApp di sini..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-input bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                {...register("message")}
              />
              {errors.message && <p className="text-xs text-destructive mt-1">{errors.message.message}</p>}
            </div>

            <Button type="submit" className="w-full" loading={isSending}>
              <Send className="w-4 h-4" />
              Kirim Pesan WhatsApp
            </Button>
          </form>
        </Card>

        {/* Log history */}
        <Card>
          <CardHeader>
            <CardTitle>Riwayat Pesan</CardTitle>
            <span className="text-xs text-muted-foreground">{logs.length} pesan</span>
          </CardHeader>

          <div className="space-y-3 mt-4 max-h-120 overflow-y-auto">
            {logs.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">Belum ada riwayat pesan</p>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="flex gap-3 p-3 rounded-lg bg-muted/50 border border-border">
                  <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center shrink-0">
                    <MessageCircle className="w-4 h-4 text-green-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-foreground">+{log.to}</p>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${log.status === "sent" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-red-100 text-red-700"}`}>
                        {log.status}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">{log.message}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {log.createdAt?.toDate().toLocaleString("id-ID")}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
