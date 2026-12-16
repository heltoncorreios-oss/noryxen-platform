import { useEffect, useState, type FormEvent } from 'react';
import {
  Download,
  History,
  Link2,
  PackagePlus,
  Pencil,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Installer, Solution } from '../../types/index';
import {
  addVersionHistoryEntry,
  createInstallerRelease,
  deleteInstaller,
  updateInstaller,
  uploadApkFile,
} from '../../services/api';
import { isValidPublicUrl } from '../../utils/urls';

interface InstallerManagerModalProps {
  solution: Solution;
  token: string;
  onClose: () => void;
  onRefresh: () => Promise<void>;
}

function formatLocalFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function InstallerManagerModal({
  solution,
  token,
  onClose,
  onRefresh,
}: InstallerManagerModalProps) {
  // Windows EXE state
  const [editingInstaller, setEditingInstaller] = useState<Installer | null>(null);
  const [fileName, setFileName] = useState('');
  const [version, setVersion] = useState(solution.version);
  const [fileSize, setFileSize] = useState('');
  const [releaseDate, setReleaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [publicUrl, setPublicUrl] = useState('');
  const [changelog, setChangelog] = useState('');
  const [checksum, setChecksum] = useState('');
  const [isLatest, setIsLatest] = useState(true);

  // Android APK upload & metadata state (available for any solution)
  const [apkMode, setApkMode] = useState<'upload' | 'url'>('upload');
  const [apkFile, setApkFile] = useState<File | null>(null);
  const [editingApk, setEditingApk] = useState<Installer | null>(null);
  const [apkFileName, setApkFileName] = useState('');
  const [apkVersion, setApkVersion] = useState(solution.latest_apk?.version || solution.version);
  const [apkFileSize, setApkFileSize] = useState('');
  const [apkReleaseDate, setApkReleaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [apkPublicUrl, setApkPublicUrl] = useState('');
  const [apkChangelog, setApkChangelog] = useState('');
  const [apkChecksum, setApkChecksum] = useState('');
  const [apkIsLatest, setApkIsLatest] = useState(true);

  // Version history state
  const [noteVersion, setNoteVersion] = useState(solution.version);
  const [noteText, setNoteText] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  const startEditInstaller = (inst: Installer) => {
    setEditingInstaller(inst);
    setFileName(inst.file_name);
    setVersion(inst.version);
    setFileSize(inst.file_size);
    setReleaseDate(inst.release_date.slice(0, 10));
    setPublicUrl(inst.public_url || '');
    setChangelog(inst.changelog || '');
    setChecksum(inst.checksum_sha256 || '');
    setIsLatest(Boolean(Number(inst.is_latest)));
    setFeedback(null);
  };

  const resetInstallerForm = () => {
    setEditingInstaller(null);
    setFileName('');
    setVersion('');
    setFileSize('');
    setReleaseDate(new Date().toISOString().slice(0, 10));
    setPublicUrl('');
    setChangelog('');
    setChecksum('');
    setIsLatest(true);
  };

  const startEditApk = (apk: Installer) => {
    setEditingApk(apk);
    setApkMode('url');
    setApkFile(null);
    setApkFileName(apk.file_name);
    setApkVersion(apk.version);
    setApkFileSize(apk.file_size);
    setApkReleaseDate(apk.release_date.slice(0, 10));
    setApkPublicUrl(apk.public_url || '');
    setApkChangelog(apk.changelog || '');
    setApkChecksum(apk.checksum_sha256 || '');
    setApkIsLatest(Boolean(Number(apk.is_latest)));
    setFeedback(null);
  };

  const resetApkForm = () => {
    setEditingApk(null);
    setApkFile(null);
    setApkFileName('');
    setApkVersion(solution.version);
    setApkFileSize('');
    setApkReleaseDate(new Date().toISOString().slice(0, 10));
    setApkPublicUrl('');
    setApkChangelog('');
    setApkChecksum('');
    setApkIsLatest(true);
  };

  const handleSaveInstaller = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      if (editingInstaller) {
        await updateInstaller(token, editingInstaller.id, {
          platform: 'windows',
          file_name: fileName,
          version,
          file_size: fileSize,
          release_date: releaseDate,
          public_url: publicUrl,
          changelog,
          checksum_sha256: checksum,
          is_latest: isLatest,
        });
        setFeedback({ type: 'ok', text: 'Metadados do instalador atualizados.' });
      } else {
        await createInstallerRelease(token, solution.id, {
          platform: 'windows',
          file_name: fileName,
          version,
          file_size: fileSize,
          release_date: releaseDate,
          public_url: publicUrl,
          changelog,
          checksum_sha256: checksum,
          is_latest: isLatest,
        });
        setFeedback({ type: 'ok', text: `Instalador v${version} registrado com sucesso.` });
      }
      resetInstallerForm();
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Falha ao salvar instalador.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveApk = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (apkMode === 'upload' && !editingApk) {
      if (!apkFile) {
        setFeedback({ type: 'err', text: 'Selecione um arquivo .apk para enviar.' });
        return;
      }
      if (!apkFile.name.toLowerCase().endsWith('.apk')) {
        setFeedback({ type: 'err', text: 'Apenas arquivos com extensão .apk são aceitos.' });
        return;
      }
    }

    setSubmitting(true);
    try {
      if (editingApk) {
        await updateInstaller(token, editingApk.id, {
          platform: 'android',
          file_name: apkFileName,
          version: apkVersion,
          file_size: apkFileSize,
          release_date: apkReleaseDate,
          public_url: apkPublicUrl,
          changelog: apkChangelog,
          checksum_sha256: apkChecksum,
          is_latest: apkIsLatest,
        });
        setFeedback({ type: 'ok', text: 'Dados do pacote APK atualizados.' });
      } else if (apkMode === 'upload' && apkFile) {
        await uploadApkFile(token, solution.id, apkFile, {
          version: apkVersion.trim() || solution.version,
          release_date: apkReleaseDate,
          changelog: apkChangelog.trim(),
          is_latest: apkIsLatest,
          update_solution_version: solution.publication_type === 'android',
        });
        setFeedback({
          type: 'ok',
          text: `APK ${apkFile.name} armazenado no servidor e disponível para download.`,
        });
      } else {
        await createInstallerRelease(token, solution.id, {
          platform: 'android',
          file_name: apkFileName,
          version: apkVersion,
          file_size: apkFileSize,
          release_date: apkReleaseDate,
          public_url: apkPublicUrl,
          changelog: apkChangelog,
          checksum_sha256: apkChecksum,
          is_latest: apkIsLatest,
        });
        setFeedback({ type: 'ok', text: `Pacote APK v${apkVersion} registrado com sucesso.` });
      }
      resetApkForm();
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Falha ao armazenar o pacote APK.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteInstaller = async (id: number) => {
    setSubmitting(true);
    setFeedback(null);
    try {
      await deleteInstaller(token, id);
      setConfirmDeleteId(null);
      setFeedback({ type: 'ok', text: 'Pacote removido com sucesso.' });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao remover pacote.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddVersionNote = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      await addVersionHistoryEntry(token, solution.id, {
        version: noteVersion,
        release_notes: noteText,
        update_solution_version: true,
      });
      setNoteText('');
      setFeedback({ type: 'ok', text: 'Histórico de versão registrado.' });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao registrar versão.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/12 bg-[#111C2E] p-6 sm:p-8 text-slate-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <p className="text-xs text-slate-400">
              Gerenciamento de Distribuição e APKs · Versão atual:{' '}
              <span className="font-mono text-slate-200">v{solution.version}</span>
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-50">
              {solution.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar gerenciador"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {feedback && (
          <div
            className={`mt-4 rounded-xl border px-4 py-3 text-xs font-medium ${
              feedback.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-red-500/40 bg-red-500/10 text-red-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Android APK Storage & Management (Available for ALL solutions) */}
        <div className="mt-6 space-y-5">
          <div>
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#3B82F6]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-100">
                Armazenamento de APK Android (.apk)
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Envie e armazene diretamente o arquivo <code className="font-mono">.apk</code> no servidor
              ou vincule uma URL externa para liberar o botão <strong>Baixar APK</strong> neste aplicativo.
            </p>

            <div className="mt-3 divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#17243A]">
              {solution.apks.length === 0 ? (
                <p className="p-4 text-xs text-slate-400">
                  Nenhum arquivo APK armazenado para este aplicativo.
                </p>
              ) : (
                solution.apks.map((apk) => (
                  <div
                    key={apk.id}
                    className="flex flex-wrap items-center justify-between gap-4 p-4 text-xs"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-slate-100">
                          {apk.file_name}
                        </span>
                        <span className="text-slate-500">·</span>
                        <span className="font-mono tabular-nums text-slate-300">
                          v{apk.version}
                        </span>
                        <span className="text-slate-500">·</span>
                        <span className="tabular-nums text-slate-400">{apk.file_size}</span>
                        {Boolean(Number(apk.is_latest)) && (
                          <>
                            <span className="text-slate-500">·</span>
                            <span className="font-medium text-emerald-400">APK principal</span>
                          </>
                        )}
                      </div>
                      <p
                        className={`font-mono truncate max-w-xl ${
                          apk.public_url ? 'text-slate-400' : 'text-amber-400'
                        }`}
                      >
                        {apk.public_url || 'URL de download pendente'}
                      </p>
                      {apk.checksum_sha256 && (
                        <p className="font-mono text-[11px] text-slate-500 truncate max-w-xl">
                          SHA-256: {apk.checksum_sha256}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {isValidPublicUrl(apk.public_url) && (
                        <a
                          href={apk.public_url}
                          download={apk.file_name}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-500/35 bg-blue-500/10 px-2.5 py-1.5 text-xs font-medium text-blue-200 hover:border-blue-400"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Baixar</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => startEditApk(apk)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/12 px-2.5 py-1.5 text-xs text-slate-200 hover:border-blue-500/50 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Editar</span>
                      </button>

                      {confirmDeleteId === apk.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteInstaller(apk.id)}
                            className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-white/10 px-2 py-1.5 text-xs text-slate-300 cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(apk.id)}
                          aria-label={`Excluir ${apk.file_name}`}
                          className="inline-flex items-center justify-center rounded-lg border border-white/10 p-1.5 text-slate-400 hover:border-red-500/40 hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <form
            onSubmit={handleSaveApk}
            className="rounded-xl border border-white/[0.08] bg-[#17243A] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Upload className="w-4 h-4 text-[#3B82F6]" />
                <span>
                  {editingApk
                    ? `Editando APK ${editingApk.file_name}`
                    : 'Armazenar novo APK (.apk)'}
                </span>
              </div>

              {editingApk ? (
                <button
                  type="button"
                  onClick={resetApkForm}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancelar edição
                </button>
              ) : (
                <div className="inline-flex rounded-lg border border-white/10 bg-[#0B1220] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setApkMode('upload')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                      apkMode === 'upload'
                        ? 'bg-[#2563EB] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Upload className="w-3 h-3" />
                    <span>Enviar arquivo .apk</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setApkMode('url')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                      apkMode === 'url'
                        ? 'bg-[#2563EB] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Link2 className="w-3 h-3" />
                    <span>Informar URL</span>
                  </button>
                </div>
              )}
            </div>

            {apkMode === 'upload' && !editingApk ? (
              <>
                <div>
                  <label className="block text-xs text-slate-400">
                    Arquivo Android (.apk, máx. 250 MB) *
                  </label>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-blue-500/40 bg-[#0B1220] p-4">
                    <input
                      type="file"
                      accept=".apk,application/vnd.android.package-archive"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setApkFile(file);
                      }}
                      className="block w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-[#2563EB] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-blue-500 cursor-pointer"
                    />
                    {apkFile && (
                      <p className="text-xs text-slate-300 font-mono">
                        Selecionado: <strong className="text-white">{apkFile.name}</strong> ·{' '}
                        {formatLocalFileSize(apkFile.size)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs text-slate-400">Versão do APK *</label>
                    <input
                      type="text"
                      required
                      value={apkVersion}
                      onChange={(e) => setApkVersion(e.target.value)}
                      placeholder="1.0.0"
                      className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 font-mono text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400">Data de atualização *</label>
                    <input
                      type="date"
                      required
                      value={apkReleaseDate}
                      onChange={(e) => setApkReleaseDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400">Notas da versão</label>
                    <input
                      type="text"
                      value={apkChangelog}
                      onChange={(e) => setApkChangelog(e.target.value)}
                      placeholder="Melhorias da compilação Android"
                      className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-slate-400">Nome do arquivo APK *</label>
                    <input
                      type="text"
                      required
                      value={apkFileName}
                      onChange={(e) => setApkFileName(e.target.value)}
                      placeholder="App_v1.0.0.apk"
                      className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 font-mono text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400">Versão *</label>
                    <input
                      type="text"
                      required
                      value={apkVersion}
                      onChange={(e) => setApkVersion(e.target.value)}
                      placeholder="1.0.0"
                      className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 font-mono text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400">Tamanho *</label>
                    <input
                      type="text"
                      required
                      value={apkFileSize}
                      onChange={(e) => setApkFileSize(e.target.value)}
                      placeholder="18.4 MB"
                      className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-slate-400">
                      Caminho no servidor ou URL pública do APK
                    </label>
                    <input
                      type="text"
                      value={apkPublicUrl}
                      onChange={(e) => setApkPublicUrl(e.target.value)}
                      placeholder="/downloads/apks/app.apk ou https://..."
                      className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 font-mono text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400">Data de atualização *</label>
                    <input
                      type="date"
                      required
                      value={apkReleaseDate}
                      onChange={(e) => setApkReleaseDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-slate-400">Descrição da atualização</label>
                    <input
                      type="text"
                      value={apkChangelog}
                      onChange={(e) => setApkChangelog(e.target.value)}
                      placeholder="Novidades da versão Android"
                      className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400">SHA-256 (opcional)</label>
                    <input
                      type="text"
                      value={apkChecksum}
                      onChange={(e) => setApkChecksum(e.target.value)}
                      placeholder="Hash de integridade"
                      className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 font-mono text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={apkIsLatest}
                  onChange={(e) => setApkIsLatest(e.target.checked)}
                  className="h-4 w-4 accent-[#2563EB]"
                />
                <span>Definir como APK principal de download</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
              >
                {submitting
                  ? 'Processando...'
                  : editingApk
                  ? 'Salvar alterações do APK'
                  : apkMode === 'upload'
                  ? 'Enviar e armazenar APK'
                  : 'Registrar APK'}
              </button>
            </div>
          </form>
        </div>

        {/* Windows Installer Management */}
        {solution.publication_type === 'windows' && (
          <div className="mt-8 border-t border-white/[0.08] pt-6 space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Instaladores Cadastrados (.exe na Hostinger)
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Faça o upload do arquivo .exe na pasta <code className="font-mono">public/downloads/</code> da
                Hostinger e informe o caminho <code className="font-mono">/downloads/arquivo.exe</code> ou a
                URL completa do servidor.
              </p>

              <div className="mt-3 divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#17243A]">
                {solution.installers.length === 0 ? (
                  <p className="p-4 text-xs text-slate-400">
                    Nenhum instalador cadastrado para este aplicativo.
                  </p>
                ) : (
                  solution.installers.map((inst) => (
                    <div
                      key={inst.id}
                      className="flex flex-wrap items-center justify-between gap-4 p-4 text-xs"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-semibold text-slate-100">
                            {inst.file_name}
                          </span>
                          <span className="text-slate-500">·</span>
                          <span className="font-mono tabular-nums text-slate-300">
                            v{inst.version}
                          </span>
                          <span className="text-slate-500">·</span>
                          <span className="tabular-nums text-slate-400">{inst.file_size}</span>
                          {Boolean(Number(inst.is_latest)) && (
                            <>
                              <span className="text-slate-500">·</span>
                              <span className="font-medium text-emerald-400">Versão principal</span>
                            </>
                          )}
                        </div>
                        <p
                          className={`font-mono truncate max-w-xl ${
                            inst.public_url ? 'text-slate-400' : 'text-amber-400'
                          }`}
                        >
                          {inst.public_url || 'Caminho/URL de download .exe pendente'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEditInstaller(inst)}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/12 px-2.5 py-1.5 text-xs text-slate-200 hover:border-blue-500/50 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>{inst.public_url ? 'Editar' : 'Definir URL / Editar'}</span>
                        </button>

                        {confirmDeleteId === inst.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteInstaller(inst.id)}
                              className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-white/10 px-2 py-1.5 text-xs text-slate-300 cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(inst.id)}
                            aria-label={`Excluir ${inst.file_name}`}
                            className="inline-flex items-center justify-center rounded-lg border border-white/10 p-1.5 text-slate-400 hover:border-red-500/40 hover:text-red-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Form to add or update installer */}
            <form
              onSubmit={handleSaveInstaller}
              className="rounded-xl border border-white/[0.08] bg-[#17243A] p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                  <PackagePlus className="w-4 h-4 text-[#2563EB]" />
                  <span>
                    {editingInstaller
                      ? `Editando ${editingInstaller.file_name}`
                      : 'Publicar novo instalador EXE'}
                  </span>
                </div>
                {editingInstaller && (
                  <button
                    type="button"
                    onClick={resetInstallerForm}
                    className="text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Cancelar edição
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-400">Nome do arquivo *</label>
                  <input
                    type="text"
                    required
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    placeholder="ROBOLOEC_Setup_1.5.0.exe"
                    className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 font-mono text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400">Versão *</label>
                  <input
                    type="text"
                    required
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    placeholder="1.5.0"
                    className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 font-mono text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400">Tamanho *</label>
                  <input
                    type="text"
                    required
                    value={fileSize}
                    onChange={(e) => setFileSize(e.target.value)}
                    placeholder="43.2 MB"
                    className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-400">
                    URL pública do executável na Hostinger
                  </label>
                  <input
                    type="text"
                    value={publicUrl}
                    onChange={(e) => setPublicUrl(e.target.value)}
                    placeholder="/downloads/ROBOLOEC_Setup_1.5.0.exe ou https://seudominio.com.br/downloads/..."
                    className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 font-mono text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400">Data de atualização *</label>
                  <input
                    type="date"
                    required
                    value={releaseDate}
                    onChange={(e) => setReleaseDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-slate-400">
                    Descrição da atualização
                  </label>
                  <input
                    type="text"
                    value={changelog}
                    onChange={(e) => setChangelog(e.target.value)}
                    placeholder="Correções e melhorias incluídas nesta compilação"
                    className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400">SHA-256 (opcional)</label>
                  <input
                    type="text"
                    value={checksum}
                    onChange={(e) => setChecksum(e.target.value)}
                    placeholder="Hash de verificação de integridade"
                    className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 font-mono text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isLatest}
                    onChange={(e) => setIsLatest(e.target.checked)}
                    className="h-4 w-4 accent-[#2563EB]"
                  />
                  <span>Definir como versão principal de download</span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? 'Salvando...'
                    : editingInstaller
                    ? 'Salvar alterações do instalador'
                    : 'Registrar instalador'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Version History Management (for all publication types) */}
        <div className="mt-8 border-t border-white/[0.08] pt-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <History className="w-4 h-4 text-[#2563EB]" />
            <span>Histórico de Versões</span>
          </div>

          <form onSubmit={handleAddVersionNote} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <input
              type="text"
              required
              value={noteVersion}
              onChange={(e) => setNoteVersion(e.target.value)}
              placeholder="Versão"
              className="sm:col-span-3 rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 font-mono text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
            />
            <input
              type="text"
              required
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Descrição da atualização para o histórico"
              className="sm:col-span-7 rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="sm:col-span-2 rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
            >
              Registrar
            </button>
          </form>

          <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0B1220]">
            {solution.version_history.length === 0 ? (
              <p className="p-4 text-xs text-slate-400">Nenhuma entrada de histórico registrada.</p>
            ) : (
              solution.version_history.map((entry) => (
                <div key={entry.id} className="flex items-start justify-between gap-4 p-3.5 text-xs">
                  <div>
                    <span className="font-mono font-semibold text-slate-100">v{entry.version}</span>
                    <p className="mt-1 text-slate-300">{entry.release_notes}</p>
                  </div>
                  <span className="font-mono text-slate-400 tabular-nums shrink-0">
                    {entry.released_at.slice(0, 10)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
