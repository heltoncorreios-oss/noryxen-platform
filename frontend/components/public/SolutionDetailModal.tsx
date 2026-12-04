import {
  ArrowUpRight,
  Calendar,
  Download,
  ExternalLink,
  HardDrive,
  History,
  X,
} from 'lucide-react';
import type { Solution } from '../../types/index';
import { IconRenderer } from '../common/IconRenderer';

interface SolutionDetailModalProps {
  solution: Solution | null;
  onClose: () => void;
}

function isUsableUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/downloads/')
  );
}

function formatDateBr(raw: string): string {
  if (!raw) return '—';
  const datePart = raw.slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length !== 3) return raw;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function SolutionDetailModal({ solution, onClose }: SolutionDetailModalProps) {
  if (!solution) return null;

  const isWindows = solution.publication_type === 'windows';
  const latestInstaller = solution.latest_installer;
  const hasAccessUrl = isUsableUrl(solution.access_url);
  const hasInstallerUrl = isUsableUrl(latestInstaller?.public_url);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="solution-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/12 bg-[#111C2E] p-6 sm:p-8 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#0B1220] text-[#2563EB]">
              <IconRenderer name={solution.icon} className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400">
                {solution.category_name} ·{' '}
                {isWindows ? 'Aplicativo Windows' : 'Aplicação online'} ·{' '}
                <span className="font-mono tabular-nums text-slate-300">v{solution.version}</span>
              </p>
              <h2
                id="solution-modal-title"
                className="mt-1 font-display text-xl font-bold text-slate-50"
              >
                {solution.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          <div>
            <h3 className="text-xs font-semibold tracking-wide text-slate-400">Descrição</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              {solution.long_description || solution.description}
            </p>
          </div>

          {/* Publication / Access section */}
          {!isWindows && (
            <div className="rounded-xl border border-white/[0.08] bg-[#17243A] p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">Acesso à Aplicação Online</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    {hasAccessUrl
                      ? solution.access_url
                      : 'Endereço de acesso aguardando configuração no painel administrativo.'}
                  </p>
                </div>

                {hasAccessUrl && (
                  <a
                    href={solution.access_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap shrink-0"
                  >
                    <span>Abrir sistema</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Windows Installer Metadata */}
          {isWindows && (
            <div className="rounded-xl border border-white/[0.08] bg-[#17243A] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">Instalador Windows (.exe)</h3>
                  {latestInstaller ? (
                    <p className="mt-1 font-mono text-xs text-slate-300">
                      {latestInstaller.file_name}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-slate-400">
                      Nenhum instalador vinculado a esta solução ainda.
                    </p>
                  )}
                </div>

                {latestInstaller && hasInstallerUrl ? (
                  <a
                    href={latestInstaller.public_url}
                    download={latestInstaller.file_name}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Baixar v{latestInstaller.version}</span>
                  </a>
                ) : (
                  <span className="text-xs font-medium text-amber-400">
                    URL de download pendente na hospedagem
                  </span>
                )}
              </div>

              {latestInstaller && (
                <div className="grid grid-cols-1 gap-3 border-t border-white/[0.08] pt-4 text-xs sm:grid-cols-3">
                  <div className="flex items-center gap-2 text-slate-300">
                    <span className="text-slate-400">Versão:</span>
                    <span className="font-mono tabular-nums">v{latestInstaller.version}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <HardDrive className="w-3.5 h-3.5 text-slate-400" />
                    <span className="tabular-nums">{latestInstaller.file_size}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span className="tabular-nums">{formatDateBr(latestInstaller.release_date)}</span>
                  </div>
                </div>
              )}

              {latestInstaller?.checksum_sha256 && (
                <div className="border-t border-white/[0.08] pt-3 text-xs text-slate-400">
                  SHA-256:{' '}
                  <span className="font-mono text-slate-300 break-all">
                    {latestInstaller.checksum_sha256}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Previous installers if more than 1 */}
          {isWindows && solution.installers.length > 1 && (
            <div>
              <h3 className="text-xs font-semibold tracking-wide text-slate-400">
                Versões Anteriores do Instalador
              </h3>
              <div className="mt-2 divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0B1220]">
                {solution.installers.slice(1).map((inst) => (
                  <div
                    key={inst.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div>
                      <span className="font-mono text-slate-200">{inst.file_name}</span>
                      <span className="mx-2 text-slate-600">·</span>
                      <span className="font-mono tabular-nums text-slate-400">v{inst.version}</span>
                      <span className="mx-2 text-slate-600">·</span>
                      <span className="tabular-nums text-slate-400">{inst.file_size}</span>
                    </div>
                    {isUsableUrl(inst.public_url) ? (
                      <a
                        href={inst.public_url}
                        download={inst.file_name}
                        className="inline-flex items-center gap-1 text-[#2563EB] hover:text-blue-400 font-medium"
                      >
                        <span>Download</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span className="text-slate-500">Sem URL publicada</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Version History */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-400">
              <History className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>Histórico de Versões</span>
            </div>

            {solution.version_history.length === 0 ? (
              <p className="mt-2 text-xs text-slate-400">
                Nenhum registro de atualização cadastrado.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#0B1220]">
                {solution.version_history.map((entry) => (
                  <div key={entry.id} className="p-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-semibold text-slate-100 tabular-nums">
                        v{entry.version}
                      </span>
                      <span className="text-xs text-slate-400 tabular-nums">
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
          </div>
        </div>
      </div>
    </div>
  );
}
