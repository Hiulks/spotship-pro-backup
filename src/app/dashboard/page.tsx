"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  Users, GitBranch, Zap, TrendingUp, Camera, ArrowUpRight,
  AlertTriangle, Sparkles,
} from "lucide-react";
import { PageHeader, StatCard, Card, Badge, Button } from "@/components/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocale } from "@/lib/i18n/context";

interface DashboardData {
  organization: { name: string; slug: string; plan: string };
  stats: { contacts: number; funnels: number; workflows: number; opportunities: number; snapshots: number };
  automationHealth: { failedRuns: number; activeWorkflows: number };
}

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } };

export default function DashboardPage() {
  const { t } = useLocale();
  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ["dashboard"],
    queryFn: () => fetch("/api/dashboard").then((r) => r.json()),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <motion.div variants={container} initial="hidden" animate="show">
      <motion.div variants={item}>
        <PageHeader
          title={
            <span className="flex items-center gap-2">
              {t("dashboard.welcome")}
              <Sparkles className="h-5 w-5 text-primary" />
            </span>
          }
          description={`${data.organization.name} · ${data.organization.plan} ${t("dashboard.plan")}`}
        />
      </motion.div>

      <motion.div variants={item} className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label={t("dashboard.contacts")} value={data.stats.contacts} icon={<Users className="h-4 w-4" />} />
        <StatCard label={t("dashboard.funnels")} value={data.stats.funnels} icon={<GitBranch className="h-4 w-4" />} />
        <StatCard label={t("dashboard.workflows")} value={data.stats.workflows} sub={`${data.automationHealth.activeWorkflows} ${t("dashboard.active")}`} icon={<Zap className="h-4 w-4" />} />
        <StatCard label={t("dashboard.opportunities")} value={data.stats.opportunities} icon={<TrendingUp className="h-4 w-4" />} trend="up" />
        <StatCard label={t("dashboard.snapshots")} value={data.stats.snapshots} icon={<Camera className="h-4 w-4" />} />
      </motion.div>

      {data.automationHealth.failedRuns > 0 && (
        <motion.div variants={item}>
          <Card className="mb-8 border-destructive/30 bg-destructive/5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-red-400" />
                <div>
                  <div className="font-medium text-red-300">Automation issues detected</div>
                  <div className="text-sm text-red-400/80">{data.automationHealth.failedRuns} failed runs</div>
                </div>
              </div>
              <Link href="/dashboard/troubleshoot">
                <Button variant="secondary" size="sm">Troubleshoot</Button>
              </Link>
            </div>
          </Card>
        </motion.div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <motion.div variants={item}>
          <Card className="group relative overflow-hidden">
            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-primary/10 blur-2xl transition-all group-hover:bg-primary/20" />
            <h2 className="mb-2 text-lg font-semibold">Ship a client in 1 click</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Export your entire setup as a snapshot. Funnels, workflows, pipelines, forms — replicated instantly.
            </p>
            <Link href="/dashboard/snapshots" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              Go to Snapshots <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Card>
        </motion.div>

        <motion.div variants={item}>
          <Card>
            <h2 className="mb-4 text-lg font-semibold">{t("dashboard.quickActions")}</h2>
            <div className="grid grid-cols-2 gap-2">
              {[
                { href: "/dashboard/funnels", label: "New Funnel" },
                { href: "/dashboard/forms", label: "New Form" },
                { href: "/dashboard/workflows", label: "New Workflow" },
                { href: "/dashboard/crm", label: "View Pipeline" },
              ].map((a) => (
                <Link
                  key={a.href}
                  href={a.href}
                  className="rounded-lg border border-border px-3 py-2.5 text-sm transition-all hover:border-primary/50 hover:bg-primary/5 hover:text-primary"
                >
                  {a.label}
                </Link>
              ))}
            </div>
          </Card>
        </motion.div>

        <motion.div variants={item} className="lg:col-span-2">
          <Card>
            <h2 className="mb-4 text-lg font-semibold">Platform capabilities</h2>
            <div className="flex flex-wrap gap-2">
              {[
                "Funnels", "Websites", "Forms", "Surveys", "Calendars", "CRM",
                "Automations", "Email & SMS", "AI Agents", "Payments", "SaaS",
                "White Label", "Affiliates", "API & Webhooks", "Snapshots",
              ].map((f) => (
                <Badge key={f} variant="secondary">{f}</Badge>
              ))}
            </div>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
