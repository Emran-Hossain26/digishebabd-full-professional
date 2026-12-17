// Icon registry — Lucide icons addressed by a string key so admins can pick
// icons without typing emoji. Unknown keys (e.g. legacy emoji) fall back.

import {
  Box, Building2, Clapperboard, Cloud, FileText, Globe, Layers, MessageSquare, Monitor,
  Newspaper, Package, Palette, Server, ShieldCheck, Sparkles, Truck, Users, Utensils,
  Wallet, Workflow, Cpu, BarChart3, Boxes, Briefcase, Headphones, Lock,
  ClipboardCheck, Network, Wrench, HardDrive, Smartphone, Cctv, Phone, Megaphone, Search, ShieldAlert, Code2, Printer,
  type LucideIcon,
} from "lucide-react";

export const ICONS: Record<string, LucideIcon> = {
  box: Box,
  boxes: Boxes,
  building: Building2,
  users: Users,
  utensils: Utensils,
  server: Server,
  message: MessageSquare,
  truck: Truck,
  newspaper: Newspaper,
  printer: Printer,
  workflow: Workflow,
  cpu: Cpu,
  chart: BarChart3,
  briefcase: Briefcase,
  headphones: Headphones,
  lock: Lock,
  globe: Globe,
  layers: Layers,
  wallet: Wallet,
  monitor: Monitor,
  "file-text": FileText,
  "shield-check": ShieldCheck,
  palette: Palette,
  clapperboard: Clapperboard,
  sparkles: Sparkles,
  cloud: Cloud,
  package: Package,
  "clipboard-check": ClipboardCheck,
  network: Network,
  wrench: Wrench,
  "hard-drive": HardDrive,
  smartphone: Smartphone,
  cctv: Cctv,
  phone: Phone,
  megaphone: Megaphone,
  search: Search,
  "shield-alert": ShieldAlert,
  code: Code2,
};

export const ICON_KEYS = Object.keys(ICONS);

/** Older data stored emoji for categories; map the seed ids to icons. */
const CATEGORY_FALLBACK: Record<string, string> = {
  "cat-os": "monitor",
  "cat-office": "file-text",
  "cat-security": "shield-check",
  "cat-creative": "palette",
  "cat-streaming": "clapperboard",
  "cat-ai": "sparkles",
  "cat-cloud": "cloud",
};

export function iconFor(key: string | undefined, fallbackId?: string): LucideIcon {
  if (key && ICONS[key]) return ICONS[key]!;
  if (fallbackId && CATEGORY_FALLBACK[fallbackId]) return ICONS[CATEGORY_FALLBACK[fallbackId]!]!;
  return Package;
}

export function Icon({ name, fallbackId, className }: { name?: string; fallbackId?: string; className?: string }) {
  const C = iconFor(name, fallbackId);
  return <C className={className} aria-hidden="true" />;
}
