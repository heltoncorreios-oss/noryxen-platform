import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Cpu } from 'lucide-react';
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
  }> = [
    {
      label: 'Total de soluções',
      value: indicators.total,
      detail: 'Disponíveis no ecossistema',
      tab: 'solutions',
    },
    {
      label: 'Automações',
      value: indicators.automations,
      detail: 'Fluxos e robôs operacionais',
      tab: 'automations',
    },
    {
      label: 'Sistemas',
      value: indicators.systems,
      detail: 'Plataformas web corporativas',
      tab: 'systems',
    },
    {
      label: 'Soluções em implantação',
      value: indicators.deploying,
      detail: 'Em fase de publicação assistida',
      tab: 'solutions',
      statusFilter: 'deploying',
    },
  ];

  return (
    <section id="topo" className="bg-[#0B1220]">
      <div className="mx-auto max-w-6xl px-6 pt-8 pb-8 lg:pt-12 lg:pb-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left column: Value proposition & window navigation CTAs */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <p className="text-sm font-medium tracking-wide text-slate-400">
                Tecnologia que simplifica. Inteligência que transforma.
              </p>

              <h1
                className="font-display font-bold tracking-tight text-slate-50 leading-[1.08]"
                style={{
                  fontSize: 'clamp(2.15rem, 3.8vw, 3.4rem)',
                  textWrap: 'balance',
                }}
              >
                Um ecossistema. Infinitas soluções.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-300">
                Automação, inteligência e tecnologia para transformar processos e simplificar a
                gestão.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => onNavigateTab('solutions')}
                className="inline-flex items-center gap-2.5 rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Explorar soluções</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('automations')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-[#17243A] px-4 py-3 text-sm font-medium text-slate-200 transition-colors duration-150 hover:border-blue-500/40 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Automações</span>
                <ArrowUpRight className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('systems')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-300 transition-colors duration-150 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Sistemas</span>
                <ArrowUpRight className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Right column: Architectural visual asset with resilient fallback */}
          <div className="lg:col-span-5">
            <div className="relative h-56 sm:h-64 lg:h-full min-h-[240px] overflow-hidden rounded-2xl border border-white/10 bg-[#17243A]">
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
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1220]/85 via-[#0B1220]/20 to-transparent"
                    aria-hidden="true"
                  />
                </>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#17243A] via-[#0F1B2E] to-[#0B1220] p-8 text-center">
                  <Cpu className="mb-3 h-10 w-10 text-[#2563EB]" strokeWidth={1.5} />
                  <p className="font-display text-sm font-semibold text-slate-200">
                    Central Tecnológica NORYXEN
                  </p>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 p-5">
                <p className="text-xs font-medium text-slate-300">
                  Arquitetura unificada para sistemas web e aplicativos Windows corporativos
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive 4-column indicators strip below Hero split */}
        <div className="mt-8 grid grid-cols-2 divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#17243A]/75 sm:grid-cols-4 sm:divide-x sm:divide-y-0 overflow-hidden">
          {indicatorItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigateTab(item.tab, item.statusFilter)}
              className="px-6 py-4 text-left transition-colors duration-150 hover:bg-white/[0.03] focus-visible:outline-none focus-visible:bg-white/[0.05] cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-400 group-hover:text-slate-200 transition-colors">
                  {item.label}
                </p>
                <ArrowUpRight
                  className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#2563EB] transition-colors shrink-0"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-50 tabular-nums">
                {loading ? '—' : item.value}
              </p>
              <p className="mt-1 text-xs text-slate-400">{item.detail}</p>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
