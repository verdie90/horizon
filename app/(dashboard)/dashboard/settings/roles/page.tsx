"use client";

import { useState } from "react";
import { Plus, Trash2, Edit2, Shield } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { useTenantCollection } from "@/lib/hooks/useFirestore";
import { Role } from "@/lib/types";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal, ConfirmModal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";

const schema = z.object({
  name: z.string().min(1, "Nama role wajib diisi"),
  description: z.string().optional(),
  permissions: z.array(z.string()).min(1, "Pilih minimal 1 izin"),
});

type FormData = z.infer<typeof schema>;

const PERMISSION_GROUPS: Record<string, string[]> = {
  "Dasbor": ["dashboard:view"],
  "CRM - Leads": ["crm:leads:view", "crm:leads:create", "crm:leads:edit", "crm:leads:delete"],
  "CRM - Kontak": ["crm:contacts:view", "crm:contacts:create", "crm:contacts:edit", "crm:contacts:delete"],
  "CRM - Deals": ["crm:deals:view", "crm:deals:create", "crm:deals:edit", "crm:deals:delete"],
  "CRM - Pipeline": ["crm:pipeline:view", "crm:pipeline:manage"],
  "WhatsApp": ["whatsapp:send"],
  "Pengaturan": ["settings:website", "settings:users", "settings:roles", "settings:language", "settings:billing", "settings:backup"],
  "Notifikasi": ["notifications:view"],
};

export default function RolesSettingsPage() {
  const { data: roles, add, update, remove } = useTenantCollection<Role>("roles");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [deleteModal, setDeleteModal] = useState({ open: false, id: "" });
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);

  const { register, handleSubmit, reset, setValue, formState: { errors, isSubmitting } } =
    useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { permissions: [] } });

  const togglePerm = (perm: string) => {
    const next = selectedPerms.includes(perm)
      ? selectedPerms.filter((p) => p !== perm)
      : [...selectedPerms, perm];
    setSelectedPerms(next);
    setValue("permissions", next);
  };

  const toggleGroup = (group: string[], perms: string[]) => {
    const allSelected = perms.every((p) => selectedPerms.includes(p));
    const next = allSelected
      ? selectedPerms.filter((p) => !perms.includes(p))
      : [...new Set([...selectedPerms, ...perms])];
    setSelectedPerms(next);
    setValue("permissions", next);
  };

  const openAdd = () => {
    setEditing(null);
    setSelectedPerms([]);
    reset({ name: "", description: "", permissions: [] });
    setModalOpen(true);
  };

  const openEdit = (role: Role) => {
    setEditing(role);
    setSelectedPerms(role.permissions);
    reset({ name: role.name, description: role.description, permissions: role.permissions });
    setModalOpen(true);
  };

  const onSubmit = async (data: FormData) => {
    try {
      if (editing) {
        await update(editing.id, { name: data.name, description: data.description, permissions: selectedPerms });
        toast.success("Role diperbarui");
      } else {
        await add({ name: data.name, description: data.description || "", permissions: selectedPerms, isSystem: false });
        toast.success("Role dibuat");
      }
      setModalOpen(false);
    } catch { toast.error("Terjadi kesalahan"); }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await remove(deleteModal.id);
      toast.success("Role dihapus");
      setDeleteModal({ open: false, id: "" });
    } catch { toast.error("Gagal"); }
    finally { setDeleteLoading(false); }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Manajemen Peran & Izin</CardTitle>
            <CardDescription>Buat dan kelola role dengan izin yang dapat dikonfigurasi secara dinamis</CardDescription>
          </div>
          <Button size="sm" onClick={openAdd}><Plus className="w-4 h-4" />Buat Role</Button>
        </CardHeader>

        <div className="mt-4 space-y-3">
          {roles.map((role) => (
            <div key={role.id} className="flex items-start justify-between p-4 rounded-xl border border-border hover:bg-(--accent)/30 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-(--primary)/10 rounded-lg flex items-center justify-center">
                  <Shield className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-foreground">{role.name}</p>
                    {role.isSystem && <Badge variant="default" className="text-[10px]">System</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{role.description}</p>
                  <p className="text-xs text-muted-foreground mt-1">{role.permissions.length} izin aktif</p>
                </div>
              </div>
              {!role.isSystem && (
                <div className="flex gap-1">
                  <button onClick={() => openEdit(role)} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => setDeleteModal({ open: true, id: role.id })} className="p-1.5 rounded-md hover:bg-red-100 dark:hover:bg-red-900/20 text-muted-foreground hover:text-red-500 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Role: ${editing.name}` : "Buat Role Baru"}
        size="xl"
        footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Batal</Button><Button type="submit" form="role-form" loading={isSubmitting}>Simpan</Button></>}
      >
        <form id="role-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Nama Role" error={errors.name?.message} {...register("name")} />
          <Input label="Deskripsi" {...register("description")} />
          {errors.permissions && <p className="text-xs text-destructive">{errors.permissions.message}</p>}

          <div className="space-y-4">
            <p className="text-sm font-medium text-foreground">Izin ({selectedPerms.length} dipilih)</p>
            {Object.entries(PERMISSION_GROUPS).map(([group, perms]) => {
              const allSelected = perms.every((p) => selectedPerms.includes(p));
              const someSelected = perms.some((p) => selectedPerms.includes(p));
              return (
                <div key={group} className="border border-border rounded-lg overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.split(","), perms)}
                    className="w-full flex items-center justify-between px-4 py-2.5 bg-muted/50 hover:bg-muted transition-colors"
                  >
                    <span className="text-xs font-semibold text-foreground">{group}</span>
                    <span className={`text-xs ${allSelected ? "text-green-500" : someSelected ? "text-yellow-500" : "text-muted-foreground"}`}>
                      {allSelected ? "Semua dipilih" : someSelected ? "Sebagian" : "Tidak ada"}
                    </span>
                  </button>
                  <div className="grid grid-cols-2 gap-1 p-3">
                    {perms.map((perm) => (
                      <label key={perm} className="flex items-center gap-2 cursor-pointer p-1.5 rounded hover:bg-accent transition-colors">
                        <input
                          type="checkbox"
                          checked={selectedPerms.includes(perm)}
                          onChange={() => togglePerm(perm)}
                          className="w-3.5 h-3.5 accent-primary"
                        />
                        <span className="text-xs text-foreground">{perm}</span>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </form>
      </Modal>

      <ConfirmModal open={deleteModal.open} onClose={() => setDeleteModal({ open: false, id: "" })} onConfirm={handleDelete} title="Hapus Role" message="Apakah Anda yakin ingin menghapus role ini? Pengguna dengan role ini mungkin terdampak." loading={deleteLoading} />
    </div>
  );
}
