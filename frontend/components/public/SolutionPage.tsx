import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  HardDrive,
  History,
  ShieldCheck,
  Smartphone,
  Wrench,
} from 'lucide-react';
import type { PortalTab, Solution, SolutionStatus } from '../../types/index';
import { fetchPublicSolutionBySlug } from '../../services/api';
import { formatDateBr, isValidAccessUrl, isValidPublicUrl } from '../../utils/urls';
import { IconRenderer } from '../common/IconRenderer';
import { NoryxenLogo } from '../common/NoryxenLogo';
import { Header } from './Header';

interface SolutionPageProps {
  slug: string;
  initialSolution: Solution | null;
  allSolutions: Solution[];
  onBack: (tab?: PortalTab) => void;
  onSelectSolution: (solution: Solution) => void;
  onOpenAdmin: () => void;
  isAuthenticated: boolean;
}

const STATUS_META: Record<
  SolutionStatus,
  { label: string; colorClass: string; Icon: typeof CheckCircle2 }
> = {
  active: { label: 'Ativo', colorClass: 'text-emerald-400', Icon: CheckCircle2 },
  deploying: { label: 'Em implantação', colorClass: 'text-amber-400', Icon: Clock },
  maintenance: { label: 'Manutenção', colorClass: 'text-sky-400', Icon: Wrench },
  draft: { label: 'Rascunho', colorClass: 'text-slate-400', Icon: FileText },
};

