"use client";

import { useState } from "react";
import { Plus, Search, Trash2, Edit2, DollarSign } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { useTenantCollection } from "@/lib/hooks/useFirestore";
import { useI18n } from "@/lib/i18n";
import { Deal, Contact } from "@/lib/types";
import { formatDate, formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal, ConfirmModal } from "@/components/ui/Modal";
import { SkeletonTable } from "@/components/ui/Skeleton";

const schema = z.object({
  title: z.string().min(1, "Judul wajib diisi"),
  contactId: z.string().min(1, "Kontak wajib dipilih"),
  contactName: z.string(),
  value: z.coerce.number().min(0, "Nilai tidak boleh negatif"),
  currency: z.string().default("IDR"),
  stage: z.enum(["prospect", "proposal", "negotiation", "won", "lost"]),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const STAGE_OPTIONS = [
  { value: "prospect", label: "Prospek" },
  { value: "proposal", label: "Proposal" },
  { value: "negotiation", label: "Negosiasi" },
  { value: "won", label: "Menang" },
  { value: "lost", label: "Kalah" },
];

export default function DealsPage() {
  const { data: deals, loading, add, update, remove } = useTenantCollection<Deal>("deals");
  const { data: contacts } = useTenantCollection<Contact>("contacts");
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [deleteModal, setDeleteModal] = useState({ open: false, id: "" });
  const [deleteLoading, setDeleteLoading] = useState(false);

  const { register, handleSubmit, reset, setValue, formState: { errors, isSubmitting } } =
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    useForm<FormData>({ resolver: zodResolver(schema) as any, defaultValues: { stage: "prospect", currency: "IDR" } });

  const contactOptions = contacts.map((c) => ({
    value: c.id,
    label: `${c.firstName} ${c.lastName}${c.company ? ` - ${c.company}` : ""}`,
  }));

  const filtered = deals.filter((d) => {
    const matchSearch = d.title.toLowerCase().includes(search.toLowerCase()) || d.contactName.toLowerCase().includes(search.toLowerCase());
    const matchStage = !stageFilter || d.stage === stageFilter;
    return matchSearch && matchStage;
  });

  const totalValue = filtered.filter(d => d.stage === "won").reduce((sum, d) => sum + d.value, 0);

  const openAdd = () => { setEditing(null); reset({ stage: "prospect", currency: "IDR" }); setModalOpen(true); };
  const openEdit = (d: Deal) => {
    setEditing(d);
    reset({ title: d.title, contactId: d.contactId, contactName: d.contactName, value: d.value, currency: d.currency, stage: d.stage, notes: d.notes });
    setModalOpen(true);
  };

  const onSubmit = async (data: FormData) => {
    const contact = contacts.find((c) => c.id === data.contactId);
    const contactName = contact ? `${contact.firstName} ${contact.lastName}` : data.contactName;
    try {
      if (editing) { await update(editing.id, { ...data, contactName }); toast.success("Deal diperbarui"); }
      else { await add({ ...data, contactName, pipelineId: "default", tags: [] }); toast.success("Deal ditambahkan"); }
      setModalOpen(false);
    } catch { toast.error("Terjadi kesalahan"); }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try { await remove(deleteModal.id); toast.success("Deal dihapus"); setDeleteModal({ open: false, id: "" }); }
    catch { toast.error("Gagal"); }
    finally { setDeleteLoading(false); }
  };

  const stageSummary = STAGE_OPTIONS.map((s) => ({
    ...s,
    count: deals.filter((d) => d.stage === s.value).length,
    totalValue: deals.filter((d) => d.stage === s.value).reduce((sum, d) => sum + (d.value ?? 0), 0),
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">{t.crm.deals}</h1>
          <p className="text-sm text-muted-foreground">
            Total Won: <span className="text-green-600 font-semibold">{formatCurrency(totalValue)}</span>
          </p>
        </div>
        <Button onClick={openAdd}><Plus className="w-4 h-4" />{t.crm.addDeal}</Button>
      </div>

      {/* Stage summary */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {stageSummary.map((s) => (
          <Card key={s.value} padding="sm" className="text-center cursor-pointer hover:border-primary transition-colors" onClick={() => setStageFilter(stageFilter === s.value ? "" : s.value)}>
            <p className="text-xl font-bold text-foreground">{s.count}</p>
            <StatusBadge status={s.value} />
            <p className="text-xs text-muted-foreground mt-1">{formatCurrency(s.totalValue)}</p>
          </Card>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari deals..." className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-input bg-card focus:outline-none focus:ring-2 focus:ring-ring" />
        </div>
      </div>

      <Card padding="none" className="overflow-hidden">
        {loading ? <div className="p-6"><SkeletonTable rows={5} cols={6} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  {["Judul", "Kontak", "Nilai", "Stage", "Tanggal", "Aksi"].map(h => (
                    <th key={h} className={`px-4 py-3 font-medium text-muted-foreground ${h === "Aksi" ? "text-right" : "text-left"}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-12 text-muted-foreground">Belum ada deals</td></tr>
                ) : filtered.map((deal) => (
                  <tr key={deal.id} className="border-b border-border hover:bg-(--accent)/50 transition-colors">
                    <td className="px-4 py-3 font-medium text-foreground">{deal.title}</td>
                    <td className="px-4 py-3 text-muted-foreground">{deal.contactName}</td>
                    <td className="px-4 py-3 font-semibold text-foreground">{formatCurrency(deal.value, deal.currency)}</td>
                    <td className="px-4 py-3"><StatusBadge status={deal.stage} /></td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(deal.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEdit(deal)} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"><Edit2 className="w-4 h-4" /></button>
                        <button onClick={() => setDeleteModal({ open: true, id: deal.id })} className="p-1.5 rounded-md hover:bg-red-100 dark:hover:bg-red-900/20 text-muted-foreground hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Deal" : "Tambah Deal"} size="lg"
        footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Batal</Button><Button type="submit" form="deal-form" loading={isSubmitting}>Simpan</Button></>}>
        <form id="deal-form" onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><Input label="Judul Deal" error={errors.title?.message} {...register("title")} /></div>
          <div className="col-span-2">
            <Select label="Kontak" options={contactOptions} placeholder="Pilih kontak" error={errors.contactId?.message}
              {...register("contactId", { onChange: (e) => { const c = contacts.find(c => c.id === e.target.value); if (c) setValue("contactName", `${c.firstName} ${c.lastName}`); } })} />
          </div>
          <Input label="Nilai (IDR)" type="number" icon={<DollarSign className="w-4 h-4" />} error={errors.value?.message} {...register("value")} />
          <Select label="Stage" options={STAGE_OPTIONS} error={errors.stage?.message} {...register("stage")} />
          <div className="col-span-2">
            <label className="text-sm font-medium text-foreground">Catatan</label>
            <textarea className="mt-1.5 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring min-h-20" {...register("notes")} />
          </div>
        </form>
      </Modal>

      <ConfirmModal open={deleteModal.open} onClose={() => setDeleteModal({ open: false, id: "" })} onConfirm={handleDelete} title="Hapus Deal" message="Apakah Anda yakin ingin menghapus deal ini?" loading={deleteLoading} />
    </div>
  );
}
