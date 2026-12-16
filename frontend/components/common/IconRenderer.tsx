import {
  Activity,
  BarChart3,
  Boxes,
  ClipboardList,
  Cpu,
  Database,
  FileCheck2,
  Gauge,
  Globe,
  Layers,
  PackageCheck,
  Settings2,
  ShieldCheck,
  Smartphone,
  Terminal,
  Truck,
  Workflow,
  type LucideIcon,
} from 'lucide-react';

export const ICON_MAP: Record<string, LucideIcon> = {
  FileCheck2,
  Truck,
  Activity,
  PackageCheck,
  ClipboardList,
  Cpu,
  Database,
  ShieldCheck,
  Workflow,
  BarChart3,
  Boxes,
  Terminal,
  Globe,
  Layers,
  Gauge,
  Settings2,
  Smartphone,
};

export const ICON_OPTIONS = Object.keys(ICON_MAP);

interface IconRendererProps {
  name: string;
  className?: string;
}

export function IconRenderer({ name, className = 'w-5 h-5' }: IconRendererProps) {
  const Icon = ICON_MAP[name] ?? Cpu;
  return <Icon className={className} strokeWidth={1.75} aria-hidden="true" />;
}
