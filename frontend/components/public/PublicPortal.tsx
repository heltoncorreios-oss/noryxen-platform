import { useEffect, useMemo, useState } from 'react';
import { Globe, Monitor, Search } from 'lucide-react';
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
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<'all' | 'online' | 'windows'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'deploying'>(initialStatusFilter);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  const handleTabSwitch = (
    nextTab: PortalTab,
    nextStatusFilter: 'all' | 'deploying' = 'all'
  ) => {
    setSelectedCategory('all');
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

  const filteredSolutions = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return solutions.filter((sol) => {
      if (activeTab === 'automations' && sol.category_slug !== 'automacoes') {
        return false;
      }
      if (activeTab === 'systems' && sol.category_slug !== 'sistemas') {
        return false;
      }
      if (
        activeTab === 'solutions' &&
        selectedCategory !== 'all' &&
        sol.category_slug !== selectedCategory
      ) {
        return false;
      }
      if (selectedType !== 'all' && sol.publication_type !== selectedType) {
        return false;
      }
      if (activeTab === 'solutions' && statusFilter === 'deploying' && sol.status !== 'deploying') {
        return false;
      }
      if (term) {
        const text = `${sol.name} ${sol.description} ${sol.category_name} ${sol.version}`.toLowerCase();
        if (!text.includes(term)) return false;
      }
      return true;
    });
  }, [solutions, activeTab, selectedCategory, selectedType, statusFilter, searchTerm]);

  const catalogHeading = useMemo(() => {
    if (activeTab === 'automations') {
      return {
        title: automationsCategory?.name || 'Automações',
        subtitle:
          automationsCategory?.description ||
          'Robôs operacionais e automações dedicadas disponíveis no ecossistema NORYXEN.',
      };
    }
    if (activeTab === 'systems') {
      return {
        title: systemsCategory?.name || 'Sistemas',
        subtitle:
          systemsCategory?.description ||
          'Plataformas corporativas e sistemas online para controle operacional e gestão.',
      };
    }
    return {
      title: 'Ecossistema de Soluções',
      subtitle:
        'Todas as soluções compatíveis publicadas para acesso online ou instalação Windows.',
    };
  }, [activeTab, automationsCategory, systemsCategory]);

  const isCatalogTab =
    activeTab === 'solutions' || activeTab === 'automations' || activeTab === 'systems';

  return (
    <div className="min-h-screen bg-[#0B1220] text-slate-100 flex flex-col">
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
                  <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
                    {catalogHeading.title}
                  </h1>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    ({filteredSolutions.length}{' '}
                    {filteredSolutions.length === 1 ? 'item' : 'itens'})
                  </span>
                </div>
                <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
                  {catalogHeading.subtitle}
                </p>
              </div>

              {/* Live Search */}
              <div className="relative w-full lg:w-72">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar solução ou versão..."
                  aria-label="Buscar solução"
                  className="w-full rounded-xl border border-white/10 bg-[#17243A] py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#2563EB] focus:outline-none"
                />
              </div>
            </div>

            {/* Interactive Filter Controls */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
              {activeTab === 'solutions' ? (
                <div className="flex max-w-full flex-wrap items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#111C2E] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setStatusFilter('all');
                    }}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategory === 'all' && statusFilter === 'all'
                        ? 'bg-[#2563EB] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Todas ({solutions.length})
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.slug);
                        setStatusFilter('all');
                      }}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedCategory === cat.slug
                          ? 'bg-[#2563EB] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {cat.name}
                      {typeof cat.published_count === 'number' ? ` (${cat.published_count})` : ''}
                    </button>
                  ))}
                  {indicators.deploying > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('all');
                        setStatusFilter((prev) => (prev === 'deploying' ? 'all' : 'deploying'));
                      }}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                        statusFilter === 'deploying'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Em implantação ({indicators.deploying})
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-xs text-slate-400">
                  Exibindo exclusivamente itens da janela{' '}
                  <span className="font-semibold text-slate-200">{catalogHeading.title}</span>
                </div>
              )}

              <div className="flex max-w-full flex-wrap items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#111C2E] p-1">
                <button
                  type="button"
                  onClick={() => setSelectedType('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedType === 'all'
                      ? 'bg-[#17243A] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Todos os formatos
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedType('windows')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedType === 'windows'
                      ? 'bg-[#17243A] text-white'
                      : 'text-slate-400 hover:text-white'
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
                      ? 'bg-[#17243A] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Online</span>
                </button>
              </div>
            </div>

            {/* Grid States: Error / Loading / Empty / Populated */}
            {error ? (
              <div className="mt-8 rounded-2xl border border-red-500/30 bg-[#17243A] p-8 text-center">
                <p className="text-sm font-medium text-red-300">{error}</p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-4 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
                >
                  Tentar novamente
                </button>
              </div>
            ) : loading ? (
              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="h-64 animate-pulse rounded-2xl border border-white/[0.06] bg-[#17243A]/60 p-6"
                  />
                ))}
              </div>
            ) : filteredSolutions.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-white/[0.08] bg-[#17243A]/60 p-12 text-center">
                <p className="font-display text-base font-semibold text-slate-200">
                  Nenhuma solução encontrada para os filtros selecionados
                </p>
                <p className="mt-2 text-sm text-slate-400">
                  Ajuste a busca ou restaure os filtros de categoria e formato.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSelectedType('all');
                    setStatusFilter('all');
                    setSearchTerm('');
                  }}
                  className="mt-5 rounded-xl border border-white/12 bg-[#0B1220] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-blue-500/40 cursor-pointer"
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

      {/* Quiet Footer */}
      <footer className="border-t border-white/[0.08] bg-[#0B1220]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <NoryxenLogo />
            <p className="text-xs text-slate-400">
              Tecnologia que simplifica. Inteligência que transforma.
            </p>
            <p className="text-xs font-medium text-slate-300">
              Desenvolvido por Helton Júlio Santos Manoel · Gerente CDD São Manuel
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-400">
            <button
              type="button"
              onClick={() => handleTabSwitch('solutions')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Soluções
            </button>
            <button
              type="button"
              onClick={() => handleTabSwitch('automations')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Automações
            </button>
            <button
              type="button"
              onClick={() => handleTabSwitch('systems')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Sistemas
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hover:text-white transition-colors cursor-pointer"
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
