import { Button as BaseButton, type ButtonProps } from "./ui/button";
import { Badge as BaseBadge, type BadgeProps } from "./ui/badge";
import { Card as BaseCard } from "./ui/card";
import { PageHeader, StatCard, EmptyState } from "./shared/page";
import { cn } from "@/lib/utils";

export { PageHeader, StatCard, EmptyState };

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <BaseCard className={cn("p-5 glass transition-all hover:border-primary/20", className)}>{children}</BaseCard>;
}

type LegacyVariant = "primary" | "secondary" | "danger";

export function Button({
  variant = "primary",
  ...props
}: Omit<ButtonProps, "variant"> & { variant?: LegacyVariant }) {
  const mapped: ButtonProps["variant"] =
    variant === "primary" ? "default" : variant === "danger" ? "destructive" : "secondary";
  return <BaseButton variant={mapped} {...props} />;
}

const colorMap = { indigo: "default", green: "success", red: "destructive", yellow: "warning" } as const;

export function Badge({
  children,
  color,
  variant,
}: {
  children: React.ReactNode;
  color?: keyof typeof colorMap;
  variant?: BadgeProps["variant"];
}) {
  if (variant) return <BaseBadge variant={variant}>{children}</BaseBadge>;
  return <BaseBadge variant={colorMap[color || "indigo"]}>{children}</BaseBadge>;
}
