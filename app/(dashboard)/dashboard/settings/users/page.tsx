"use client";

import { useState } from "react";
import { UserPlus, Edit2, UserX, UserCheck, Search } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import toast from "react-hot-toast";
import { db } from "@/lib/firebase/client";
import { useTenantCollection } from "@/lib/hooks/useFirestore";
import { AppUser, Role } from "@/lib/types";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";

const inviteSchema = z.object({
  email: z.string().email("Email tidak valid"),
  roleId: z.string().min(1, "Pilih role"),
});
type InviteData = z.infer<typeof inviteSchema>;

const editSchema = z.object({ roleId: z.string().min(1) });
type EditData = z.infer<typeof editSchema>;

export default function UsersSettingsPage() {
  const { tenant, user } = useAuth();
  const { data: users, loading, update } = useTenantCollection<AppUser>("users");
  const { data: roles } = useTenantCollection<Role>("roles");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editUser, setEditUser] = useState<AppUser | null>(null);
  const [search, setSearch] = useState("");

  const { register: reg1, handleSubmit: hs1, reset: r1, formState: { errors: e1, isSubmitting: s1 } } = useForm<InviteData>({ resolver: zodResolver(inviteSchema) });
  const { register: reg2, handleSubmit: hs2, reset: r2, formState: { errors: e2, isSubmitting: s2 } } = useForm<EditData>({ resolver: zodResolver(editSchema) });

  const filtered = users.filter((u) =>
    u.displayName?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  const onInvite = async (data: InviteData) => {
    try {
      const role = roles.find((r) => r.id === data.roleId);
      if (!role || !tenant) return;
      const expirationTime = new Date();
      expirationTime.setTime(expirationTime.getTime() + 7 * 24 * 60 * 60 * 1000);
      await addDoc(collection(db, "tenants", tenant.id, "invitations"), {
        email: data.email,
        roleId: data.roleId,
        roleName: role.name,
        status: "pending",
        tenantId: tenant.id,
        invitedBy: user?.uid,
        createdAt: serverTimestamp(),
        expiresAt: expirationTime,
      });
      toast.success(`Undangan dikirim ke ${data.email}`);
      setInviteOpen(false);
      r1();
    } catch { toast.error("Gagal mengirim undangan"); }
  };

  const onEditSave = async (data: EditData) => {
    if (!editUser) return;
    const role = roles.find((r) => r.id === data.roleId);
    if (!role) return;
    try {
      await update(editUser.uid, { roleId: data.roleId, roleName: role.name, permissions: role.permissions } as Partial<AppUser>);
      toast.success("Role pengguna diperbarui");
      setEditUser(null);
    } catch { toast.error("Gagal memperbarui"); }
  };

  const toggleStatus = async (u: AppUser) => {
    const next = u.status === "active" ? "suspended" : "active";
    try {
      await update(u.uid, { status: next } as Partial<AppUser>);
      toast.success(next === "active" ? "Pengguna diaktifkan" : "Pengguna ditangguhkan");
    } catch { toast.error("Gagal"); }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Pengguna Tenant</CardTitle>
            <CardDescription>Kelola anggota tim, undangan, dan peran</CardDescription>
          </div>
          <Button size="sm" onClick={() => setInviteOpen(true)}><UserPlus className="w-4 h-4" />Undang Pengguna</Button>
        </CardHeader>

        <div className="mt-4">
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau email..."
              className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-(--primary)/30"
            />
          </div>

          <div className="space-y-2">
            {loading ? (
              Array(3).fill(0).map((_, i) => (
                <div key={i} className="h-16 rounded-xl skeleton" />
              ))
            ) : filtered.map((u) => (
              <div key={u.uid} className="flex items-center justify-between p-3 rounded-xl border border-border hover:bg-(--accent)/30 transition-colors">
                <div className="flex items-center gap-3">
                  <Avatar name={u.displayName || u.email} src={u.photoURL} size="md" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{u.displayName || "—"}</p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Badge variant="secondary" className="text-[10px] py-0">{u.roleName}</Badge>
                      <Badge variant={u.status === "active" ? "success" : "error"} className="text-[10px] py-0">
                        {u.status === "active" ? "Aktif" : "Ditangguhkan"}
                      </Badge>
                    </div>
                  </div>
                </div>
                {u.uid !== user?.uid && (
                  <div className="flex gap-1">
                    <button
                      onClick={() => { setEditUser(u); r2({ roleId: u.roleId }); }}
                      className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                      title="Edit role"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => toggleStatus(u)}
                      className={`p-1.5 rounded-md transition-colors text-muted-foreground ${u.status === "active" ? "hover:bg-red-100 dark:hover:bg-red-900/20 hover:text-red-500" : "hover:bg-green-100 dark:hover:bg-green-900/20 hover:text-green-500"}`}
                      title={u.status === "active" ? "Tangguhkan" : "Aktifkan"}
                    >
                      {u.status === "active" ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Invite Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Undang Pengguna Baru"
        footer={<><Button variant="outline" onClick={() => setInviteOpen(false)}>Batal</Button><Button type="submit" form="invite-form" loading={s1}>Kirim Undangan</Button></>}
      >
        <form id="invite-form" onSubmit={hs1(onInvite)} className="space-y-4">
          <Input label="Email" type="email" placeholder="nama@email.com" error={e1.email?.message} {...reg1("email")} />
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Peran</label>
            <select className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-(--primary)/30" {...reg1("roleId")}>
              <option value="">Pilih role...</option>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            {e1.roleId && <p className="text-xs text-destructive">{e1.roleId.message}</p>}
          </div>
          <p className="text-xs text-muted-foreground bg-muted rounded-lg p-3">
            Undangan berlaku selama 7 hari. Pengguna akan menerima email dengan instruksi untuk bergabung.
          </p>
        </form>
      </Modal>

      {/* Edit Role Modal */}
      <Modal
        open={!!editUser}
        onClose={() => setEditUser(null)}
        title={`Edit Role: ${editUser?.displayName || editUser?.email}`}
        footer={<><Button variant="outline" onClick={() => setEditUser(null)}>Batal</Button><Button type="submit" form="edit-role-form" loading={s2}>Simpan</Button></>}
      >
        <form id="edit-role-form" onSubmit={hs2(onEditSave)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Peran Baru</label>
            <select className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-(--primary)/30" {...reg2("roleId")}>
              <option value="">Pilih role...</option>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            {e2.roleId && <p className="text-xs text-destructive">{e2.roleId.message}</p>}
          </div>
        </form>
      </Modal>
    </div>
  );
}
