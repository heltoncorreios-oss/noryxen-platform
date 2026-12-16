import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  FolderKanban,
  HardDriveDownload,
  Layers,
  Link2,
  LogOut,
  Package,
  Pencil,
  Plus,
  Search,
  Shield,
  Trash2,
} from 'lucide-react';
import type { AdminUser, Category, EcosystemIndicators, Solution } from '../../types/index';
import {
  changeAdminPassword,
  createAdmin,
  createCategory,
  createInstallerRelease,
  createSolution,
  deleteCategory,
  deleteSolution,
  fetchAdminCategories,
  fetchAdminSolutions,
  fetchAdmins,
  toggleSolutionPublish,
  updateCategory,
  updateInstallerUrl,
  updateSolution,
  uploadApkFile,
} from '../../services/api';
import { IconRenderer } from '../common/IconRenderer';
import { NoryxenLogo } from '../common/NoryxenLogo';
import { InstallerManagerModal } from './InstallerManagerModal';
import { QuickUrlModal } from './QuickUrlModal';
import {
  SolutionFormModal,
  type SolutionInstallerFormAction,
} from './SolutionFormModal';

type AdminTab = 'solutions' | 'installers' | 'categories' | 'security';

interface AdminDashboardProps {
  token: string;
  admin: AdminUser;
  onLogout: () => void;
  onExitToPortal: () => void;
  onDataChanged: () => Promise<void>;
}

