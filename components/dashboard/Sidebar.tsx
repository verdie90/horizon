"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Users, Building2, Settings, Bell, ChevronDown,
  ChevronUp, UserPlus, Handshake, GitBranch, MessageCircle, CreditCard,
  LogOut, HelpCircle, Layers
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/lib/i18n";
import { Avatar } from "../ui/Avatar";
import { useState } from "react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  permission?: string;
  children?: NavItem[];
}

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname();
  const { appUser, tenant, logout, hasPermission } = useAuth();
  const { t } = useI18n();
  const [crmOpen, setCrmOpen] = useState(pathname.startsWith("/dashboard/crm"));

  const navItems: NavItem[] = [
    {
      label: t.nav.dashboard,
      href: "/dashboard",
      icon: <LayoutDashboard className="w-4 h-4" />,
      permission: "dashboard:view",
    },
    {
      label: t.nav.crm,
      href: "/dashboard/crm",
      icon: <Building2 className="w-4 h-4" />,
      children: [
        {
          label: t.nav.leads,
          href: "/dashboard/crm/leads",
          icon: <UserPlus className="w-4 h-4" />,
          permission: "crm:leads:view",
        },
        {
          label: t.nav.contacts,
          href: "/dashboard/crm/contacts",
          icon: <Users className="w-4 h-4" />,
          permission: "crm:contacts:view",
        },
        {
          label: t.nav.deals,
          href: "/dashboard/crm/deals",
          icon: <Handshake className="w-4 h-4" />,
          permission: "crm:deals:view",
        },
        {
          label: t.nav.pipeline,
          href: "/dashboard/crm/pipeline",
          icon: <GitBranch className="w-4 h-4" />,
          permission: "crm:pipeline:view",
        },
      ],
    },
    {
      label: "WhatsApp",
      href: "/dashboard/whatsapp",
      icon: <MessageCircle className="w-4 h-4" />,
      permission: "whatsapp:send",
    },
    {
      label: t.nav.notifications,
      href: "/dashboard/notifications",
      icon: <Bell className="w-4 h-4" />,
      permission: "notifications:view",
    },
    {
      label: t.nav.billing,
      href: "/dashboard/billing",
      icon: <CreditCard className="w-4 h-4" />,
    },
  ];

  const settingsItems: NavItem[] = [
    {
      label: t.nav.settings,
      href: "/dashboard/settings",
      icon: <Settings className="w-4 h-4" />,
      permission: "settings:website",
    },
    {
      label: t.nav.help,
      href: "/dashboard/help",
      icon: <HelpCircle className="w-4 h-4" />,
    },
  ];

  const NavLink = ({ item }: { item: NavItem }) => {
    if (item.permission && !hasPermission(item.permission)) return null;
    const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
    return (
      <Link
        href={item.href}
        onClick={onClose}
        className={cn(
          "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all",
          isActive
            ? "bg-primary text-primary-foreground"
            : "text-secondary-foreground hover:bg-accent hover:text-foreground"
        )}
      >
        {item.icon}
        {item.label}
      </Link>
    );
  };

  return (
    <aside className="flex flex-col h-full bg-card border-r border-border w-65">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-5 border-b border-border">
        <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
          <Layers className="w-4 h-4 text-white" />
        </div>
        <div>
          <p className="text-sm font-bold text-foreground">Horizon</p>
          <p className="text-xs text-muted-foreground truncate max-w-40">
            {tenant?.name || "SaaS Platform"}
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          if (item.children) {
            const hasVisibleChildren = item.children.some(
              (c) => !c.permission || hasPermission(c.permission)
            );
            if (!hasVisibleChildren) return null;
            return (
              <div key={item.href}>
                <button
                  onClick={() => setCrmOpen(!crmOpen)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-secondary-foreground hover:bg-accent hover:text-foreground transition-all"
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    {item.label}
                  </span>
                  {crmOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
                {crmOpen && (
                  <div className="ml-4 mt-1 space-y-1 pl-3 border-l border-border">
                    {item.children.map((child) => (
                      <NavLink key={child.href} item={child} />
                    ))}
                  </div>
                )}
              </div>
            );
          }
          return <NavLink key={item.href} item={item} />;
        })}

        <div className="border-t border-border my-3" />

        {settingsItems.map((item) => (
          <NavLink key={item.href} item={item} />
        ))}
      </nav>

      {/* User */}
      <div className="px-3 py-4 border-t border-border">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-accent transition-all">
          <Avatar src={appUser?.photoURL} name={appUser?.displayName} size="sm" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">
              {appUser?.displayName}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {appUser?.roleName}
            </p>
          </div>
          <button
            onClick={logout}
            className="p-1.5 rounded-md hover:bg-(--destructive)/10 text-muted-foreground hover:text-destructive transition-all"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
