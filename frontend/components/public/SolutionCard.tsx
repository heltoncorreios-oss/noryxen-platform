import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Info,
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
  const latestInstaller = solution.latest_installer;
  const hasAccessUrl = isValidAccessUrl(solution.access_url);
  const hasInstallerUrl = isValidPublicUrl(latestInstaller?.public_url);

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#17243A] p-6 transition-colors duration-150 hover:border-blue-500/40">
      <div>
        {/* Top unboxed metadata row — zero pill discipline */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="font-medium text-slate-300">{solution.category_name}</span>
            <span aria-hidden="true">·</span>
            <span>{isWindows ? 'Aplicativo Windows' : 'Aplicação online'}</span>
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
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#0B1220] text-[#2563EB]">
            <IconRenderer name={solution.icon} className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-lg font-semibold leading-snug text-slate-50">
              <a
                href={`/solucoes/${encodeURIComponent(solution.slug)}`}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenDetails(solution);
                }}
                className="transition-colors duration-150 hover:text-blue-400 focus-visible:outline-none focus-visible:underline"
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
          <div className="mt-4 border-t border-white/[0.06] pt-3 text-xs text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-mono text-slate-300 truncate max-w-[220px]">
              {latestInstaller.file_name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{latestInstaller.file_size}</span>
          </div>
        )}

        {!hasAccessUrl && (
          <p className="mt-4 flex items-center gap-1.5 text-xs font-medium text-amber-400/90">
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Endereço de acesso pendente de configuração</span>
          </p>
        )}
      </div>

      {/* Action footer */}
      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-4">
        {hasAccessUrl && (
          <a
            href={solution.access_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap shrink-0"
          >
            <span>Acessar sistema</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </a>
        )}

        {isWindows && (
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
                hasAccessUrl
                  ? 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-500/40 bg-[#0B1220] px-3.5 py-2.5 text-xs font-semibold text-blue-200 transition-colors duration-150 hover:border-blue-400 hover:text-white whitespace-nowrap shrink-0'
                  : 'inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap shrink-0'
              }
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Baixar instalador</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => onOpenDetails(solution)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#0B1220] px-4 py-2.5 text-xs font-semibold text-slate-200 transition-colors duration-150 hover:border-blue-500/50 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
              <span>Ver pacote EXE</span>
            </button>
          )
        )}

        <a
          href={`/solucoes/${encodeURIComponent(solution.slug)}`}
          onClick={(e) => {
            e.preventDefault();
            onOpenDetails(solution);
          }}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-transparent px-3.5 py-2.5 text-xs font-medium text-slate-300 transition-colors duration-150 hover:border-white/25 hover:text-white whitespace-nowrap shrink-0 ${
            !hasAccessUrl && !isWindows ? 'flex-1' : ''
          }`}
        >
          <Info className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Detalhes</span>
        </a>
      </div>
    </article>
  );
}
