import { useState } from 'react';
import { ArrowDownRight, ArrowRight, Cpu } from 'lucide-react';
import type { EcosystemIndicators } from '../../types/index';

interface HeroSectionProps {
  indicators: EcosystemIndicators;
  loading: boolean;
}

const HERO_IMAGE_PATH = '/src/assets/images/noryxen_hero_system_1796397709010.jpg';

export function HeroSection({ indicators, loading }: HeroSectionProps) {
  const [imageError, setImageError] = useState(false);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const indicatorItems = [
    {
      label: 'Total de soluções',
      value: indicators.total,
      detail: 'Disponíveis no ecossistema',
    },
    {
      label: 'Automações',
      value: indicators.automations,
      detail: 'Fluxos e robôs operacionais',
    },
    {
      label: 'Sistemas',
      value: indicators.systems,
      detail: 'Plataformas web corporativas',
    },
    {
      label: 'Soluções em implantação',
      value: indicators.deploying,
      detail: 'Em fase de publicação assistida',
    },
  ];

  return (
    <section id="topo" className="border-b border-white/[0.08] bg-[#0B1220]">
      <div className="mx-auto max-w-6xl px-6 pt-14 pb-12 lg:pt-20 lg:pb-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
          {/* Left column: Value proposition & single primary CTA */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
            <div className="space-y-6">
              <p className="text-sm font-medium tracking-wide text-slate-400">
                noryxen.store <span aria-hidden="true" className="mx-2 text-slate-600">·</span>{' '}
                Tecnologia que simplifica. Inteligência que transforma.
              </p>

              <h1
                className="font-display font-bold tracking-tight text-slate-50 leading-[1.08]"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.65rem)',
                  textWrap: 'balance',
                }}
              >
                Um ecossistema. Infinitas soluções.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Automação, inteligência e tecnologia para transformar processos e simplificar a
                gestão.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2">
              <button
                type="button"
                onClick={() => scrollToSection('solucoes')}
                className="inline-flex items-center gap-2.5 rounded-xl bg-[#2563EB] px-6 py-3.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Explorar soluções</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('instaladores')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-300 transition-colors duration-150 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Repositório de instaladores</span>
                <ArrowDownRight className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Right column: Architectural visual asset with resilient fallback */}
          <div className="lg:col-span-5">
            <div className="relative h-64 sm:h-80 lg:h-full min-h-[280px] overflow-hidden rounded-2xl border border-white/10 bg-[#17243A]">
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

        {/* Full-width 4-column dynamic indicators strip below Hero split */}
        <div className="mt-12 grid grid-cols-2 divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#17243A]/75 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {indicatorItems.map((item) => (
            <div key={item.label} className="px-6 py-5">
              <p className="text-xs font-medium text-slate-400">{item.label}</p>
              <p className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-50 tabular-nums">
                {loading ? '—' : item.value}
              </p>
              <p className="mt-1 text-xs text-slate-400">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
