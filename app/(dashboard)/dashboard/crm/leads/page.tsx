"use client";

import { useState } from "react";
import { Plus, Search, Trash2, Edit2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { useTenantCollection } from "@/lib/hooks/useFirestore";
import { useI18n } from "@/lib/i18n";
import { Lead } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { StatusBadge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Modal, ConfirmModal } from "@/components/ui/Modal";
import { SkeletonTable } from "@/components/ui/Skeleton";
import { Avatar } from "@/components/ui/Avatar";

const schema = z.object({
  name: z.string().min(1, "Nama wajib diisi"),
  email: z.string().email("Email tidak valid"),
  phone: z.string().optional(),
  company: z.string().optional(),
  source: z.string().min(1, "Sumber wajib diisi"),
  status: z.enum(["new", "contacted", "qualified", "unqualified"]),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const STATUS_OPTIONS = [
  { value: "new", label: "Baru" },
  { value: "contacted", label: "Dihubungi" },
  { value: "qualified", label: "Kualifikasi" },
  { value: "unqualified", label: "Tidak Kualifikasi" },
];

const SOURCE_OPTIONS = [
  { value: "website", label: "Website" },
  { value: "referral", label: "Referral" },
  { value: "social_media", label: "Media Sosial" },
  { value: "email", label: "Email Campaign" },
  { value: "cold_call", label: "Cold Call" },
  { value: "other", label: "Lainnya" },
];

export default function LeadsPage() {
  const { data: leads, loading, add, update, remove } = useTenantCollection<Lead>("leads");
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; id: string }>({ open: false, id: "" });
  const [deleteLoading, setDeleteLoading] = useState(false);

  const {
    register, handleSubmit, reset, 
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { status: "new" } });

  const filtered = leads.filter((l) => {
    const matchSearch =
      l.name.toLowerCase().includes(search.toLowerCase()) ||
      l.email.toLowerCase().includes(search.toLowerCase()) ||
      (l.company || "").toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || l.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const openAdd = () => {
    setEditingLead(null);
    reset({ status: "new" });
    setModalOpen(true);
  };

  const openEdit = (lead: Lead) => {
    setEditingLead(lead);
    reset({
      name: lead.name, email: lead.email, phone: lead.phone,
      company: lead.company, source: lead.source, status: lead.status,
      notes: lead.notes,
    });
    setModalOpen(true);
  };

  const onSubmit = async (data: FormData) => {
    try {
      if (editingLead) {
        await update(editingLead.id, data);
        toast.success("Lead berhasil diperbarui");
      } else {
        await add({ ...data, tags: [] });
        toast.success("Lead berhasil ditambahkan");
      }
      setModalOpen(false);
      reset();
    } catch {
      toast.error("Terjadi kesalahan");
    }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await remove(deleteModal.id);
      toast.success("Lead berhasil dihapus");
      setDeleteModal({ open: false, id: "" });
    } catch {
      toast.error("Gagal menghapus lead");
    } finally {
      setDeleteLoading(false);
    }
  };

  const stats = {
    new: leads.filter((l) => l.status === "new").length,
    contacted: leads.filter((l) => l.status === "contacted").length,
    qualified: leads.filter((l) => l.status === "qualified").length,
    unqualified: leads.filter((l) => l.status === "unqualified").length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">{t.crm.leads}</h1>
          <p className="text-sm text-muted-foreground">Kelola semua prospek bisnis Anda</p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="w-4 h-4" />
          {t.crm.addLead}
        </Button>
      </div>

      {/* Stat bars */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Object.entries(stats).map(([key, count]) => (
          <Card key={key} padding="sm" className="text-center">
            <p className="text-2xl font-bold text-foreground">{count}</p>
            <StatusBadge status={key} />
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari lead berdasarkan nama, email, perusahaan..."
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-input bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm rounded-lg border border-input bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">Semua Status</option>
          {STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      {/* Table */}
      <Card padding="none" className="overflow-hidden">
        {loading ? (
          <div className="p-6"><SkeletonTable rows={5} cols={6} /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Nama</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Perusahaan</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Sumber</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Tanggal</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-muted-foreground">
                      {search || statusFilter ? "Tidak ada lead yang sesuai filter" : "Belum ada lead. Tambahkan lead pertama Anda!"}
                    </td>
                  </tr>
                ) : (
                  filtered.map((lead) => (
                    <tr key={lead.id} className="border-b border-border hover:bg-(--accent)/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={lead.name} size="sm" />
                          <div>
                            <p className="font-medium text-foreground">{lead.name}</p>
                            <p className="text-xs text-muted-foreground">{lead.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{lead.company || "-"}</td>
                      <td className="px-4 py-3 text-muted-foreground capitalize">{lead.source.replace("_", " ")}</td>
                      <td className="px-4 py-3"><StatusBadge status={lead.status} /></td>
                      <td className="px-4 py-3 text-muted-foreground">{formatDate(lead.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openEdit(lead)} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => setDeleteModal({ open: true, id: lead.id })} className="p-1.5 rounded-md hover:bg-red-100 dark:hover:bg-red-900/20 text-muted-foreground hover:text-red-500 transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingLead ? "Edit Lead" : "Tambah Lead Baru"}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" form="lead-form" loading={isSubmitting}>Simpan</Button>
          </>
        }
      >
        <form id="lead-form" onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <Input label="Nama Lengkap" error={errors.name?.message} {...register("name")} />
          </div>
          <Input label="Email" type="email" error={errors.email?.message} {...register("email")} />
          <Input label="Telepon" type="tel" {...register("phone")} />
          <Input label="Perusahaan" {...register("company")} />
          <Select label="Sumber" options={SOURCE_OPTIONS} error={errors.source?.message} {...register("source")} />
          <div className="col-span-2">
            <Select label="Status" options={STATUS_OPTIONS} error={errors.status?.message} {...register("status")} />
          </div>
          <div className="col-span-2">
            <label className="text-sm font-medium text-foreground">Catatan</label>
            <textarea
              className="mt-1.5 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring min-h-20"
              {...register("notes")}
            />
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmModal
        open={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, id: "" })}
        onConfirm={handleDelete}
        title="Hapus Lead"
        message="Apakah Anda yakin ingin menghapus lead ini? Tindakan ini tidak dapat dibatalkan."
        loading={deleteLoading}
      />
    </div>
  );
}