export function SolutionPage({
  slug,
  initialSolution,
  allSolutions,
  onBack,
  onSelectSolution,
  onOpenAdmin,
  isAuthenticated,
}: SolutionPageProps) {
  const [solution, setSolution] = useState<Solution | null>(initialSolution);
  const [loading, setLoading] = useState<boolean>(!initialSolution);
  const [notFound, setNotFound] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setSolution(initialSolution);
    setLoading(!initialSolution);
    setNotFound(false);

    fetchPublicSolutionBySlug(slug)
      .then((res) => {
        if (active) {
          setSolution(res.solution);
          setNotFound(false);
        }
      })
      .catch(() => {
        if (active && !initialSolution) {
          setNotFound(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, initialSolution]);

  const statusInfo = solution
    ? STATUS_META[solution.status] ?? STATUS_META.active
    : STATUS_META.active;
  const StatusIcon = statusInfo.Icon;
  const isWindows = solution?.publication_type === 'windows';
  const isAndroid = solution?.publication_type === 'android';
  const latestInstaller = solution?.latest_installer ?? null;
  const latestApk = solution?.latest_apk ?? null;
  const hasExePackage = Boolean(
    isWindows || latestInstaller || (solution?.installers && solution.installers.length > 0)
  );
  const hasAccessUrl = isValidAccessUrl(solution?.access_url);
  const showAccessSystem = hasAccessUrl && !hasExePackage;
  const hasInstallerUrl = isValidPublicUrl(latestInstaller?.public_url);
  const hasApkUrl = isValidPublicUrl(latestApk?.public_url);
  const typeLabel = isWindows
    ? 'Aplicativo Windows'
    : isAndroid
    ? 'Aplicativo Android (APK)'
    : 'Aplicação online';

  const currentIdx = allSolutions.findIndex((s) => s.slug === slug);
  const prevSolution = currentIdx > 0 ? allSolutions[currentIdx - 1] : null;
  const nextSolution =
    currentIdx >= 0 && currentIdx < allSolutions.length - 1
      ? allSolutions[currentIdx + 1]
      : null;

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Header
        onOpenAdmin={onOpenAdmin}
        isAuthenticated={isAuthenticated}
        activeTab={null}
        onSelectTab={(tab) => onBack(tab)}
      />

      <main className="flex-1 mx-auto w-full max-w-5xl px-6 py-10 sm:py-12">
        <button
          type="button"
          onClick={() => onBack()}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#3B82F6]" aria-hidden="true" />
          <span>Voltar</span>
        </button>

        {loading ? (
          <div className="mt-8 space-y-6">
            <div className="h-44 animate-pulse rounded-2xl border border-[#263449] bg-[#131F32]" />
            <div className="h-64 animate-pulse rounded-2xl border border-[#263449] bg-[#131F32]" />
          </div>
        ) : notFound || !solution ? (
          <div className="mt-10 rounded-2xl border border-[#263449] bg-[#131F32] p-10 text-center">
            <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">
              Solução não encontrada
            </h1>
            <p className="mt-2 text-sm text-[#94A3B8]">
              A solução solicitada não está disponível ou foi despublicada no painel administrativo.
            </p>
            <button
              type="button"
              onClick={() => onBack()}
              className="mt-6 rounded-xl bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-[#F8FAFC] hover:bg-[#3B82F6] cursor-pointer"
            >
              Retornar ao catálogo
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-8">
            {/* Main Solution Header Card */}
            <section className="rounded-2xl border border-[#263449] bg-[#131F32] p-6 sm:p-8 shadow-[0_14px_34px_-20px_rgba(0,0,0,0.75)]">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#263449] pb-5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                  <span className="font-medium text-slate-300">{solution.category_name}</span>
                  <span aria-hidden="true">·</span>
                  <span>{typeLabel}</span>
                  {!isAndroid && latestApk && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-400 font-medium">APK disponível</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-300">v{solution.version}</span>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-medium ${statusInfo.colorClass}`}
                >
                  <StatusIcon className="w-4 h-4" aria-hidden="true" />
                  <span>{statusInfo.label}</span>
                </span>
              </div>

              <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#263449] bg-[#101A2B] text-[#3B82F6]">
                    <IconRenderer name={solution.icon} className="h-7 w-7" />
                  </div>
                  <div>
                    <h1 className="font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
                      {solution.name}
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                      {solution.description}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 flex flex-wrap items-center gap-3">
                  {showAccessSystem ? (
                    <a
                      href={solution.access_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-[#3B82F6]/40 bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-5 py-3 text-sm font-semibold text-[#F8FAFC] hover:brightness-110 whitespace-nowrap"
                    >
                      <span>Acessar sistema</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  ) : (
                    !isAndroid &&
                    !hasExePackage && (
                      <span className="inline-block rounded-xl border border-[#263449] bg-[#101A2B] px-4 py-2.5 text-xs font-medium text-amber-400">
                        Endereço de acesso pendente de configuração
                      </span>
                    )
                  )}

                  {hasExePackage && (
                    hasInstallerUrl && latestInstaller ? (
                      <a
                        href={latestInstaller.public_url}
                        download={latestInstaller.file_name}
                        target={
                          latestInstaller.public_url.startsWith('http') ? '_blank' : undefined
                        }
                        rel={
                          latestInstaller.public_url.startsWith('http')
                            ? 'noopener noreferrer'
                            : undefined
                        }
                        className="inline-flex items-center gap-2 rounded-xl border border-[#3B82F6]/40 bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-5 py-3 text-sm font-semibold text-[#F8FAFC] hover:brightness-110 whitespace-nowrap"
                      >
                        <Download className="w-4 h-4" />
                        <span>Baixar instalador</span>
                      </a>
                    ) : (
                      <span className="inline-block rounded-xl border border-[#263449] bg-[#101A2B] px-4 py-2.5 text-xs font-medium text-amber-400">
                        URL do instalador pendente na hospedagem
                      </span>
                    )
                  )}

                  {hasApkUrl && latestApk ? (
                    <a
                      href={latestApk.public_url}
                      download={latestApk.file_name}
                      target={latestApk.public_url.startsWith('http') ? '_blank' : undefined}
                      rel={
                        latestApk.public_url.startsWith('http') ? 'noopener noreferrer' : undefined
                      }
                      className={
                        showAccessSystem || hasExePackage
                          ? 'inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-[#101A2B] px-4 py-3 text-sm font-semibold text-emerald-300 hover:border-emerald-400 hover:bg-[#192943] whitespace-nowrap'
                          : 'inline-flex items-center gap-2 rounded-xl border border-[#3B82F6]/40 bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-5 py-3 text-sm font-semibold text-[#F8FAFC] hover:brightness-110 whitespace-nowrap'
                      }
                    >
                      <Smartphone className="w-4 h-4" />
                      <span>Baixar APK</span>
                    </a>
                  ) : (
                    isAndroid && (
                      <span className="inline-block rounded-xl border border-[#263449] bg-[#101A2B] px-4 py-2.5 text-xs font-medium text-amber-400">
                        Pacote APK pendente de envio na hospedagem
                      </span>
                    )
                  )}
                </div>
              </div>

              {solution.long_description && (
                <div className="mt-6 border-t border-[#263449] pt-6">
                  <h2 className="text-xs font-semibold tracking-wide text-[#94A3B8]">
                    Visão Técnica e Operacional
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-200">
                    {solution.long_description}
                  </p>
                </div>
              )}
            </section>

            {/* Access URL Section */}
            {!hasExePackage && (!isAndroid || hasAccessUrl) && (
              <section className="rounded-2xl border border-[#263449] bg-[#131F32] p-6 sm:p-8">
                <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                  Acesso à Aplicação
                </h2>
                <p className="mt-2 font-mono text-xs text-slate-300 break-all">
                  {hasAccessUrl
                    ? solution.access_url
                    : 'Endereço de acesso ainda não configurado no painel administrativo.'}
                </p>
              </section>
            )}

            {/* Distribution / Installer Section */}
            {hasExePackage && (
              <section className="rounded-2xl border border-[#263449] bg-[#131F32] p-6 sm:p-8 space-y-5">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                    Pacote de Instalação Windows (.exe)
                  </h2>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    Metadados e histórico de distribuições armazenadas na hospedagem NORYXEN.
                  </p>
                </div>

                {latestInstaller ? (
                  <div className="rounded-xl border border-[#263449] bg-[#101A2B] p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-mono text-sm font-semibold text-[#F8FAFC] break-all">
                          {latestInstaller.file_name}
                        </p>
                        {latestInstaller.changelog && (
                          <p className="mt-1 text-xs text-slate-300">{latestInstaller.changelog}</p>
                        )}
                      </div>
                      {hasInstallerUrl && (
                        <a
                          href={latestInstaller.public_url}
                          download={latestInstaller.file_name}
                          target={
                            latestInstaller.public_url.startsWith('http') ? '_blank' : undefined
                          }
                          rel={
                            latestInstaller.public_url.startsWith('http')
                              ? 'noopener noreferrer'
                              : undefined
                          }
                          className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#3B82F6] whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download v{latestInstaller.version}</span>
                        </a>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 border-t border-[#263449] pt-4 text-xs sm:grid-cols-3">
                      <div className="text-slate-300">
                        <span className="text-[#94A3B8]">Versão: </span>
                        <span className="font-mono tabular-nums">v{latestInstaller.version}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-300">
                        <HardDrive className="w-3.5 h-3.5 text-[#94A3B8]" />
                        <span className="tabular-nums">{latestInstaller.file_size}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-300">
                        <Calendar className="w-3.5 h-3.5 text-[#94A3B8]" />
                        <span className="tabular-nums">
                          {formatDateBr(latestInstaller.release_date)}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#94A3B8]">
                    Nenhum instalador cadastrado para este aplicativo.
                  </p>
                )}

                {solution.installers.length > 1 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-[#94A3B8]">Versões Anteriores</h3>
                    <div className="divide-y divide-[#263449] rounded-xl border border-[#263449] bg-[#101A2B]">
                      {solution.installers.slice(1).map((inst) => (
                        <div
                          key={inst.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                        >
                          <div>
                            <span className="font-mono text-slate-200">{inst.file_name}</span>
                            <span className="mx-2 text-slate-600">·</span>
                            <span className="font-mono tabular-nums text-[#94A3B8]">
                              v{inst.version}
                            </span>
                            <span className="mx-2 text-slate-600">·</span>
                            <span className="tabular-nums text-[#94A3B8]">{inst.file_size}</span>
                          </div>
                          {isValidPublicUrl(inst.public_url) ? (
                            <a
                              href={inst.public_url}
                              download={inst.file_name}
                              className="inline-flex items-center gap-1 text-[#3B82F6] hover:text-blue-300 font-medium"
                            >
                              <span>Download</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                          ) : (
                            <span className="text-slate-500">URL pendente</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Android APK Distribution Section */}
            {(isAndroid || (solution.apks && solution.apks.length > 0)) && (
              <section className="rounded-2xl border border-[#263449] bg-[#131F32] p-6 sm:p-8 space-y-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#263449] bg-[#101A2B] text-emerald-400">
                    <Smartphone className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                      Pacote Android (.apk)
                    </h2>
                    <p className="mt-1 text-xs text-[#94A3B8]">
                      Arquivo de instalação Android armazenado no servidor com verificação de integridade.
                    </p>
                  </div>
                </div>

                {latestApk ? (
                  <div className="rounded-xl border border-[#263449] bg-[#101A2B] p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-mono text-sm font-semibold text-[#F8FAFC] break-all">
                          {latestApk.file_name}
                        </p>
                        {latestApk.changelog && (
                          <p className="mt-1 text-xs text-slate-300">{latestApk.changelog}</p>
                        )}
                      </div>
                      {hasApkUrl && (
                        <a
                          href={latestApk.public_url}
                          download={latestApk.file_name}
                          target={latestApk.public_url.startsWith('http') ? '_blank' : undefined}
                          rel={
                            latestApk.public_url.startsWith('http')
                              ? 'noopener noreferrer'
                              : undefined
                          }
                          className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#3B82F6] whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download APK v{latestApk.version}</span>
                        </a>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 border-t border-[#263449] pt-4 text-xs sm:grid-cols-3">
                      <div className="text-slate-300">
                        <span className="text-[#94A3B8]">Versão: </span>
                        <span className="font-mono tabular-nums">v{latestApk.version}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-300">
                        <HardDrive className="w-3.5 h-3.5 text-[#94A3B8]" />
                        <span className="tabular-nums">{latestApk.file_size}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-300">
                        <Calendar className="w-3.5 h-3.5 text-[#94A3B8]" />
                        <span className="tabular-nums">{formatDateBr(latestApk.release_date)}</span>
                      </div>
                    </div>

                    {latestApk.checksum_sha256 && (
                      <div className="flex items-start gap-2 border-t border-[#263449] pt-3 text-[11px] text-[#94A3B8]">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span className="font-mono break-all">
                          SHA-256: {latestApk.checksum_sha256}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[#94A3B8]">
                    Nenhum arquivo APK enviado para este aplicativo até o momento.
                  </p>
                )}

                {solution.apks && solution.apks.length > 1 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-[#94A3B8]">
                      Versões Anteriores (.apk)
                    </h3>
                    <div className="divide-y divide-[#263449] rounded-xl border border-[#263449] bg-[#101A2B]">
                      {solution.apks.slice(1).map((apk) => (
                        <div
                          key={apk.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                        >
                          <div>
                            <span className="font-mono text-slate-200">{apk.file_name}</span>
                            <span className="mx-2 text-slate-600">·</span>
                            <span className="font-mono tabular-nums text-[#94A3B8]">
                              v{apk.version}
                            </span>
                            <span className="mx-2 text-slate-600">·</span>
                            <span className="tabular-nums text-[#94A3B8]">{apk.file_size}</span>
                          </div>
                          {isValidPublicUrl(apk.public_url) ? (
                            <a
                              href={apk.public_url}
                              download={apk.file_name}
                              className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-medium"
                            >
                              <span>Download APK</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                          ) : (
                            <span className="text-slate-500">URL pendente</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Version History */}
            <section className="rounded-2xl border border-[#263449] bg-[#131F32] p-6 sm:p-8">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#3B82F6]" />
                <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                  Histórico de Versões
                </h2>
              </div>

              {solution.version_history.length === 0 ? (
                <p className="mt-3 text-xs text-[#94A3B8]">
                  Nenhum registro de versão cadastrado até o momento.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-[#263449] rounded-xl border border-[#263449] bg-[#101A2B]">
                  {solution.version_history.map((entry) => (
                    <div key={entry.id} className="p-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-mono text-xs font-semibold text-[#F8FAFC] tabular-nums">
                          v{entry.version}
                        </span>
                        <span className="text-xs text-[#94A3B8] tabular-nums">
                          {formatDateBr(entry.released_at)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        {entry.release_notes}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Sibling Solution Navigation */}
            {(prevSolution || nextSolution) && (
              <nav
                aria-label="Navegação entre soluções"
                className="grid grid-cols-1 gap-4 border-t border-[#263449] pt-6 sm:grid-cols-2"
              >
                {prevSolution ? (
                  <button
                    type="button"
                    onClick={() => onSelectSolution(prevSolution)}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#263449] bg-[#131F32] p-4 text-left transition-colors hover:border-[#3B82F6]/45 hover:bg-[#192943] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-[#94A3B8]">Solução anterior</p>
                      <p className="mt-1 font-display text-sm font-semibold text-[#F8FAFC] truncate">
                        {prevSolution.name}
                      </p>
                    </div>
                    <ArrowLeft className="w-4 h-4 shrink-0 text-[#3B82F6]" aria-hidden="true" />
                  </button>
                ) : (
                  <div />
                )}

                {nextSolution && (
                  <button
                    type="button"
                    onClick={() => onSelectSolution(nextSolution)}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#263449] bg-[#131F32] p-4 text-left transition-colors hover:border-[#3B82F6]/45 hover:bg-[#192943] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-[#94A3B8]">Próxima solução</p>
                      <p className="mt-1 font-display text-sm font-semibold text-[#F8FAFC] truncate">
                        {nextSolution.name}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 shrink-0 text-[#3B82F6]" aria-hidden="true" />
                  </button>
                )}
              </nav>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-[#263449] bg-[#101A2B]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-7 sm:flex-row sm:items-center sm:justify-between">
          <NoryxenLogo />
          <div className="space-y-1 text-left sm:text-right">
            <p className="text-xs font-medium text-[#F8FAFC]/90">CDD São Manuel</p>
            <p className="text-xs text-[#94A3B8]">
              Tecnologia que simplifica. Inteligência que transforma.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
