"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard, GitBranch, FileText, Users, Kanban, Zap, Mail, Bot, Code,
  Webhook, CreditCard, Building2, Share2, Camera, FolderOpen, Wrench, Globe,
  Calendar, ClipboardList, LogOut, Rocket, ChevronLeft, ChevronRight, Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useLocale } from "@/lib/i18n/context";
import { LanguageSwitcher } from "@/components/shared/language-switcher";

const navGroups = [
  {
    labelKey: "nav.ship",
    items: [
      { href: "/dashboard", labelKey: "nav.overview", icon: LayoutDashboard },
      { href: "/dashboard/snapshots", labelKey: "nav.snapshots", icon: Camera },
    ],
  },
  {
    labelKey: "nav.build",
    items: [
      { href: "/dashboard/funnels", labelKey: "nav.funnels", icon: GitBranch },
      { href: "/dashboard/websites", labelKey: "nav.websites", icon: Globe },
      { href: "/dashboard/forms", labelKey: "nav.forms", icon: FileText },
      { href: "/dashboard/surveys", labelKey: "nav.surveys", icon: ClipboardList },
      { href: "/dashboard/calendars", labelKey: "nav.calendars", icon: Calendar },
    ],
  },
  {
    labelKey: "nav.crm",
    items: [
      { href: "/dashboard/crm", labelKey: "nav.pipeline", icon: Kanban },
      { href: "/dashboard/contacts", labelKey: "nav.contacts", icon: Users },
    ],
  },
  {
    labelKey: "nav.automate",
    items: [
      { href: "/dashboard/workflows", labelKey: "nav.workflows", icon: Zap },
      { href: "/dashboard/sequences", labelKey: "nav.sequences", icon: Mail },
      { href: "/dashboard/ai", labelKey: "nav.ai", icon: Bot },
    ],
  },
  {
    labelKey: "nav.scale",
    items: [
      { href: "/dashboard/integrations", labelKey: "nav.integrations", icon: Webhook },
      { href: "/dashboard/payments", labelKey: "nav.payments", icon: CreditCard },
      { href: "/dashboard/saas", labelKey: "nav.saas", icon: Building2 },
      { href: "/dashboard/white-label", labelKey: "nav.whiteLabel", icon: Rocket },
      { href: "/dashboard/affiliates", labelKey: "nav.affiliates", icon: Share2 },
      { href: "/dashboard/organization", labelKey: "nav.organization", icon: FolderOpen },
      { href: "/dashboard/custom-code", labelKey: "nav.customCode", icon: Code },
      { href: "/dashboard/troubleshoot", labelKey: "nav.troubleshoot", icon: Wrench },
    ],
  },
];

export function AppSidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { t } = useLocale();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 72 : 260 }}
      transition={{ duration: 0.2, ease: "easeInOut" }}
      className="flex h-screen flex-col border-r border-border bg-card/50 backdrop-blur-xl"
    >
      <div className="flex h-16 items-center gap-3 border-b border-border px-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-violet-500/30">
          <Sparkles className="h-4 w-4 text-white" />
        </div>
        {!collapsed && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-w-0">
            <div className="truncate font-bold tracking-tight">Flonkstack</div>
            <div className="truncate text-[10px] text-muted-foreground">{t("nav.tagline")}</div>
          </motion.div>
        )}
        <Button
          variant="ghost"
          size="icon"
          className={cn("ml-auto shrink-0", collapsed && "mx-auto")}
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3">
        {navGroups.map((group) => (
          <div key={group.labelKey} className="mb-4">
            {!collapsed && (
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                {t(group.labelKey)}
              </p>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const label = t(item.labelKey);
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? label : undefined}
                  className={cn(
                    "mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all",
                    active
                      ? "bg-primary/15 text-primary font-medium shadow-sm"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    collapsed && "justify-center px-2"
                  )}
                >
                  <Icon className={cn("h-4 w-4 shrink-0", active && "text-primary")} />
                  {!collapsed && <span className="truncate">{label}</span>}
                  {active && !collapsed && (
                    <motion.div layoutId="nav-indicator" className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="space-y-2 border-t border-border p-3">
        {!collapsed && <LanguageSwitcher compact />}
        <button
          onClick={logout}
          className={cn(
            "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
            collapsed && "justify-center"
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && t("common.signOut")}
        </button>
      </div>
    </motion.aside>
  );
}
