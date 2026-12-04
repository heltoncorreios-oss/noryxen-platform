import { useEffect, useMemo, useState } from 'react';
import { Download, Globe, Monitor, Search } from 'lucide-react';
import type { Category, EcosystemIndicators, Solution } from '../../types/index';
import { formatDateBr, isValidPublicUrl } from '../../utils/urls';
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
  initialCategory?: string;
  initialSection?: string | null;
  onClearInitialSection?: () => void;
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
  initialCategory = 'all',
  initialSection = null,
  onClearInitialSection,
}: PublicPortalProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [selectedType, setSelectedType] = useState<'all' | 'online' | 'windows'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    setSelectedCategory(initialCategory);
    setSelectedType('all');
  }, [initialCategory]);

  useEffect(() => {
    if (!initialSection) return;
    const timer = window.setTimeout(() => {
      const target = document.getElementById(initialSection);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      onClearInitialSection?.();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [initialSection, onClearInitialSection]);

  const filteredSolutions = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return solutions.filter((sol) => {
      if (selectedCategory !== 'all' && sol.category_slug !== selectedCategory) return false;
      if (selectedType !== 'all' && sol.publication_type !== selectedType) return false;
      if (term) {
        const text = `${sol.name} ${sol.description} ${sol.category_name} ${sol.version}`.toLowerCase();
        if (!text.includes(term)) return false;
      }
      return true;
    });
  }, [solutions, selectedCategory, selectedType, searchTerm]);

  const windowsSolutions = useMemo(
    () => solutions.filter((s) => s.publication_type === 'windows'),
    [solutions]
  );

  return (
    <div className="min-h-screen bg-[#0B1220] text-slate-100 flex flex-col">
      <Header
        onOpenAdmin={onOpenAdmin}
        isAuthenticated={isAuthenticated}
        onNavigateHome={() => {
          setSelectedCategory('all');
          setSelectedType('all');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectCategory={(slug) => {
          setSelectedCategory(slug);
          setSelectedType('all');
        }}
      />

      <main className="flex-1">
        <HeroSection indicators={indicators} loading={loading} />

        {/* Solutions Catalog */}
        <section id="solucoes" className="mx-auto max-w-6xl px-6 py-16">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
                Ecossistema de Soluções
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-400">
                Selecione uma automação desktop ou sistema corporativo para acessar o ambiente em
                produção, consultar versões ou baixar o instalador oficial.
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
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
            <div className="flex max-w-full flex-wrap items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#111C2E] p-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === 'all'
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
                  onClick={() => setSelectedCategory(cat.slug)}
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
            </div>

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
            <div className="mt-10 rounded-2xl border border-red-500/30 bg-[#17243A] p-8 text-center">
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
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5].map((skeleton) => (
                <div
                  key={skeleton}
                  className="h-64 animate-pulse rounded-2xl border border-white/[0.06] bg-[#17243A]/60 p-6"
                />
              ))}
            </div>
          ) : filteredSolutions.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-white/[0.08] bg-[#17243A]/60 p-12 text-center">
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
                  setSearchTerm('');
                }}
                className="mt-5 rounded-xl border border-white/12 bg-[#0B1220] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-blue-500/40 cursor-pointer"
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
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

        {/* Windows Installers Registry */}
        <section
          id="instaladores"
          className="border-t border-white/[0.08] bg-[#0F1829]"
        >
          <div className="mx-auto max-w-6xl px-6 py-16">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-slate-50">
                  Central de Instaladores Windows
                </h2>
                <p className="mt-1.5 text-sm text-slate-400">
                  Pacotes executáveis armazenados na hospedagem oficial NORYXEN com controle de
                  versão e histórico de atualizações.
                </p>
              </div>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {windowsSolutions.length} aplicativos desktop
              </span>
            </div>

            <div className="mt-8 overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#17243A]">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs font-medium text-slate-400">
                    <th className="px-5 py-3.5">Solução</th>
                    <th className="px-5 py-3.5">Arquivo</th>
                    <th className="px-5 py-3.5">Versão</th>
                    <th className="px-5 py-3.5 text-right">Tamanho</th>
                    <th className="px-5 py-3.5 text-right">Atualização</th>
                    <th className="px-5 py-3.5 text-right">Distribuição</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {windowsSolutions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-sm text-slate-400">
                        Nenhum aplicativo Windows publicado no momento.
                      </td>
                    </tr>
                  ) : (
                    windowsSolutions.map((sol) => {
                      const inst = sol.latest_installer;
                      const ready = isValidPublicUrl(inst?.public_url);
                      return (
                        <tr
                          key={sol.id}
                          className="transition-colors duration-150 hover:bg-white/[0.02]"
                        >
                          <td className="px-5 py-4 font-semibold text-slate-100">
                            <a
                              href={`/solucoes/${encodeURIComponent(sol.slug)}`}
                              onClick={(e) => {
                                e.preventDefault();
                                onOpenSolution(sol);
                              }}
                              className="text-left hover:text-blue-400 transition-colors"
                            >
                              {sol.name}
                            </a>
                          </td>
                          <td className="px-5 py-4 font-mono text-xs text-slate-300">
                            {inst?.file_name || 'Aguardando cadastro'}
                          </td>
                          <td className="px-5 py-4 font-mono text-xs text-slate-300 tabular-nums">
                            v{inst?.version || sol.version}
                          </td>
                          <td className="px-5 py-4 text-right text-xs text-slate-300 tabular-nums">
                            {inst?.file_size || '—'}
                          </td>
                          <td className="px-5 py-4 text-right text-xs text-slate-400 tabular-nums">
                            {inst ? formatDateBr(inst.release_date) : '—'}
                          </td>
                          <td className="px-5 py-4 text-right">
                            {ready && inst ? (
                              <a
                                href={inst.public_url}
                                download={inst.file_name}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
                              >
                                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Download EXE</span>
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onOpenSolution(sol)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-white/25 hover:text-white whitespace-nowrap cursor-pointer"
                              >
                                <span>Ver histórico</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-white/[0.08] bg-[#0B1220]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <NoryxenLogo />
            <p className="text-xs text-slate-400">
              Tecnologia que simplifica. Inteligência que transforma.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
            <span>noryxen.store</span>
            <a href="#solucoes" className="hover:text-white transition-colors">
              Soluções
            </a>
            <a href="#instaladores" className="hover:text-white transition-colors">
              Instaladores
            </a>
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
