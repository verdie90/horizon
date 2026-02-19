"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Mail, Lock, User } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

const schema = z.object({
  name: z.string().min(2, "Minimal 2 karakter"),
  email: z.string().email("Email tidak valid"),
  password: z.string().min(8, "Minimal 8 karakter"),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "Kata sandi tidak cocok",
  path: ["confirmPassword"],
});

type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const { register: registerUser, loginWithGoogle } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [showPass, setShowPass] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    try {
      await registerUser(data.email, data.password, data.name);
      toast.success("Akun berhasil dibuat! Silakan verifikasi email Anda.");
      router.push("/verify-email");
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      const msg = code === "auth/email-already-in-use"
        ? "Email sudah digunakan"
        : "Gagal membuat akun. Coba lagi.";
      toast.error(msg);
    }
  };

  const handleGoogleRegister = async () => {
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
      router.push("/dashboard");
    } catch {
      toast.error("Gagal daftar dengan Google");
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">{t.auth.register}</h1>
        <p className="text-sm text-(--muted-foreground) mt-1">
          Buat akun baru dan mulai gratis
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label={t.auth.fullName}
          type="text"
          placeholder="Nama Lengkap"
          icon={<User className="w-4 h-4" />}
          error={errors.name?.message}
          {...register("name")}
        />
        <Input
          label={t.auth.email}
          type="email"
          placeholder="nama@perusahaan.com"
          icon={<Mail className="w-4 h-4" />}
          error={errors.email?.message}
          {...register("email")}
        />
        <Input
          label={t.auth.password}
          type={showPass ? "text" : "password"}
          placeholder="Min. 8 karakter"
          icon={<Lock className="w-4 h-4" />}
          iconRight={
            <button type="button" onClick={() => setShowPass(!showPass)}>
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
          error={errors.password?.message}
          {...register("password")}
        />
        <Input
          label={t.auth.confirmPassword}
          type={showPass ? "text" : "password"}
          placeholder="Ulangi kata sandi"
          icon={<Lock className="w-4 h-4" />}
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />

        <Button type="submit" className="w-full" loading={isSubmitting}>
          Buat Akun
        </Button>
      </form>

      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-background px-2 text-(--muted-foreground)">atau</span>
        </div>
      </div>

      <Button
        variant="outline"
        className="w-full"
        onClick={handleGoogleRegister}
        loading={googleLoading}
        type="button"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
        Daftar dengan Google
      </Button>

      <p className="text-center text-sm text-(--muted-foreground) mt-6">
        {t.auth.hasAccount}{" "}
        <Link href="/login" className="text-primary font-medium hover:underline">
          {t.auth.login}
        </Link>
      </p>

      <p className="text-center text-xs text-(--muted-foreground) mt-4">
        Dengan mendaftar, Anda menyetujui{" "}
        <Link href="#" className="text-primary hover:underline">Syarat & Ketentuan</Link>{" "}
        dan{" "}
        <Link href="#" className="text-primary hover:underline">Kebijakan Privasi</Link>
      </p>
    </div>
  );
}
