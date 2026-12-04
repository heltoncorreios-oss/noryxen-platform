import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import type { AdminUser } from '../../types/index';
import {
  ApiError,
  fetchAuthStatus,
  loginAdmin,
  setupInitialAdmin,
} from '../../services/api';
import { NoryxenLogo } from '../common/NoryxenLogo';

interface AdminAuthViewProps {
  onSuccess: (token: string, admin: AdminUser) => void;
  onBack: () => void;
}

export function AdminAuthView({ onSuccess, onBack }: AdminAuthViewProps) {
  const [checking, setChecking] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchAuthStatus()
      .then((res) => {
        if (active) setNeedsSetup(res.needsSetup);
      })
      .catch(() => {
        if (active) setNeedsSetup(false);
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (needsSetup) {
      if (password !== confirmPassword) {
        setError('As senhas informadas não coincidem.');
        return;
      }
      if (password.length < 8) {
        setError('A senha deve possuir no mínimo 8 caracteres.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (needsSetup) {
        const res = await setupInitialAdmin({ name, email, password });
        onSuccess(res.token, res.admin);
      } else {
        const res = await loginAdmin({ email, password });
        onSuccess(res.token, res.admin);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Não foi possível autenticar no servidor.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-slate-100 flex flex-col justify-between p-6">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar ao portal NORYXEN</span>
        </button>

        <NoryxenLogo />
      </div>

      <div className="mx-auto my-12 w-full max-w-md rounded-2xl border border-white/10 bg-[#17243A] p-8 shadow-2xl">
        {checking ? (
          <div className="space-y-4 py-8 text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
            <p className="text-sm text-slate-400">Verificando estado de autenticação...</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#0B1220] text-[#2563EB]">
                {needsSetup ? (
                  <UserPlus className="w-5 h-5" />
                ) : (
                  <Lock className="w-5 h-5" />
                )}
              </div>
              <div>
                <h1 className="font-display text-xl font-bold text-slate-50">
                  {needsSetup ? 'Configurar Administrador Inicial' : 'Acesso Administrativo'}
                </h1>
                <p className="text-xs text-slate-400">
                  {needsSetup
                    ? 'Cadastre o primeiro acesso administrativo para gerenciar soluções.'
                    : 'Área protegida para gestão do ecossistema NORYXEN.'}
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-200"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {needsSetup && (
                <div>
                  <label
                    htmlFor="admin-name"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Nome completo
                  </label>
                  <input
                    id="admin-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex.: Administrador NORYXEN"
                    className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-medium text-slate-300"
                >
                  E-mail administrativo
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@noryxen.store"
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-medium text-slate-300"
                >
                  Senha
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={needsSetup ? 'Mínimo de 8 caracteres' : '••••••••'}
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              {needsSetup && (
                <div>
                  <label
                    htmlFor="admin-password-confirm"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Confirmar senha
                  </label>
                  <input
                    id="admin-password-confirm"
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita a senha escolhida"
                    className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B1220] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Processando...'
                    : needsSetup
                    ? 'Criar administrador e entrar'
                    : 'Entrar no painel'}
                </span>
              </button>
            </form>
          </>
        )}
      </div>

      <p className="text-center text-xs text-slate-500">
        NORYXEN · noryxen.store · Autenticação protegida por hash criptográfico
      </p>
    </div>
  );
}
