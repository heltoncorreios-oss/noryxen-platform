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

export const CUSTOM_IMAGE_ICONS: Record<
  string,
  { src: string; label: string; fit?: 'cover' | 'contain' }
> = {
  CorreiosFrota: {
    src: '/assets/aistudio/_cone_Correios_Frota_em_Azul_e_Amarelo_5b06717e.png',
    label: 'Correios Frota',
  },
  CorreiosSgpd: {
    src: '/assets/aistudio/_cone_SGPD_Correios_em_Azul_e_Amarelo_814f9347.png',
    label: 'SGPD Correios',
  },
  CorreiosLoec: {
    src: '/assets/aistudio/_cone_Correios_LOEC_com_Checklist_e_Pacote_ba40bcd9.png',
    label: 'Correios LOEC',
  },
  DocScan: {
    src: '/assets/aistudio/DocScan_7eaa457a.png',
    label: 'DocScan',
  },
  ScreenRecorder: {
    src: '/assets/aistudio/ScreenRecorder_cfbda1a9.png',
    label: 'Screen Recorder',
  },
  CorreiosRecondicionados: {
    src: '/assets/aistudio/Controle_de_Objetos_Recondicionados_60dbed50.png',
    label: 'Objetos Recondicionados',
  },
  CorreiosRefugo: {
    src: '/assets/aistudio/_cone_Correios_Controle_de_Refugo_e5c61741.png',
    label: 'Controle de Refugo',
  },
  CorreiosRoboTransfer: {
    src: '/assets/aistudio/_cone_RoboTransfer_dos_Correios__1__46725903.png',
    label: 'RoboTransfer',
  },
  CorreiosGeraeBauru: {
    src: '/assets/aistudio/Logo_Correios_Gerae_Bauru_549506b0.png',
    label: 'Correios GERAE BAURU',
    fit: 'contain',
  },
};

export const ICON_OPTIONS = [...Object.keys(CUSTOM_IMAGE_ICONS), ...Object.keys(ICON_MAP)];

interface IconRendererProps {
  name: string;
  className?: string;
}

export function IconRenderer({ name, className = 'w-5 h-5' }: IconRendererProps) {
  const custom = CUSTOM_IMAGE_ICONS[name];
  if (custom) {
    return (
      <img
        src={custom.src}
        alt={custom.label}
        referrerPolicy="no-referrer"
        className={
          custom.fit === 'contain'
            ? 'h-full w-full rounded-[inherit] bg-white object-contain p-0.5'
            : 'h-full w-full rounded-[inherit] object-cover scale-[1.04]'
        }
      />
    );
  }
  const Icon = ICON_MAP[name] ?? Cpu;
  return <Icon className={className} strokeWidth={1.75} aria-hidden="true" />;
}