export function AdminDashboard({
  token,
  admin,
  onLogout,
  onExitToPortal,
  onDataChanged,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('solutions');
  const [solutions, setSolutions] = useState<Solution[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [indicators, setIndicators] = useState<EcosystemIndicators>({
    total: 0,
    automations: 0,
    systems: 0,
    apps: 0,
    deploying: 0,
  });
  const [adminsList, setAdminsList] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Modals & inline confirmations
  const [editingSolution, setEditingSolution] = useState<Solution | null>(null);
  const [creatingSolution, setCreatingSolution] = useState(false);
  const [installerTargetId, setInstallerTargetId] = useState<number | null>(null);
  const [quickUrlTargetId, setQuickUrlTargetId] = useState<number | null>(null);
  const [confirmDeleteSolutionId, setConfirmDeleteSolutionId] = useState<number | null>(null);

  // Category form state
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState('10');
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<number | null>(null);

  // Security forms state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  const loadAdminData = useCallback(async () => {
    try {
      const [solRes, catRes, admRes] = await Promise.all([
        fetchAdminSolutions(token),
        fetchAdminCategories(token),
        fetchAdmins(token),
      ]);
      setSolutions(solRes.solutions);
      setIndicators(solRes.indicators);
      setCategories(catRes.categories);
      setAdminsList(admRes.admins);
    } catch (err) {
      setToast({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao carregar dados administrativos.',
      });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  useEffect(() => {
    if (!toast || toast.type !== 'ok') return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const refreshAll = async () => {
    await loadAdminData();
    await onDataChanged();
  };

  const installerTargetSolution = useMemo(
    () => solutions.find((s) => s.id === installerTargetId) ?? null,
    [solutions, installerTargetId]
  );

  const quickUrlTargetSolution = useMemo(
    () => solutions.find((s) => s.id === quickUrlTargetId) ?? null,
    [solutions, quickUrlTargetId]
  );

  const filteredSolutions = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return solutions;
    return solutions.filter((s) =>
      `${s.name} ${s.category_name} ${s.version} ${s.description}`.toLowerCase().includes(term)
    );
  }, [solutions, search]);

  const windowsSolutions = useMemo(
    () => solutions.filter((s) => s.publication_type === 'windows'),
    [solutions]
  );

  const apkSolutions = useMemo(
    () => solutions.filter((s) => s.publication_type === 'android' || Boolean(s.latest_apk)),
    [solutions]
  );

  const [selectedApkSolutionId, setSelectedApkSolutionId] = useState<string>('');

  const handleSaveSolution = async (
    payload: Record<string, unknown>,
    existingId?: number,
    installerAction?: SolutionInstallerFormAction
  ) => {
    if (existingId) {
      await updateSolution(token, existingId, payload);
      if (installerAction?.mode === 'upload-apk' && installerAction.apkFile) {
        await uploadApkFile(token, existingId, installerAction.apkFile, {
          version: installerAction.file_size || String(payload.version || '1.0.0'),
          release_date:
            installerAction.release_date || new Date().toISOString().slice(0, 10),
          changelog: installerAction.changelog || '',
          is_latest: true,
          update_solution_version: payload.publication_type === 'android',
        });
      } else if (installerAction?.mode === 'update-url' && installerAction.installerId) {
        await updateInstallerUrl(
          token,
          installerAction.installerId,
          installerAction.public_url
        );
      } else if (installerAction?.mode === 'create' && installerAction.file_name) {
        await createInstallerRelease(token, existingId, {
          platform: 'windows',
          file_name: installerAction.file_name,
          version: String(payload.version || '1.0.0'),
          file_size: installerAction.file_size || 'N/D',
          release_date:
            installerAction.release_date || new Date().toISOString().slice(0, 10),
          public_url: installerAction.public_url,
          changelog: installerAction.changelog || '',
          is_latest: true,
        });
      }
      setToast({ type: 'ok', text: 'Solução atualizada com sucesso.' });
    } else {
      const createdRes = await createSolution(token, payload);
      if (
        installerAction?.mode === 'upload-apk' &&
        installerAction.apkFile &&
        createdRes.solution?.id
      ) {
        await uploadApkFile(token, createdRes.solution.id, installerAction.apkFile, {
          version: installerAction.file_size || String(payload.version || '1.0.0'),
          release_date:
            installerAction.release_date || new Date().toISOString().slice(0, 10),
          changelog: installerAction.changelog || '',
          is_latest: true,
          update_solution_version: payload.publication_type === 'android',
        });
      }
      setToast({ type: 'ok', text: 'Nova solução cadastrada com sucesso.' });
    }
    await refreshAll();
  };

  const handleTogglePublish = async (sol: Solution) => {
    try {
      await toggleSolutionPublish(token, sol.id, !sol.is_published);
      setToast({
        type: 'ok',
        text: sol.is_published
          ? `${sol.name} despublicada do portal.`
          : `${sol.name} publicada no portal.`,
      });
      await refreshAll();
    } catch (err) {
      setToast({
        type: 'err',
        text: err instanceof Error ? err.message : 'Falha ao alterar publicação.',
      });
    }
  };

  const handleDeleteSolution = async (id: number) => {
    try {
      await deleteSolution(token, id);
      setConfirmDeleteSolutionId(null);
      setToast({ type: 'ok', text: 'Solução excluída permanentemente.' });
      await refreshAll();
    } catch (err) {
      setToast({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao excluir solução.',
      });
    }
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        await updateCategory(token, editingCategory.id, {
          name: catName,
          description: catDesc,
          display_order: Number(catOrder) || 0,
        });
        setToast({ type: 'ok', text: 'Categoria atualizada.' });
      } else {
        await createCategory(token, {
          name: catName,
          description: catDesc,
          display_order: Number(catOrder) || 10,
        });
        setToast({ type: 'ok', text: 'Categoria cadastrada.' });
      }
      setEditingCategory(null);
      setCatName('');
      setCatDesc('');
      setCatOrder('10');
      await refreshAll();
    } catch (err) {
      setToast({
        type: 'err',
        text: err instanceof Error ? err.message : 'Falha ao salvar categoria.',
      });
    }
  };

  const handleDeleteCategory = async (id: number) => {
    try {
      await deleteCategory(token, id);
      setConfirmDeleteCatId(null);
      setToast({ type: 'ok', text: 'Categoria removida.' });
      await refreshAll();
    } catch (err) {
      setToast({
        type: 'err',
        text: err instanceof Error ? err.message : 'Não foi possível excluir a categoria.',
      });
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await changeAdminPassword(token, { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setToast({ type: 'ok', text: 'Senha administrativa atualizada com sucesso.' });
    } catch (err) {
      setToast({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao atualizar senha.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleCreateAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setCreatingAdmin(true);
    try {
      await createAdmin(token, {
        name: newAdminName,
        email: newAdminEmail,
        password: newAdminPassword,
      });
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminPassword('');
      setToast({ type: 'ok', text: 'Novo administrador cadastrado.' });
      await loadAdminData();
    } catch (err) {
      setToast({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao cadastrar administrador.',
      });
    } finally {
      setCreatingAdmin(false);
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; Icon: typeof Layers }> = [
    { id: 'solutions', label: 'Soluções', Icon: Layers },
    { id: 'installers', label: 'Instaladores & APKs', Icon: HardDriveDownload },
    { id: 'categories', label: 'Categorias', Icon: FolderKanban },
    { id: 'security', label: 'Segurança', Icon: Shield },
  ];

  const activeTabLabel = navItems.find((n) => n.id === activeTab)?.label ?? 'Soluções';

  return (
    <div className="min-h-screen bg-[#0B1220] text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full border-b border-white/[0.08] bg-[#0F1829] lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between px-6 py-5 border-b border-white/[0.08]">
            <NoryxenLogo />
          </div>

          <nav className="p-4 flex flex-row gap-1 overflow-x-auto lg:flex-col">
            {navItems.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === id
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-300 hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden lg:block border-t border-white/[0.08] p-4 space-y-3">
          <div className="px-2">
            <p className="text-xs font-semibold text-slate-200 truncate">{admin.name}</p>
            <p className="text-xs text-slate-400 truncate">{admin.email}</p>
          </div>
          <button
            type="button"
            onClick={onExitToPortal}
            className="flex w-full items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 hover:border-white/25 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Ver Portal Público</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 hover:border-red-500/40 hover:text-red-300 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Encerrar sessão</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] bg-[#0B1220] px-6 py-4">
          <div className="text-xs text-slate-400">
            <span>NORYXEN</span>
            <span className="mx-2 text-slate-600">/</span>
            <span>Administração</span>
            <span className="mx-2 text-slate-600">/</span>
            <span className="font-semibold text-slate-100">{activeTabLabel}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExitToPortal}
              className="lg:hidden rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
            >
              Ver Portal
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="lg:hidden rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-red-300 cursor-pointer"
            >
              Sair
            </button>
            <button
              type="button"
              onClick={() => setCreatingSolution(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nova solução</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 space-y-6">
          {toast && (
            <div
              role="status"
              className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-medium ${
                toast.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-red-500/40 bg-red-500/10 text-red-200'
              }`}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                Fechar
              </button>
            </div>
          )}

          {/* KPI strip */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-white/[0.08] bg-[#17243A] p-4">
              <p className="text-xs text-slate-400">Publicadas</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums">{indicators.total}</p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#17243A] p-4">
              <p className="text-xs text-slate-400">Total cadastrado</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums">{solutions.length}</p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#17243A] p-4">
              <p className="text-xs text-slate-400">Aplicativos Windows</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                {windowsSolutions.length}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#17243A] p-4">
              <p className="text-xs text-slate-400">Em implantação</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                {indicators.deploying}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#17243A] p-12 text-center text-sm text-slate-400">
              Carregando registros do banco de dados...
            </div>
          ) : activeTab === 'solutions' ? (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold">Gerenciamento de Soluções</h2>
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filtrar soluções..."
                    className="w-full rounded-xl border border-white/10 bg-[#17243A] py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#17243A]">
                <table className="w-full min-w-[820px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-slate-400">
                      <th className="px-4 py-3.5 font-medium">Solução</th>
                      <th className="px-4 py-3.5 font-medium">Categoria</th>
                      <th className="px-4 py-3.5 font-medium">Tipo</th>
                      <th className="px-4 py-3.5 font-medium">Versão</th>
                      <th className="px-4 py-3.5 font-medium">Status</th>
                      <th className="px-4 py-3.5 font-medium">Portal</th>
                      <th className="px-4 py-3.5 font-medium text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredSolutions.map((sol) => (
                      <tr key={sol.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-[#0B1220] text-[#2563EB]">
                              <IconRenderer name={sol.icon} className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-100">{sol.name}</p>
                              <p className="text-[11px] text-slate-400 truncate max-w-[280px]">
                                {sol.publication_type === 'online'
                                  ? sol.access_url || 'Endereço de acesso pendente'
                                  : sol.publication_type === 'android'
                                  ? sol.latest_apk?.public_url || 'Pacote APK pendente'
                                  : sol.latest_installer?.public_url ||
                                    'Caminho de download .exe pendente'}
                              </p>
                              {sol.publication_type !== 'online' && sol.access_url && (
                                <p className="text-[11px] text-blue-300/90 truncate max-w-[280px]">
                                  Acesso: {sol.access_url}
                                </p>
                              )}
                              {sol.publication_type !== 'android' && sol.latest_apk && (
                                <p className="text-[11px] text-emerald-300/90 truncate max-w-[280px]">
                                  APK: {sol.latest_apk.file_name} (v{sol.latest_apk.version})
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-300">{sol.category_name}</td>
                        <td className="px-4 py-3.5 text-slate-300">
                          {sol.publication_type === 'windows'
                            ? 'Windows EXE'
                            : sol.publication_type === 'android'
                            ? 'Android APK'
                            : 'Online'}
                          {sol.publication_type !== 'android' && sol.latest_apk ? ' + APK' : ''}
                        </td>
                        <td className="px-4 py-3.5 font-mono tabular-nums text-slate-200">
                          v{sol.version}
                        </td>
                        <td className="px-4 py-3.5 text-slate-300">
                          {sol.status === 'active'
                            ? 'Ativo'
                            : sol.status === 'deploying'
                            ? 'Em implantação'
                            : sol.status === 'maintenance'
                            ? 'Manutenção'
                            : 'Rascunho'}
                        </td>
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => handleTogglePublish(sol)}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                              sol.is_published
                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                : 'border-white/10 bg-[#0B1220] text-slate-400'
                            }`}
                          >
                            {sol.is_published ? 'Publicada' : 'Oculta'}
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setQuickUrlTargetId(sol.id)}
                              title="Configurar endereço de acesso e download"
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-500/35 bg-blue-500/10 px-2.5 py-1.5 text-blue-200 hover:border-blue-400 hover:bg-blue-500/20 cursor-pointer"
                            >
                              <Link2 className="w-3.5 h-3.5 text-[#2563EB]" />
                              <span>Endereços</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setInstallerTargetId(sol.id)}
                              title="Versões, instaladores e APKs"
                              className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-slate-200 hover:border-blue-500/40 cursor-pointer"
                            >
                              <Package className="w-3.5 h-3.5 text-[#2563EB]" />
                              <span>Versões / APK</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingSolution(sol)}
                              title="Editar solução"
                              className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-slate-200 hover:border-blue-500/40 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Editar</span>
                            </button>
                            {confirmDeleteSolutionId === sol.id ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSolution(sol.id)}
                                  className="rounded-lg bg-red-600 px-2.5 py-1.5 font-semibold text-white hover:bg-red-500 cursor-pointer"
                                >
                                  Confirmar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteSolutionId(null)}
                                  className="rounded-lg border border-white/10 px-2 py-1.5 text-slate-300 cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSolutionId(sol.id)}
                                aria-label={`Excluir ${sol.name}`}
                                className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:border-red-500/40 hover:text-red-300 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : activeTab === 'installers' ? (
            <section className="space-y-6">
              {/* Android APK Storage Section */}
              <div className="rounded-2xl border border-white/[0.08] bg-[#17243A] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-100">
                      Armazenamento de APKs Android (.apk)
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      Envie e armazene arquivos <code className="font-mono text-blue-300">.apk</code>{' '}
                      diretamente para qualquer aplicativo (online, Windows ou Android). Os pacotes
                      ficam armazenados em <code className="font-mono text-blue-300">public/downloads/apks/</code>{' '}
                      com verificação de integridade SHA-256.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selectedApkSolutionId}
                      onChange={(e) => setSelectedApkSolutionId(e.target.value)}
                      aria-label="Selecionar aplicativo para armazenar APK"
                      className="rounded-xl border border-white/12 bg-[#0B1220] px-3 py-2 text-xs text-slate-100 focus:border-[#2563EB] focus:outline-none"
                    >
                      <option value="">Selecionar aplicativo...</option>
                      {solutions.map((s) => (
                        <option key={s.id} value={String(s.id)}>
                          {s.name} ({s.category_name})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!selectedApkSolutionId}
                      onClick={() => {
                        const id = Number(selectedApkSolutionId);
                        if (id > 0) setInstallerTargetId(id);
                      }}
                      className="rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
                    >
                      Enviar / Gerenciar APK
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111C2E]">
                  <table className="w-full min-w-[760px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-slate-400">
                        <th className="px-4 py-3 font-medium">Aplicativo</th>
                        <th className="px-4 py-3 font-medium">Arquivo APK</th>
                        <th className="px-4 py-3 font-medium">Versão APK</th>
                        <th className="px-4 py-3 font-medium">Tamanho</th>
                        <th className="px-4 py-3 font-medium">Armazenamento / URL</th>
                        <th className="px-4 py-3 font-medium text-right">Gerenciar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {apkSolutions.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                            Nenhum APK armazenado ainda. Selecione um aplicativo acima e clique em{' '}
                            <strong>Enviar / Gerenciar APK</strong>.
                          </td>
                        </tr>
                      ) : (
                        apkSolutions.map((sol) => (
                          <tr key={sol.id} className="hover:bg-white/[0.02]">
                            <td className="px-4 py-3 font-semibold text-slate-100">{sol.name}</td>
                            <td className="px-4 py-3 font-mono text-slate-300">
                              {sol.latest_apk?.file_name || '—'}
                            </td>
                            <td className="px-4 py-3 font-mono tabular-nums text-slate-200">
                              {sol.latest_apk ? `v${sol.latest_apk.version}` : '—'}
                            </td>
                            <td className="px-4 py-3 tabular-nums text-slate-300">
                              {sol.latest_apk?.file_size || '—'}
                            </td>
                            <td className="px-4 py-3 font-mono text-slate-400 max-w-[240px] truncate">
                              {sol.latest_apk?.public_url || 'Aguardando envio do APK'}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => setInstallerTargetId(sol.id)}
                                className="rounded-lg bg-[#2563EB] px-3 py-1.5 font-semibold text-white hover:bg-blue-500 cursor-pointer"
                              >
                                Gerenciar APKs ({sol.apks.length})
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Windows .exe Section */}
              <div className="rounded-2xl border border-white/[0.08] bg-[#17243A] p-5">
                <h2 className="font-display text-base font-bold text-slate-100">
                  Armazenamento de Executáveis Windows (.exe)
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Envie o instalador para o diretório{' '}
                  <code className="font-mono text-blue-300">public/downloads/</code> e registre
                  abaixo o caminho público{' '}
                  <code className="font-mono text-blue-300">/downloads/nome-do-arquivo.exe</code>.
                </p>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#17243A]">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-slate-400">
                      <th className="px-4 py-3.5 font-medium">Aplicativo</th>
                      <th className="px-4 py-3.5 font-medium">Arquivo atual</th>
                      <th className="px-4 py-3.5 font-medium">Versão</th>
                      <th className="px-4 py-3.5 font-medium">Tamanho</th>
                      <th className="px-4 py-3.5 font-medium">URL Pública</th>
                      <th className="px-4 py-3.5 font-medium text-right">Gerenciar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {windowsSolutions.map((sol) => (
                      <tr key={sol.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3.5 font-semibold text-slate-100">{sol.name}</td>
                        <td className="px-4 py-3.5 font-mono text-slate-300">
                          {sol.latest_installer?.file_name || '—'}
                        </td>
                        <td className="px-4 py-3.5 font-mono tabular-nums text-slate-200">
                          v{sol.latest_installer?.version || sol.version}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums text-slate-300">
                          {sol.latest_installer?.file_size || '—'}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-slate-400 max-w-[240px] truncate">
                          {sol.latest_installer?.public_url || 'Aguardando URL'}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setQuickUrlTargetId(sol.id)}
                              className="rounded-lg border border-blue-500/35 bg-blue-500/10 px-3 py-1.5 font-semibold text-blue-200 hover:border-blue-400 hover:bg-blue-500/20 cursor-pointer"
                            >
                              Definir URL .exe
                            </button>
                            <button
                              type="button"
                              onClick={() => setInstallerTargetId(sol.id)}
                              className="rounded-lg bg-[#2563EB] px-3 py-1.5 font-semibold text-white hover:bg-blue-500 cursor-pointer"
                            >
                              Atualizar / Histórico
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : activeTab === 'categories' ? (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7 overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#17243A]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-slate-400">
                      <th className="px-4 py-3.5 font-medium">Categoria</th>
                      <th className="px-4 py-3.5 font-medium">Ordem</th>
                      <th className="px-4 py-3.5 font-medium">Soluções</th>
                      <th className="px-4 py-3.5 font-medium text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {categories.map((cat) => (
                      <tr key={cat.id}>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-slate-100">{cat.name}</p>
                          {cat.description && (
                            <p className="text-[11px] text-slate-400">{cat.description}</p>
                          )}
                        </td>
                        <td className="px-4 py-3.5 font-mono tabular-nums text-slate-300">
                          {cat.display_order}
                        </td>
                        <td className="px-4 py-3.5 font-mono tabular-nums text-slate-300">
                          {cat.total_count ?? 0}
                        </td>
                        <td className="px-4 py-3.5 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCategory(cat);
                              setCatName(cat.name);
                              setCatDesc(cat.description ?? '');
                              setCatOrder(String(cat.display_order));
                            }}
                            className="rounded-lg border border-white/10 px-2.5 py-1 text-slate-200 hover:border-blue-500/40 cursor-pointer"
                          >
                            Editar
                          </button>
                          {confirmDeleteCatId === cat.id ? (
                            <span className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDeleteCategory(cat.id)}
                                className="rounded-lg bg-red-600 px-2.5 py-1 font-semibold text-white hover:bg-red-500 cursor-pointer"
                              >
                                Confirmar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCatId(null)}
                                className="rounded-lg border border-white/10 px-2 py-1 text-slate-300 hover:text-white cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCatId(cat.id)}
                              className="rounded-lg border border-white/10 px-2.5 py-1 text-slate-400 hover:text-red-300 cursor-pointer"
                            >
                              Excluir
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <form
                onSubmit={handleSaveCategory}
                className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#17243A] p-6 space-y-4 h-fit"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold">
                    {editingCategory ? `Editar: ${editingCategory.name}` : 'Nova Categoria'}
                  </h3>
                  {editingCategory && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCategory(null);
                        setCatName('');
                        setCatDesc('');
                        setCatOrder('10');
                      }}
                      className="text-xs text-slate-400 hover:text-white cursor-pointer"
                    >
                      Cancelar
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-slate-300">Nome *</label>
                  <input
                    type="text"
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="Ex.: Integrações"
                    className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3 py-2 text-sm text-slate-100 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-300">Descrição</label>
                  <input
                    type="text"
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    placeholder="Breve descrição da categoria"
                    className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3 py-2 text-sm text-slate-100 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-300">Ordem de exibição</label>
                  <input
                    type="number"
                    value={catOrder}
                    onChange={(e) => setCatOrder(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3 py-2 font-mono text-sm text-slate-100 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
                >
                  {editingCategory ? 'Salvar categoria' : 'Cadastrar categoria'}
                </button>
              </form>
            </section>
          ) : (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <form
                onSubmit={handleChangePassword}
                className="rounded-2xl border border-white/[0.08] bg-[#17243A] p-6 space-y-4"
              >
                <h3 className="font-display text-base font-bold">Alterar Minha Senha</h3>
                <div>
                  <label className="block text-xs text-slate-300">Senha atual *</label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3 py-2 text-sm text-slate-100 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300">
                    Nova senha (mín. 8 caracteres) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3 py-2 text-sm text-slate-100 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
                >
                  {savingPassword ? 'Atualizando...' : 'Atualizar senha'}
                </button>
              </form>

              <div className="space-y-6">
                <form
                  onSubmit={handleCreateAdmin}
                  className="rounded-2xl border border-white/[0.08] bg-[#17243A] p-6 space-y-4"
                >
                  <h3 className="font-display text-base font-bold">Cadastrar Administrador</h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={newAdminName}
                      onChange={(e) => setNewAdminName(e.target.value)}
                      placeholder="Nome"
                      className="rounded-xl border border-white/12 bg-[#0B1220] px-3 py-2 text-sm text-slate-100 focus:border-[#2563EB] focus:outline-none"
                    />
                    <input
                      type="email"
                      required
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                      placeholder="E-mail"
                      className="rounded-xl border border-white/12 bg-[#0B1220] px-3 py-2 text-sm text-slate-100 focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                    placeholder="Senha inicial (mínimo 8 caracteres)"
                    className="w-full rounded-xl border border-white/12 bg-[#0B1220] px-3 py-2 text-sm text-slate-100 focus:border-[#2563EB] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={creatingAdmin}
                    className="rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
                  >
                    {creatingAdmin ? 'Cadastrando...' : 'Adicionar administrador'}
                  </button>
                </form>

                <div className="rounded-2xl border border-white/[0.08] bg-[#17243A] p-6">
                  <h3 className="font-display text-sm font-bold text-slate-100">
                    Administradores Ativos
                  </h3>
                  <div className="mt-3 divide-y divide-white/[0.06] text-xs">
                    {adminsList.map((adm) => (
                      <div key={adm.id} className="flex items-center justify-between py-2.5">
                        <div>
                          <p className="font-semibold text-slate-200">{adm.name}</p>
                          <p className="text-slate-400">{adm.email}</p>
                        </div>
                        <span className="font-mono text-slate-400">{adm.role}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      {(creatingSolution || editingSolution) && (
        <SolutionFormModal
          solution={editingSolution}
          categories={categories}
          onClose={() => {
            setCreatingSolution(false);
            setEditingSolution(null);
          }}
          onSave={handleSaveSolution}
        />
      )}

      {installerTargetSolution && (
        <InstallerManagerModal
          solution={installerTargetSolution}
          token={token}
          onClose={() => setInstallerTargetId(null)}
          onRefresh={refreshAll}
        />
      )}

      {quickUrlTargetSolution && (
        <QuickUrlModal
          solution={quickUrlTargetSolution}
          token={token}
          onClose={() => setQuickUrlTargetId(null)}
          onRefresh={refreshAll}
        />
      )}
    </div>
  );
}
