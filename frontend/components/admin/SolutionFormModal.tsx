import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  Category,
  PublicationType,
  Solution,
  SolutionStatus,
} from '../../types/index';
import { CUSTOM_IMAGE_ICONS, ICON_MAP, IconRenderer } from '../common/IconRenderer';

export interface SolutionInstallerFormAction {
  mode: 'update-url' | 'create' | 'upload-apk';
  installerId?: number;
  public_url: string;
  file_name?: string;
  file_size?: string;
  release_date?: string;
  changelog?: string;
  apkFile?: File;
}

interface SolutionFormModalProps {
  solution: Solution | null;
  categories: Category[];
  onClose: () => void;
  onSave: (
    payload: Record<string, unknown>,
    existingId?: number,
    installerAction?: SolutionInstallerFormAction
  ) => Promise<void>;
}

export function SolutionFormModal({
  solution,
  categories,
  onClose,
  onSave,
}: SolutionFormModalProps) {
  const isEditing = Boolean(solution);

  const [name, setName] = useState(solution?.name ?? '');
  const [categoryId, setCategoryId] = useState<number>(
    solution?.category_id ?? categories[0]?.id ?? 1
  );
  const [publicationType, setPublicationType] = useState<PublicationType>(
    solution?.publication_type ?? 'online'
  );
  const [status, setStatus] = useState<SolutionStatus>(solution?.status ?? 'active');
  const [version, setVersion] = useState(solution?.version ?? '1.0.0');
  const [icon, setIcon] = useState(solution?.icon ?? 'Cpu');
  const [description, setDescription] = useState(solution?.description ?? '');
  const [longDescription, setLongDescription] = useState(solution?.long_description ?? '');
  const [accessUrl, setAccessUrl] = useState(solution?.access_url ?? '');
  const [isPublished, setIsPublished] = useState(solution?.is_published ?? true);
  const [displayOrder, setDisplayOrder] = useState(String(solution?.display_order ?? 10));
  const [releaseNotes, setReleaseNotes] = useState('');

  // Optional installer fields for Windows apps (create or edit download URL/path)
  const [instFileName, setInstFileName] = useState(
    solution?.latest_installer?.file_name ?? ''
  );
  const [instFileSize, setInstFileSize] = useState(
    solution?.latest_installer?.file_size ?? ''
  );
  const [instReleaseDate, setInstReleaseDate] = useState(
    solution?.latest_installer?.release_date?.slice(0, 10) ??
      new Date().toISOString().slice(0, 10)
  );
  const [instPublicUrl, setInstPublicUrl] = useState(
    solution?.latest_installer?.public_url ?? ''
  );
  const [instChangelog, setInstChangelog] = useState('');

  // Optional APK upload for any application (Android-only or companion APK)
  const [apkFile, setApkFile] = useState<File | null>(null);
  const [apkVersion, setApkVersion] = useState(
    solution?.latest_apk?.version ?? solution?.version ?? '1.0.0'
  );
  const [apkPublicUrl, setApkPublicUrl] = useState(solution?.latest_apk?.public_url ?? '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (
      isEditing &&
      publicationType === 'windows' &&
      !solution?.latest_installer &&
      instPublicUrl.trim() &&
      !instFileName.trim()
    ) {
      setError(
        'Informe o nome do arquivo .exe para registrar o caminho de download deste instalador.'
      );
      return;
    }

    if (apkFile && !apkFile.name.toLowerCase().endsWith('.apk')) {
      setError('Apenas arquivos com extensão .apk são permitidos no envio de APK.');
      return;
    }

    setSaving(true);

    try {
      const payload: Record<string, unknown> = {
        name,
        category_id: Number(categoryId),
        publication_type: publicationType,
        status,
        version,
        icon,
        description,
        long_description: longDescription,
        access_url: accessUrl.trim(),
        is_published: isPublished,
        display_order: Number(displayOrder) || 0,
        release_notes: releaseNotes,
      };

      let installerAction: SolutionInstallerFormAction | undefined;

      if (apkFile) {
        installerAction = {
          mode: 'upload-apk',
          public_url: '',
          file_name: apkFile.name,
          release_date: new Date().toISOString().slice(0, 10),
          changelog: releaseNotes.trim(),
          apkFile,
        };
      } else if (!isEditing && publicationType === 'windows' && instFileName.trim()) {
        payload.installer = {
          file_name: instFileName.trim(),
          file_size: instFileSize.trim() || 'N/D',
          release_date: instReleaseDate,
          public_url: instPublicUrl.trim(),
          changelog: instChangelog.trim(),
        };
      } else if (isEditing && publicationType === 'windows') {
        if (solution?.latest_installer) {
          const currentUrl = (solution.latest_installer.public_url ?? '').trim();
          const nextUrl = instPublicUrl.trim();
          if (nextUrl !== currentUrl) {
            installerAction = {
              mode: 'update-url',
              installerId: solution.latest_installer.id,
              public_url: nextUrl,
            };
          }
        } else if (instFileName.trim()) {
          installerAction = {
            mode: 'create',
            file_name: instFileName.trim(),
            file_size: instFileSize.trim() || 'N/D',
            release_date: instReleaseDate,
            public_url: instPublicUrl.trim(),
            changelog: instChangelog.trim(),
          };
        }
      } else if (isEditing && solution?.latest_apk) {
        const currentApkUrl = (solution.latest_apk.public_url ?? '').trim();
        const nextApkUrl = apkPublicUrl.trim();
        if (nextApkUrl !== currentApkUrl) {
          installerAction = {
            mode: 'update-url',
            installerId: solution.latest_apk.id,
            public_url: nextApkUrl,
          };
        }
      }

      if (installerAction?.mode === 'upload-apk') {
        installerAction.changelog = apkVersion.trim()
          ? `Pacote Android APK v${apkVersion.trim()}`
          : '';
        installerAction.file_size = apkVersion.trim() || version;
      }

      await onSave(payload, solution?.id, installerAction);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar solução.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="solution-form-title"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/12 bg-[#111C2E] p-6 sm:p-8 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
          <h2 id="solution-form-title" className="font-display text-xl font-bold">
            {isEditing ? `Editar Solução: ${solution?.name}` : 'Cadastrar Nova Solução'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar formulário"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300">Nome da solução *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: ROBOLOEC"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3.5 py-2.5 text-sm text-slate-100 focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">Categoria *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3.5 py-2.5 text-sm text-slate-100 focus:border-[#2563EB] focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Tipo de publicação *
              </label>
              <select
                value={publicationType}
                onChange={(e) => setPublicationType(e.target.value as PublicationType)}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3.5 py-2.5 text-sm text-slate-100 focus:border-[#2563EB] focus:outline-none"
              >
                <option value="online">Aplicação online (URL)</option>
                <option value="windows">Aplicativo Windows (Instalador EXE)</option>
                <option value="android">Aplicativo Android (APK)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">Status *</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as SolutionStatus)}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3.5 py-2.5 text-sm text-slate-100 focus:border-[#2563EB] focus:outline-none"
              >
                <option value="active">Ativo</option>
                <option value="deploying">Em implantação</option>
                <option value="maintenance">Em manutenção</option>
                <option value="draft">Rascunho</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300">Versão *</label>
                <input
                  type="text"
                  required
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  placeholder="1.0.0"
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3.5 py-2.5 font-mono text-sm text-slate-100 focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">Ordem</label>
                <input
                  type="number"
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3.5 py-2.5 font-mono text-sm text-slate-100 focus:border-[#2563EB] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Icon selector */}
          <div className="space-y-3">
            <label className="block text-xs font-medium text-slate-300">Ícone da solução</label>

            <div>
              <p className="mb-1.5 text-[11px] font-medium text-slate-400">
                Ícones personalizados Correios
              </p>
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                {Object.entries(CUSTOM_IMAGE_ICONS).map(([iconName, meta]) => (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => setIcon(iconName)}
                    title={meta.label}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 transition-colors cursor-pointer ${
                      icon === iconName
                        ? 'border-[#3B82F6] bg-[#2563EB]/20 text-white ring-1 ring-[#3B82F6]'
                        : 'border-white/10 bg-[#0B1220] text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <span className="h-11 w-11 overflow-hidden rounded-xl border border-white/10">
                      <IconRenderer name={iconName} className="w-11 h-11" />
                    </span>
                    <span className="text-[11px] font-medium leading-tight text-center">
                      {meta.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-[11px] font-medium text-slate-400">Ícones padrão</p>
              <div className="grid grid-cols-4 sm:grid-cols-9 gap-2">
                {Object.keys(ICON_MAP).map((iconName) => (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => setIcon(iconName)}
                    title={iconName}
                    className={`flex h-10 items-center justify-center overflow-hidden rounded-xl border transition-colors cursor-pointer ${
                      icon === iconName
                        ? 'border-[#2563EB] bg-[#2563EB]/20 text-white'
                        : 'border-white/10 bg-[#0B1220] text-slate-400 hover:text-white'
                    }`}
                  >
                    <IconRenderer name={iconName} className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              Descrição resumida (exibida no card) *
            </label>
            <input
              type="text"
              required
              maxLength={320}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descrição objetiva do propósito da solução"
              className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3.5 py-2.5 text-sm text-slate-100 focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              Descrição detalhada (exibida na janela de detalhes)
            </label>
            <textarea
              rows={3}
              value={longDescription}
              onChange={(e) => setLongDescription(e.target.value)}
              placeholder="Detalhamento técnico, escopo operacional e recursos entregues."
              className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3.5 py-2.5 text-sm text-slate-100 focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              {publicationType === 'online'
                ? 'URL de acesso ao sistema online'
                : 'URL de acesso ao sistema (web complementar, opcional)'}
            </label>
            <input
              type="url"
              value={accessUrl}
              onChange={(e) => setAccessUrl(e.target.value)}
              placeholder="https://sistema.seudominio.com.br"
              className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3.5 py-2.5 font-mono text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          {publicationType === 'windows' && isEditing && solution?.latest_installer && (
            <div className="rounded-xl border border-white/10 bg-[#17243A] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-200">
                  URL ou caminho para download do instalador (.exe)
                </p>
                <span className="font-mono text-[11px] text-slate-400">
                  {solution.latest_installer.file_name} · v{solution.latest_installer.version}
                </span>
              </div>
              <input
                type="text"
                value={instPublicUrl}
                onChange={(e) => setInstPublicUrl(e.target.value)}
                placeholder="/downloads/Arquivo_Setup.exe ou https://seudominio.com.br/downloads/..."
                className="w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#2563EB] focus:outline-none"
              />
              <p className="text-[11px] text-slate-400">
                Informe o caminho na hospedagem (<code className="font-mono text-blue-300">/downloads/arquivo.exe</code>) ou URL completa (<code className="font-mono text-blue-300">https://...</code>). Para cadastrar novas versões de arquivo, use o botão <strong>Versões</strong>.
              </p>
            </div>
          )}

          {publicationType === 'windows' && (!isEditing || !solution?.latest_installer) && (
            <div className="rounded-xl border border-white/10 bg-[#17243A] p-4 space-y-3">
              <p className="text-xs font-semibold text-slate-200">
                {isEditing
                  ? 'Cadastrar instalador Windows (.exe) e caminho de download'
                  : 'Metadados iniciais do instalador Windows (opcional — pode ser gerenciado depois)'}
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={instFileName}
                  onChange={(e) => setInstFileName(e.target.value)}
                  placeholder="Arquivo (ex.: App_Setup.exe)"
                  className="rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 font-mono text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                />
                <input
                  type="text"
                  value={instFileSize}
                  onChange={(e) => setInstFileSize(e.target.value)}
                  placeholder="Tamanho (ex.: 42.5 MB)"
                  className="rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                />
                <input
                  type="date"
                  value={instReleaseDate}
                  onChange={(e) => setInstReleaseDate(e.target.value)}
                  className="rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <input
                type="text"
                value={instPublicUrl}
                onChange={(e) => setInstPublicUrl(e.target.value)}
                placeholder="URL pública ou caminho na Hostinger (ex.: /downloads/App_Setup.exe ou https://seudominio.com.br/downloads/...)"
                className="w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 font-mono text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
              />
              <input
                type="text"
                value={instChangelog}
                onChange={(e) => setInstChangelog(e.target.value)}
                placeholder="Notas da versão inicial"
                className="w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          )}

          {/* Optional Android APK storage for any solution */}
          <div className="rounded-xl border border-white/10 bg-[#17243A] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-200">
                Armazenamento de pacote Android (.apk) — opcional
              </p>
              {solution?.latest_apk && (
                <span className="font-mono text-[11px] text-emerald-300">
                  Atual: {solution.latest_apk.file_name} (v{solution.latest_apk.version})
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <input
                  type="file"
                  accept=".apk,application/vnd.android.package-archive"
                  onChange={(e) => setApkFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-[#2563EB] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-blue-500 cursor-pointer"
                />
              </div>
              <input
                type="text"
                value={apkVersion}
                onChange={(e) => setApkVersion(e.target.value)}
                placeholder="Versão do APK (ex.: 1.0.0)"
                className="rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 font-mono text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            {isEditing && solution?.latest_apk && !apkFile && (
              <input
                type="text"
                value={apkPublicUrl}
                onChange={(e) => setApkPublicUrl(e.target.value)}
                placeholder="/downloads/apks/app.apk ou https://..."
                className="w-full rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#2563EB] focus:outline-none"
              />
            )}

            <p className="text-[11px] text-slate-400">
              Selecione um arquivo <code className="font-mono text-blue-300">.apk</code> para armazená-lo diretamente neste aplicativo ou gerencie múltiplas versões pelo botão <strong>Versões / APK</strong>.
            </p>
          </div>

          {isEditing && (
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Nota de atualização no histórico de versões (opcional)
              </label>
              <input
                type="text"
                value={releaseNotes}
                onChange={(e) => setReleaseNotes(e.target.value)}
                placeholder="Preencha caso deseje registrar esta alteração no histórico de versões"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3.5 py-2.5 text-sm text-slate-100 focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-5">
            <label className="inline-flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-[#0B1220] accent-[#2563EB]"
              />
              <span>Publicada no portal público</span>
            </label>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/12 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Salvando...' : isEditing ? 'Salvar alterações' : 'Cadastrar solução'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
