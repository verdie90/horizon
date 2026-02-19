"use client";

import { useState } from "react";
import { Plus, Search, Trash2, Edit2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { useTenantCollection } from "@/lib/hooks/useFirestore";
import { useI18n } from "@/lib/i18n";
import { Contact } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Modal, ConfirmModal } from "@/components/ui/Modal";
import { SkeletonTable } from "@/components/ui/Skeleton";
import { Avatar } from "@/components/ui/Avatar";

const schema = z.object({
  firstName: z.string().min(1, "Nama depan wajib diisi"),
  lastName: z.string().optional(),
  email: z.string().email("Email tidak valid"),
  phone: z.string().optional(),
  company: z.string().optional(),
  position: z.string().optional(),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function ContactsPage() {
  const { data: contacts, loading, add, update, remove } = useTenantCollection<Contact>("contacts");
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [deleteModal, setDeleteModal] = useState({ open: false, id: "" });
  const [deleteLoading, setDeleteLoading] = useState(false);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } =
    useForm<FormData>({ resolver: zodResolver(schema) });

  const filtered = contacts.filter((c) =>
    `${c.firstName} ${c.lastName} ${c.email} ${c.company || ""}`.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => { setEditing(null); reset(); setModalOpen(true); };
  const openEdit = (c: Contact) => {
    setEditing(c);
    reset({ firstName: c.firstName, lastName: c.lastName, email: c.email, phone: c.phone, company: c.company, position: c.position, notes: c.notes });
    setModalOpen(true);
  };

  const onSubmit = async (data: FormData) => {
    try {
      if (editing) {
        await update(editing.id, data);
        toast.success("Kontak diperbarui");
      } else {
        await add({ ...data, lastName: data.lastName || "", tags: [] });
        toast.success("Kontak ditambahkan");
      }
      setModalOpen(false);
    } catch { toast.error("Terjadi kesalahan"); }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try { await remove(deleteModal.id); toast.success("Kontak dihapus"); setDeleteModal({ open: false, id: "" }); }
    catch { toast.error("Gagal menghapus"); }
    finally { setDeleteLoading(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">{t.crm.contacts}</h1>
          <p className="text-sm text-muted-foreground">{contacts.length} total kontak</p>
        </div>
        <Button onClick={openAdd}><Plus className="w-4 h-4" />{t.crm.addContact}</Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari kontak..."
          className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-input bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      <Card padding="none" className="overflow-hidden">
        {loading ? <div className="p-6"><SkeletonTable rows={5} cols={5} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  {["Kontak", "Perusahaan", "Jabatan", "Telepon", "Bergabung", "Aksi"].map(h => (
                    <th key={h} className={`px-4 py-3 font-medium text-muted-foreground ${h === "Aksi" ? "text-right" : "text-left"}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-12 text-muted-foreground">Belum ada kontak</td></tr>
                ) : filtered.map((c) => (
                  <tr key={c.id} className="border-b border-border hover:bg-accent/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={`${c.firstName} ${c.lastName}`} size="sm" />
                        <div>
                          <p className="font-medium text-foreground">{c.firstName} {c.lastName}</p>
                          <p className="text-xs text-muted-foreground">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{c.company || "-"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.position || "-"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.phone || "-"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(c.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEdit(c)} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"><Edit2 className="w-4 h-4" /></button>
                        <button onClick={() => setDeleteModal({ open: true, id: c.id })} className="p-1.5 rounded-md hover:bg-red-100 dark:hover:bg-red-900/20 text-muted-foreground hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Kontak" : "Tambah Kontak"} size="lg"
        footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Batal</Button><Button type="submit" form="contact-form" loading={isSubmitting}>Simpan</Button></>}>
        <form id="contact-form" onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-4">
          <Input label="Nama Depan" error={errors.firstName?.message} {...register("firstName")} />
          <Input label="Nama Belakang" {...register("lastName")} />
          <Input label="Email" type="email" error={errors.email?.message} {...register("email")} />
          <Input label="Telepon" {...register("phone")} />
          <Input label="Perusahaan" {...register("company")} />
          <Input label="Jabatan" {...register("position")} />
          <div className="col-span-2">
            <label className="text-sm font-medium text-foreground">Catatan</label>
            <textarea className="mt-1.5 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring min-h-20" {...register("notes")} />
          </div>
        </form>
      </Modal>
      <ConfirmModal open={deleteModal.open} onClose={() => setDeleteModal({ open: false, id: "" })} onConfirm={handleDelete} title="Hapus Kontak" message="Apakah Anda yakin ingin menghapus kontak ini?" loading={deleteLoading} />
    </div>
  );
}
