import { useEffect, useMemo, useState } from 'react';
import { Globe, Monitor, Search, Smartphone } from 'lucide-react';
import type {
  Category,
  EcosystemIndicators,
  PortalTab,
  Solution,
} from '../../types/index';
import { NoryxenLogo } from '../common/NoryxenLogo';
import { Header } from './Header';
import { HeroSection } from './HeroSection';
import { SolutionCard } from './SolutionCard';

interface PublicPortalProps {
  solutions: Solution[];
  categories: Category[];
  indicators: EcosystemIndicators;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onOpenAdmin: () => void;
  onOpenSolution: (solution: Solution) => void;
  isAuthenticated: boolean;
  activeTab: PortalTab;
  onChangeTab: (tab: PortalTab) => void;
  initialStatusFilter?: 'all' | 'deploying';
  onClearInitialStatusFilter?: () => void;
}

export function PublicPortal({
  solutions,
  categories,
  indicators,
  loading,
  error,
  onRetry,
  onOpenAdmin,
  onOpenSolution,
  isAuthenticated,
  activeTab,
  onChangeTab,
  initialStatusFilter = 'all',
  onClearInitialStatusFilter,
}: PublicPortalProps) {
  const [selectedType, setSelectedType] = useState<'all' | 'online' | 'windows' | 'android'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'deploying'>(initialStatusFilter);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  const handleTabSwitch = (
    nextTab: PortalTab,
    nextStatusFilter: 'all' | 'deploying' = 'all'
  ) => {
    setSelectedType('all');
    setSearchTerm('');
    setStatusFilter(nextStatusFilter);
    if (nextStatusFilter === 'all') {
      onClearInitialStatusFilter?.();
    }
    onChangeTab(nextTab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const automationsCategory = useMemo(
    () => categories.find((c) => c.slug === 'automacoes') ?? null,
    [categories]
  );

  const systemsCategory = useMemo(
    () => categories.find((c) => c.slug === 'sistemas') ?? null,
    [categories]
  );

  const appsCategory = useMemo(
    () => categories.find((c) => c.slug === 'aplicativos') ?? null,
    [categories]
  );

  const filteredSolutions = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return solutions.filter((sol) => {
      if (activeTab === 'automations' && sol.category_slug !== 'automacoes') {
        return false;
      }
      if (activeTab === 'systems' && sol.category_slug !== 'sistemas') {
        return false;
      }
      if (activeTab === 'apps') {
        const isApp =
          sol.category_slug === 'aplicativos' ||
          sol.publication_type === 'android' ||
          Boolean(sol.latest_apk);
        if (!isApp) {
          return false;
        }
      }
      if (selectedType === 'android') {
        if (sol.publication_type !== 'android' && !sol.latest_apk) {
          return false;
        }
      } else if (selectedType !== 'all' && sol.publication_type !== selectedType) {
        return false;
      }
      if (statusFilter === 'deploying' && sol.status !== 'deploying') {
        return false;
      }
      if (term) {
        const text = `${sol.name} ${sol.description} ${sol.category_name} ${sol.version}`.toLowerCase();
        if (!text.includes(term)) return false;
      }
      return true;
    });
  }, [solutions, activeTab, selectedType, statusFilter, searchTerm]);

  const catalogHeading = useMemo(() => {
    if (activeTab === 'automations') {
      return {
        title: automationsCategory?.name || 'Automações',
        subtitle:
          automationsCategory?.description ||
          'Robôs operacionais e automações dedicadas disponíveis no ecossistema.',
      };
    }
    if (activeTab === 'apps') {
      return {
        title: appsCategory?.name || 'Aplicativos',
        subtitle:
          appsCategory?.description ||
          'Aplicativos móveis Android (.apk) e ferramentas corporativas disponíveis para download.',
      };
    }
    return {
      title: systemsCategory?.name || 'Sistemas',
      subtitle:
        systemsCategory?.description ||
        'Plataformas corporativas e sistemas online para controle operacional e gestão.',
    };
  }, [activeTab, automationsCategory, appsCategory, systemsCategory]);

  const isCatalogTab =
    activeTab === 'automations' || activeTab === 'systems' || activeTab === 'apps';

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Header
        onOpenAdmin={onOpenAdmin}
        isAuthenticated={isAuthenticated}
        activeTab={activeTab}
        onSelectTab={(tab) => handleTabSwitch(tab)}
      />

      <main className="flex-1 flex flex-col">
        {activeTab === 'home' && (
          <HeroSection
            indicators={indicators}
            loading={loading}
            onNavigateTab={(tab, nextStatus) => handleTabSwitch(tab, nextStatus)}
          />
        )}

        {isCatalogTab && (
          <section className="mx-auto w-full max-w-6xl px-6 py-8 sm:py-10">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
                    {catalogHeading.title}
                  </h1>
                  <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                    ({filteredSolutions.length}{' '}
                    {filteredSolutions.length === 1 ? 'item' : 'itens'})
                  </span>
                </div>
                <p className="mt-1.5 max-w-2xl text-sm text-[#94A3B8]">
                  {catalogHeading.subtitle}
                </p>
              </div>

              {/* Live Search */}
              <div className="relative w-full lg:w-72">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar solução ou versão..."
                  aria-label="Buscar solução"
                  className="w-full rounded-xl border border-[#263449] bg-[#131F32] py-2.5 pl-10 pr-4 text-sm text-[#F8FAFC] placeholder:text-[#94A3B8]/70 focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
            </div>

            {/* Interactive Filter Controls */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#263449] pb-4">
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#94A3B8]">
                <span>
                  Exibindo itens de{' '}
                  <span className="font-semibold text-[#F8FAFC]">{catalogHeading.title}</span>
                </span>
                {statusFilter === 'deploying' && (
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className="rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs font-medium text-amber-300 hover:bg-amber-500/30 cursor-pointer"
                  >
                    Em implantação · Limpar filtro
                  </button>
                )}
              </div>

              <div className="flex max-w-full flex-wrap items-center gap-1.5 rounded-xl border border-[#263449] bg-[#101A2B] p-1">
                <button
                  type="button"
                  onClick={() => setSelectedType('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedType === 'all'
                      ? 'bg-[#192943] text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  Todos os formatos
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedType('windows')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedType === 'windows'
                      ? 'bg-[#192943] text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Windows</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedType('online')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedType === 'online'
                      ? 'bg-[#192943] text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Online</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedType('android')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedType === 'android'
                      ? 'bg-[#192943] text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Android (APK)</span>
                </button>
              </div>
            </div>

            {/* Grid States: Error / Loading / Empty / Populated */}
            {error ? (
              <div className="mt-8 rounded-2xl border border-red-500/30 bg-[#131F32] p-8 text-center">
                <p className="text-sm font-medium text-red-300">{error}</p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-4 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#3B82F6] cursor-pointer"
                >
                  Tentar novamente
                </button>
              </div>
            ) : loading ? (
              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="h-64 animate-pulse rounded-2xl border border-[#263449] bg-[#131F32] p-6"
                  />
                ))}
              </div>
            ) : filteredSolutions.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-[#263449] bg-[#131F32] p-12 text-center">
                <p className="font-display text-base font-semibold text-[#F8FAFC]">
                  Nenhuma solução encontrada para os filtros selecionados
                </p>
                <p className="mt-2 text-sm text-[#94A3B8]">
                  Ajuste a busca ou restaure os filtros de categoria e formato.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedType('all');
                    setStatusFilter('all');
                    setSearchTerm('');
                  }}
                  className="mt-5 rounded-xl border border-[#263449] bg-[#101A2B] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:border-[#3B82F6]/50 hover:bg-[#192943] cursor-pointer"
                >
                  Limpar filtros
                </button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredSolutions.map((solution) => (
                  <SolutionCard
                    key={solution.id}
                    solution={solution}
                    onOpenDetails={onOpenSolution}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Quiet Corporate Footer */}
      <footer className="border-t border-[#263449] bg-[#101A2B]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-7 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <NoryxenLogo />
            <p className="text-xs text-[#94A3B8]">
              Tecnologia que simplifica. Inteligência que transforma.
            </p>
            <div className="text-xs font-medium text-[#F8FAFC]/90 space-y-0.5">
              <p>Desenvolvido por Helton Júlio Santos Manoel</p>
              <p className="text-[#94A3B8]">Gerente CDD São Manuel</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-[#94A3B8]">
            <button
              type="button"
              onClick={() => handleTabSwitch('home')}
              className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              Início
            </button>
            <button
              type="button"
              onClick={() => handleTabSwitch('automations')}
              className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              Automações
            </button>
            <button
              type="button"
              onClick={() => handleTabSwitch('systems')}
              className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              Sistemas
            </button>
            <button
              type="button"
              onClick={() => handleTabSwitch('apps')}
              className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              Aplicativos
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              Área Administrativa
            </button>
            <span>© {new Date().getFullYear()} NORYXEN</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
