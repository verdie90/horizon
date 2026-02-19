"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe, Users, Shield, Languages, Database, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const settingsNav = [
  { label: "Website", href: "/dashboard/settings", icon: <Globe className="w-4 h-4" /> },
  { label: "Pengguna", href: "/dashboard/settings/users", icon: <Users className="w-4 h-4" /> },
  { label: "Peran & Izin", href: "/dashboard/settings/roles", icon: <Shield className="w-4 h-4" /> },
  { label: "Bahasa", href: "/dashboard/settings/language", icon: <Languages className="w-4 h-4" /> },
  { label: "Backup & Restore", href: "/dashboard/settings/backup", icon: <Database className="w-4 h-4" /> },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Settings className="w-5 h-5 text-primary" />
        <h1 className="text-xl font-bold text-foreground">Pengaturan</h1>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Side nav */}
        <nav className="flex md:flex-col gap-1 md:w-52 shrink-0 overflow-x-auto">
          {settingsNav.map((item) => {
            const isActive = pathname === item.href || (item.href !== "/dashboard/settings" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-secondary-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Content */}
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}
