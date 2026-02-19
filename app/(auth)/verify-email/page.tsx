"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, RefreshCw, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/Button";

export default function VerifyEmailPage() {
  const { user, sendVerificationEmail, logout } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleResend = async () => {
    setLoading(true);
    try {
      await sendVerificationEmail();
      setSent(true);
      toast.success("Email verifikasi telah dikirim ulang!");
    } catch {
      toast.error("Gagal mengirim email verifikasi");
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = async () => {
    await user?.reload();
    if (user?.emailVerified) {
      toast.success("Email berhasil diverifikasi!");
      router.push("/dashboard");
    } else {
      toast.error("Email belum diverifikasi. Silakan cek email Anda.");
    }
  };

  return (
    <div className="text-center">
      <div className="w-16 h-16 bg-(--primary)/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <Mail className="w-8 h-8 text-primary" />
      </div>
      <h1 className="text-2xl font-bold text-foreground">Verifikasi Email Anda</h1>
      <p className="text-sm text-(--muted-foreground) mt-2 max-w-sm mx-auto">
        Kami telah mengirim email verifikasi ke{" "}
        <span className="font-medium text-foreground">{user?.email}</span>.
        Silakan buka email dan klik link verifikasi.
      </p>

      <div className="mt-8 space-y-3">
        <Button className="w-full" onClick={handleContinue}>
          <CheckCircle className="w-4 h-4" />
          Saya sudah verifikasi
        </Button>
        <Button
          variant="outline"
          className="w-full"
          onClick={handleResend}
          loading={loading}
          disabled={sent}
        >
          <RefreshCw className="w-4 h-4" />
          {sent ? "Email Terkirim" : "Kirim Ulang Email"}
        </Button>
      </div>

      <button
        onClick={logout}
        className="mt-6 text-sm text-(--muted-foreground) hover:text-foreground hover:underline"
      >
        Gunakan akun lain
      </button>
    </div>
  );
}
