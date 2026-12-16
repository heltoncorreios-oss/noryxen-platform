import { useEffect, useState, type FormEvent } from 'react';
import { Download, Globe, X } from 'lucide-react';
import type { Solution } from '../../types/index';
import {
  createInstallerRelease,
  updateInstallerUrl,
  updateSolutionAccessUrl,
} from '../../services/api';

interface QuickUrlModalProps {
  solution: Solution;
  token: string;
  onClose: () => void;
  onRefresh: () => Promise<void>;
}

export function QuickUrlModal({
  solution,
  token,
  onClose,
  onRefresh,
}: QuickUrlModalProps) {
  const isWindows = solution.publication_type === 'windows';
  const isAndroid = solution.publication_type === 'android';
  const latestInstaller = solution.latest_installer;
  const latestApk = solution.latest_apk;
  const showApkBlock = isAndroid || Boolean(latestApk);

  const [accessUrl, setAccessUrl] = useState(solution.access_url ?? '');
  const [exeUrl, setExeUrl] = useState(latestInstaller?.public_url ?? '');
  const [apkUrl, setApkUrl] = useState(latestApk?.public_url ?? '');

  // Fallback fields only when a Windows solution has no installer record yet
  const [newFileName, setNewFileName] = useState('');
  const [newFileSize, setNewFileSize] = useState('');
  const [newReleaseDate, setNewReleaseDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const [savingAccess, setSavingAccess] = useState(false);
  const [savingExe, setSavingExe] = useState(false);
  const [savingApk, setSavingApk] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setAccessUrl(solution.access_url ?? '');
    setExeUrl(solution.latest_installer?.public_url ?? '');
    setApkUrl(solution.latest_apk?.public_url ?? '');
  }, [solution]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !savingAccess && !savingExe && !savingApk) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, savingAccess, savingExe, savingApk]);

  const handleSaveAccessUrl = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSavingAccess(true);
    try {
      await updateSolutionAccessUrl(token, solution.id, accessUrl.trim());
      await onRefresh();
      setFeedback({
        type: 'ok',
        text: accessUrl.trim()
          ? 'Endereço de acesso salvo com sucesso.'
          : 'Endereço de acesso removido.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Falha ao salvar endereço de acesso.',
      });
    } finally {
      setSavingAccess(false);
    }
  };

  const handleClearAccessUrl = async () => {
    setFeedback(null);
    setSavingAccess(true);
    try {
      await updateSolutionAccessUrl(token, solution.id, '');
      setAccessUrl('');
      await onRefresh();
      setFeedback({ type: 'ok', text: 'Endereço de acesso removido.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Falha ao remover endereço de acesso.',
      });
    } finally {
      setSavingAccess(false);
    }
  };

  const handleSaveExeUrl = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSavingExe(true);
    try {
      if (latestInstaller) {
        await updateInstallerUrl(token, latestInstaller.id, exeUrl.trim());
        await onRefresh();
        setFeedback({
          type: 'ok',
          text: exeUrl.trim()
            ? 'Caminho/URL do instalador .exe salvo com sucesso.'
            : 'Caminho/URL do instalador .exe removido.',
        });
      } else {
        await createInstallerRelease(token, solution.id, {
          platform: 'windows',
          file_name: newFileName.trim(),
          version: solution.version,
          file_size: newFileSize.trim() || 'N/D',
          release_date: newReleaseDate,
          public_url: exeUrl.trim(),
          changelog: `Cadastro inicial do instalador ${newFileName.trim()}.`,
          is_latest: true,
        });
        setNewFileName('');
        setNewFileSize('');
        await onRefresh();
        setFeedback({
          type: 'ok',
          text: 'Instalador .exe e endereço de download salvos com sucesso.',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Falha ao salvar URL do instalador .exe.',
      });
    } finally {
      setSavingExe(false);
    }
  };

  const handleClearExeUrl = async () => {
    if (!latestInstaller) return;
    setFeedback(null);
    setSavingExe(true);
    try {
      await updateInstallerUrl(token, latestInstaller.id, '');
      setExeUrl('');
      await onRefresh();
      setFeedback({ type: 'ok', text: 'Caminho/URL do instalador .exe removido.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Falha ao remover URL do instalador .exe.',
      });
    } finally {
      setSavingExe(false);
    }
  };

  const handleSaveApkUrl = async (e: FormEvent) => {
    e.preventDefault();
    if (!latestApk) return;
    setFeedback(null);
    setSavingApk(true);
    try {
      await updateInstallerUrl(token, latestApk.id, apkUrl.trim());
      await onRefresh();
      setFeedback({
        type: 'ok',
        text: apkUrl.trim()
          ? 'URL do pacote APK salva com sucesso.'
          : 'URL do pacote APK removida.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Falha ao salvar URL do APK.',
      });
    } finally {
      setSavingApk(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-url-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/12 bg-[#111C2E] p-6 sm:p-8 text-slate-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <p className="text-xs text-slate-400">
              {solution.category_name} ·{' '}
              {isWindows
                ? 'Aplicativo Windows (.exe)'
                : isAndroid
                ? 'Aplicativo Android (.apk)'
                : 'Aplicação online'}{' '}
              · <span className="font-mono">v{solution.version}</span>
            </p>
            <h2 id="quick-url-title" className="mt-1 font-display text-xl font-bold text-slate-50">
              Endereços de {solution.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configuração de endereços"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-slate-400">
          Altere apenas os links desta solução sem modificar nome, descrição, versão, status ou
          outros registros existentes no banco de dados.
        </p>

        {feedback && (
          <div
            role="status"
            className={`mt-4 rounded-xl border px-4 py-3 text-xs font-medium ${
              feedback.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-red-500/40 bg-red-500/10 text-red-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="mt-6 space-y-6">
          {showApkBlock && latestApk && (
            <form
              onSubmit={handleSaveApkUrl}
              className="rounded-xl border border-white/[0.08] bg-[#17243A] p-5 space-y-4"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Download className="w-4 h-4 text-[#3B82F6]" aria-hidden="true" />
                <span>URL ou caminho do pacote Android (.apk)</span>
              </div>
              <p className="text-xs text-slate-300">
                APK principal:{' '}
                <span className="font-mono font-semibold text-slate-100">
                  {latestApk.file_name}
                </span>{' '}
                <span className="text-slate-400">
                  (v{latestApk.version} · {latestApk.file_size})
                </span>
              </p>
              <input
                type="text"
                value={apkUrl}
                onChange={(e) => setApkUrl(e.target.value)}
                placeholder="/downloads/apks/app.apk ou https://..."
                className="w-full rounded-xl border border-white/12 bg-[#0B1220] px-3.5 py-2.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#2563EB] focus:outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingApk}
                  className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
                >
                  {savingApk ? 'Salvando...' : 'Salvar URL do APK'}
                </button>
              </div>
            </form>
          )}

          {isWindows && (
            <form
              onSubmit={handleSaveExeUrl}
              className="rounded-xl border border-white/[0.08] bg-[#17243A] p-5 space-y-4"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Download className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                <span>URL ou caminho para download do instalador (.exe)</span>
              </div>

              {latestInstaller ? (
                <p className="text-xs text-slate-300">
                  Pacote principal:{' '}
                  <span className="font-mono font-semibold text-slate-100">
                    {latestInstaller.file_name}
                  </span>{' '}
                  <span className="text-slate-400">
                    (v{latestInstaller.version} · {latestInstaller.file_size})
                  </span>
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    placeholder="Arquivo (ex.: App_Setup.exe)"
                    className="rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 font-mono text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newFileSize}
                    onChange={(e) => setNewFileSize(e.target.value)}
                    placeholder="Tamanho (ex.: 42.8 MB)"
                    className="rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                  />
                  <input
                    type="date"
                    required
                    value={newReleaseDate}
                    onChange={(e) => setNewReleaseDate(e.target.value)}
                    className="rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Caminho na hospedagem ou URL pública do arquivo .exe
                </label>
                <input
                  type="text"
                  value={exeUrl}
                  onChange={(e) => setExeUrl(e.target.value)}
                  placeholder="/downloads/ROBOLOEC_Setup_1.4.2.exe ou https://seudominio.com.br/downloads/..."
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3.5 py-2.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#2563EB] focus:outline-none"
                />
                <p className="mt-1.5 text-[11px] text-slate-400">
                  Para arquivos enviados em <code className="font-mono text-blue-300">public/downloads/</code>,
                  informe <code className="font-mono text-blue-300">/downloads/nome-do-arquivo.exe</code> ou
                  a URL completa <code className="font-mono text-blue-300">https://...</code>.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                {latestInstaller && latestInstaller.public_url && (
                  <button
                    type="button"
                    disabled={savingExe}
                    onClick={handleClearExeUrl}
                    className="rounded-xl border border-white/12 px-3.5 py-2 text-xs font-medium text-slate-300 hover:border-red-500/40 hover:text-red-300 disabled:opacity-60 cursor-pointer"
                  >
                    Limpar URL .exe
                  </button>
                )}
                <button
                  type="submit"
                  disabled={savingExe}
                  className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
                >
                  {savingExe ? 'Salvando...' : 'Salvar URL do .exe'}
                </button>
              </div>
            </form>
          )}

          <form
            onSubmit={handleSaveAccessUrl}
            className="rounded-xl border border-white/[0.08] bg-[#17243A] p-5 space-y-4"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Globe className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
              <span>
                {isWindows
                  ? 'Endereço de acesso ao sistema (link web, opcional)'
                  : 'Endereço de acesso ao sistema'}
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                URL de acesso (botão &ldquo;Acessar sistema&rdquo; no cartão)
              </label>
              <input
                type="url"
                value={accessUrl}
                onChange={(e) => setAccessUrl(e.target.value)}
                placeholder="https://sistema.seudominio.com.br"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3.5 py-2.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#2563EB] focus:outline-none"
              />
              <p className="mt-1.5 text-[11px] text-slate-400">
                Deixe em branco para manter a mensagem &ldquo;Endereço de acesso pendente de configuração&rdquo;.
                Informe uma URL iniciando com <code className="font-mono text-blue-300">https://</code> ou{' '}
                <code className="font-mono text-blue-300">http://</code>.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {solution.access_url && (
                <button
                  type="button"
                  disabled={savingAccess}
                  onClick={handleClearAccessUrl}
                  className="rounded-xl border border-white/12 px-3.5 py-2 text-xs font-medium text-slate-300 hover:border-red-500/40 hover:text-red-300 disabled:opacity-60 cursor-pointer"
                >
                  Limpar endereço
                </button>
              )}
              <button
                type="submit"
                disabled={savingAccess}
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
              >
                {savingAccess ? 'Salvando...' : 'Salvar endereço de acesso'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
