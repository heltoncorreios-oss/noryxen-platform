import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Info,
  Smartphone,
  Wrench,
} from 'lucide-react';
import type { Solution, SolutionStatus } from '../../types/index';
import { isValidAccessUrl, isValidPublicUrl } from '../../utils/urls';
import { IconRenderer } from '../common/IconRenderer';

interface SolutionCardProps {
  solution: Solution;
  onOpenDetails: (solution: Solution) => void;
}

const STATUS_META: Record<
  SolutionStatus,
  { label: string; colorClass: string; Icon: typeof CheckCircle2 }
> = {
  active: {
    label: 'Ativo',
    colorClass: 'text-emerald-400',
    Icon: CheckCircle2,
  },
  deploying: {
    label: 'Em implantação',
    colorClass: 'text-amber-400',
    Icon: Clock,
  },
  maintenance: {
    label: 'Manutenção',
    colorClass: 'text-sky-400',
    Icon: Wrench,
  },
  draft: {
    label: 'Rascunho',
    colorClass: 'text-slate-400',
    Icon: FileText,
  },
};

export function SolutionCard({ solution, onOpenDetails }: SolutionCardProps) {
  const statusInfo = STATUS_META[solution.status] ?? STATUS_META.active;
  const StatusIcon = statusInfo.Icon;

  const isWindows = solution.publication_type === 'windows';
  const isAndroid = solution.publication_type === 'android';
  const latestInstaller = solution.latest_installer;
  const latestApk = solution.latest_apk;
  const hasExePackage = Boolean(
    isWindows || latestInstaller || (solution.installers && solution.installers.length > 0)
  );
  const hasAccessUrl = isValidAccessUrl(solution.access_url);
  const showAccessSystem = hasAccessUrl && !hasExePackage;
  const hasInstallerUrl = isValidPublicUrl(latestInstaller?.public_url);
  const hasApkUrl = isValidPublicUrl(latestApk?.public_url);

  const typeLabel = isWindows
    ? 'Aplicativo Windows'
    : isAndroid
    ? 'Aplicativo Android'
    : 'Aplicação online';

  return (
    <article
      className={`flex flex-col justify-between rounded-2xl border p-6 shadow-[0_12px_30px_-20px_rgba(0,0,0,0.75)] transition-colors duration-150 ${
        solution.featured
          ? 'border-[#3B82F6]/35 bg-[#192943] hover:border-[#3B82F6]/60'
          : 'border-[#263449] bg-[#131F32] hover:border-[#3B82F6]/45'
      }`}
    >
      <div>
        {/* Top unboxed metadata row — zero pill discipline */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
            <span className="font-medium text-slate-300">{solution.category_name}</span>
            <span aria-hidden="true">·</span>
            <span>{typeLabel}</span>
            {!isAndroid && latestApk && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400 font-medium">APK</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-slate-300">v{solution.version}</span>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${statusInfo.colorClass}`}
          >
            <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{statusInfo.label}</span>
          </span>
        </div>

        {/* Icon + Title */}
        <div className="mt-5 flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#263449] bg-[#101A2B] text-[#3B82F6]">
            <IconRenderer name={solution.icon} className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-lg font-semibold leading-snug text-[#F8FAFC]">
              <a
                href={`/solucoes/${encodeURIComponent(solution.slug)}`}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenDetails(solution);
                }}
                className="transition-colors duration-150 hover:text-[#3B82F6] focus-visible:outline-none focus-visible:underline"
              >
                {solution.name}
              </a>
            </h3>
          </div>
        </div>

        {/* Description */}
        <p className="mt-4 text-sm leading-relaxed text-slate-300">{solution.description}</p>

        {/* Installer quick summary when Windows app */}
        {isWindows && latestInstaller && (
          <div className="mt-4 border-t border-[#263449] pt-3 text-xs text-[#94A3B8] flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-mono text-slate-300 truncate max-w-[220px]">
              {latestInstaller.file_name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{latestInstaller.file_size}</span>
          </div>
        )}

        {/* Android APK summary when dedicated Android app or companion APK */}
        {latestApk && (
          <div
            className={`${
              isWindows && latestInstaller ? 'mt-2.5 pt-2.5' : 'mt-4 pt-3'
            } border-t border-[#263449] text-xs text-[#94A3B8] flex flex-wrap items-center gap-x-2.5 gap-y-1`}
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
            <span className="font-mono text-slate-300 truncate max-w-[210px]">
              {latestApk.file_name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{latestApk.file_size}</span>
          </div>
        )}

        {!isAndroid && !hasExePackage && !hasAccessUrl && (
          <p className="mt-4 flex items-center gap-1.5 text-xs font-medium text-amber-400/90">
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Endereço de acesso pendente de configuração</span>
          </p>
        )}

        {isAndroid && !hasAccessUrl && !hasApkUrl && (
          <p className="mt-4 flex items-center gap-1.5 text-xs font-medium text-amber-400/90">
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Pacote APK pendente de envio</span>
          </p>
        )}
      </div>

      {/* Action footer */}
      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#263449] pt-4">
        {showAccessSystem && (
          <a
            href={solution.access_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#3B82F6]/40 bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-4 py-2.5 text-xs font-semibold text-[#F8FAFC] transition-all duration-150 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] whitespace-nowrap shrink-0"
          >
            <span>Acessar sistema</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </a>
        )}

        {hasExePackage && (
          hasInstallerUrl && latestInstaller ? (
            <a
              href={latestInstaller.public_url}
              download={latestInstaller.file_name}
              target={latestInstaller.public_url.startsWith('http') ? '_blank' : undefined}
              rel={
                latestInstaller.public_url.startsWith('http')
                  ? 'noopener noreferrer'
                  : undefined
              }
              className={
                showAccessSystem
                  ? 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#3B82F6]/40 bg-[#101A2B] px-3.5 py-2.5 text-xs font-semibold text-[#F8FAFC] transition-colors duration-150 hover:border-[#3B82F6] hover:bg-[#192943] whitespace-nowrap shrink-0'
                  : 'inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#3B82F6]/40 bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-4 py-2.5 text-xs font-semibold text-[#F8FAFC] transition-all duration-150 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] whitespace-nowrap shrink-0'
              }
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Baixar instalador</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => onOpenDetails(solution)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#263449] bg-[#101A2B] px-4 py-2.5 text-xs font-semibold text-[#F8FAFC] transition-colors duration-150 hover:border-[#3B82F6]/50 hover:bg-[#192943] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#3B82F6]" aria-hidden="true" />
              <span>Ver pacote EXE</span>
            </button>
          )
        )}

        {hasApkUrl && latestApk ? (
          <a
            href={latestApk.public_url}
            download={latestApk.file_name}
            target={latestApk.public_url.startsWith('http') ? '_blank' : undefined}
            rel={latestApk.public_url.startsWith('http') ? 'noopener noreferrer' : undefined}
            className={
              showAccessSystem || hasExePackage
                ? 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-[#101A2B] px-3.5 py-2.5 text-xs font-semibold text-emerald-300 transition-colors duration-150 hover:border-emerald-400 hover:bg-[#192943] whitespace-nowrap shrink-0'
                : 'inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#3B82F6]/40 bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-4 py-2.5 text-xs font-semibold text-[#F8FAFC] transition-all duration-150 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] whitespace-nowrap shrink-0'
            }
          >
            <Smartphone className="w-4 h-4" aria-hidden="true" />
            <span>Baixar APK</span>
          </a>
        ) : (
          isAndroid && (
            <button
              type="button"
              onClick={() => onOpenDetails(solution)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#263449] bg-[#101A2B] px-4 py-2.5 text-xs font-semibold text-[#F8FAFC] transition-colors duration-150 hover:border-[#3B82F6]/50 hover:bg-[#192943] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Smartphone className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              <span>Ver pacote APK</span>
            </button>
          )
        )}

        <a
          href={`/solucoes/${encodeURIComponent(solution.slug)}`}
          onClick={(e) => {
            e.preventDefault();
            onOpenDetails(solution);
          }}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#263449] bg-transparent px-3.5 py-2.5 text-xs font-medium text-[#94A3B8] transition-colors duration-150 hover:border-[#3B82F6]/40 hover:text-[#F8FAFC] whitespace-nowrap shrink-0 ${
            !showAccessSystem && !hasExePackage && !isAndroid && !hasApkUrl ? 'flex-1' : ''
          }`}
        >
          <Info className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Detalhes</span>
        </a>
      </div>
    </article>
  );
}
