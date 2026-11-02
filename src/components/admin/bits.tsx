// Shared admin building blocks: page header, stat card, confirm-delete button.

import type { ReactNode } from "react";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export function AdminPageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  tone = "default",
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  sub?: string;
  tone?: "default" | "primary" | "warning" | "danger" | "success";
  onClick?: () => void;
}) {
  const tones = {
    default: "text-foreground",
    primary: "text-primary",
    warning: "text-amber-600 dark:text-amber-400",
    danger: "text-destructive",
    success: "text-emerald-600 dark:text-emerald-400",
  };
  return (
    <Card
      className={cn("pt-5", onClick && "cursor-pointer transition hover:shadow-md")}
      onClick={onClick}
    >
      <CardContent>
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
          <span className={cn("grid h-8 w-8 place-items-center rounded-lg bg-muted", tones[tone])}>
            <Icon className="h-4 w-4" />
          </span>
        </div>
        <p className={cn("mt-1 text-2xl font-extrabold tabular-nums", tones[tone])}>{value}</p>
        {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
      </CardContent>
    </Card>
  );
}

export function ConfirmButton({
  onConfirm,
  title,
  description,
  confirmLabel = "Delete",
  children,
  variant = "ghost",
  size = "icon",
  className,
}: {
  onConfirm: () => void | Promise<void>;
  title: string;
  description?: string;
  confirmLabel?: string;
  children: ReactNode;
  variant?: "ghost" | "outline" | "destructive" | "default" | "secondary";
  size?: "icon" | "sm" | "default";
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant={variant} size={size} className={className}>
          {children}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className={cn(confirmLabel === "Delete" && "bg-destructive text-white hover:bg-destructive/90")}
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void Promise.resolve(onConfirm()).finally(() => setBusy(false));
            }}
          >
            {busy ? "Working…" : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
