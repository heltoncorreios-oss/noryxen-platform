import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Clock,
  Cpu,
  Globe,
  Smartphone,
} from 'lucide-react';
import type { EcosystemIndicators, PortalTab } from '../../types/index';

interface HeroSectionProps {
  indicators: EcosystemIndicators;
  loading: boolean;
  onNavigateTab: (tab: PortalTab, statusFilter?: 'all' | 'deploying') => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/noryxen_hero_system_1796397709010.jpg';

export function HeroSection({
  indicators,
  loading,
  onNavigateTab,
}: HeroSectionProps) {
  const [imageError, setImageError] = useState(false);

  const indicatorItems: Array<{
    label: string;
    value: number;
    detail: string;
    tab: PortalTab;
    statusFilter?: 'all' | 'deploying';
    Icon: typeof Bot;
    highlighted?: boolean;
  }> = [
    {
      label: 'Automações',
      value: indicators.automations,
      detail: 'Fluxos e robôs operacionais',
      tab: 'automations',
      Icon: Bot,
      highlighted: true,
    },
    {
      label: 'Sistemas',
      value: indicators.systems,
      detail: 'Plataformas web corporativas',
      tab: 'systems',
      Icon: Globe,
    },
    {
      label: 'Aplicativos',
      value: indicators.apps,
      detail: 'Pacotes Android (.apk) e desktop',
      tab: 'apps',
      Icon: Smartphone,
    },
    {
      label: 'Em implantação',
      value: indicators.deploying,
      detail: 'Em fase de publicação assistida',
      tab: 'systems',
      statusFilter: 'deploying',
      Icon: Clock,
    },
  ];

  return (
    <section
      id="topo"
      className="relative overflow-hidden bg-gradient-to-b from-[#0B1220] via-[#0B1220] to-[#101A2B]"
    >
      {/* Subtle corporate blue radial lighting (no neon) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 65% 45% at 18% 12%, rgba(37, 99, 235, 0.14), transparent 70%), radial-gradient(ellipse 50% 45% at 85% 20%, rgba(59, 130, 246, 0.08), transparent 70%)',
        }}
      />

      <div className="relative mx-auto max-w-6xl px-6 pt-8 pb-8 lg:pt-11 lg:pb-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
          {/* Left column: Balanced corporate proposition & navigation CTAs */}
          <div className="lg:col-span-6 flex flex-col space-y-5">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="h-px w-5 bg-[#3B82F6] shrink-0" aria-hidden="true" />
                <p className="text-[11px] sm:text-xs font-semibold tracking-[0.14em] uppercase text-[#3B82F6]">
                  TECNOLOGIA QUE SIMPLIFICA. INTELIGÊNCIA QUE TRANSFORMA.
                </p>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-[#F8FAFC] leading-[1.06]"
                style={{
                  fontSize: 'clamp(2.2rem, 3.8vw, 3.35rem)',
                  textWrap: 'balance',
                }}
              >
                Um ecossistema.
                <br />
                <span className="text-slate-200">Infinitas soluções.</span>
              </h1>

              <p className="max-w-lg text-[15px] sm:text-base leading-relaxed text-[#94A3B8]">
                Automação, inteligência e tecnologia para transformar processos, otimizar
                operações e simplificar a gestão.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={() => onNavigateTab('automations')}
                className="inline-flex items-center gap-2.5 rounded-xl border border-[#3B82F6]/40 bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-5 py-3 text-sm font-semibold text-[#F8FAFC] shadow-[0_12px_28px_-12px_rgba(37,99,235,0.7)] transition-all duration-150 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Explorar automações</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('systems')}
                className="inline-flex items-center gap-2 rounded-xl border border-[#263449] bg-[#131F32] px-5 py-3 text-sm font-semibold text-[#F8FAFC] transition-colors duration-150 hover:border-[#3B82F6]/50 hover:bg-[#192943] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Conhecer sistemas</span>
                <ArrowUpRight className="w-4 h-4 text-[#3B82F6]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('apps')}
                className="inline-flex items-center gap-2 rounded-xl border border-[#263449] bg-[#131F32] px-5 py-3 text-sm font-semibold text-[#F8FAFC] transition-colors duration-150 hover:border-[#3B82F6]/50 hover:bg-[#192943] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Smartphone className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                <span>Ver aplicativos</span>
              </button>
            </div>
          </div>

          {/* Right column: Preserved architectural image with balanced framing */}
          <div className="lg:col-span-6">
            <div className="relative h-60 sm:h-72 lg:h-[330px] overflow-hidden rounded-2xl border border-[#263449] bg-[#131F32] shadow-[0_24px_50px_-24px_rgba(0,0,0,0.8)] ring-1 ring-inset ring-white/[0.04]">
              {!imageError ? (
                <>
                  <img
                    src={HERO_IMAGE_PATH}
                    alt="Infraestrutura modular e linhas de precisão do ecossistema NORYXEN"
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="h-full w-full object-cover object-center"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1220]/90 via-[#0B1220]/25 to-transparent"
                    aria-hidden="true"
                  />
                </>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#192943] via-[#131F32] to-[#0B1220] p-8 text-center">
                  <Cpu className="mb-3 h-10 w-10 text-[#3B82F6]" strokeWidth={1.5} />
                  <p className="font-display text-sm font-semibold text-[#F8FAFC]">
                    Central Tecnológica NORYXEN
                  </p>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 border-t border-white/[0.06] bg-[#0B1220]/60 backdrop-blur-sm px-5 py-3.5">
                <p className="text-xs font-medium text-[#F8FAFC]/90">
                  Arquitetura unificada para automações Windows, sistemas web e aplicativos Android
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive 4-column indicators strip below Hero split */}
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {indicatorItems.map((item) => {
            const Icon = item.Icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigateTab(item.tab, item.statusFilter)}
                className={`group flex flex-col justify-between rounded-2xl border p-5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer shadow-[0_10px_28px_-18px_rgba(0,0,0,0.7)] ${
                  item.highlighted
                    ? 'border-[#3B82F6]/35 bg-[#192943] hover:border-[#3B82F6]/60'
                    : 'border-[#263449] bg-[#131F32] hover:border-[#3B82F6]/45 hover:bg-[#192943]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#263449] bg-[#101A2B] text-[#3B82F6]">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <p className="text-xs font-medium text-[#94A3B8] group-hover:text-[#F8FAFC] transition-colors truncate">
                      {item.label}
                    </p>
                  </div>
                  <ArrowUpRight
                    className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#3B82F6] transition-colors shrink-0"
                    aria-hidden="true"
                  />
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <p className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC] tabular-nums">
                    {loading ? '—' : item.value}
                  </p>
                </div>

                <p className="mt-1 text-xs text-[#94A3B8]">{item.detail}</p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
