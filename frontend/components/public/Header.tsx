import { useState } from 'react';
import { Menu, Shield, X } from 'lucide-react';
import { NoryxenLogo } from '../common/NoryxenLogo';

interface HeaderProps {
  onOpenAdmin: () => void;
  isAuthenticated: boolean;
  onNavigateHome?: () => void;
  onSelectCategory?: (slug: string, sectionId?: string) => void;
}

export function Header({
  onOpenAdmin,
  isAuthenticated,
  onNavigateHome,
  onSelectCategory,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (sectionId: string, categorySlug?: string) => {
    setMobileOpen(false);
    if (onSelectCategory) {
      onSelectCategory(categorySlug ?? 'all', sectionId);
    }
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B1220]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
        {/* Zone 1: Brand wordmark only */}
        <a
          href="/"
          onClick={(e) => {
            if (onNavigateHome) {
              e.preventDefault();
              setMobileOpen(false);
              onNavigateHome();
            }
          }}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg"
          aria-label="NORYXEN — Página inicial"
        >
          <NoryxenLogo />
        </a>

        {/* Zone 2: 4 single-line navigation links */}
        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
        >
          <a
            href="#solucoes"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('solucoes', 'all');
            }}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-white hover:underline underline-offset-8 decoration-[#2563EB]"
          >
            Soluções
          </a>
          <a
            href="#solucoes"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('solucoes', 'automacoes');
            }}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-white hover:underline underline-offset-8 decoration-[#2563EB]"
          >
            Automações
          </a>
          <a
            href="#solucoes"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('solucoes', 'sistemas');
            }}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-white hover:underline underline-offset-8 decoration-[#2563EB]"
          >
            Sistemas
          </a>
          <a
            href="#instaladores"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('instaladores');
            }}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-white hover:underline underline-offset-8 decoration-[#2563EB]"
          >
            Instaladores
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenAdmin}
            className="hidden md:inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isAuthenticated ? 'Painel Admin' : 'Administração'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#17243A] text-slate-200 hover:text-white cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/[0.08] bg-[#0B1220] px-6 py-4 space-y-3">
          <nav className="flex flex-col gap-2 text-sm font-medium text-slate-300">
            <button
              type="button"
              onClick={() => handleNavClick('solucoes', 'all')}
              className="text-left py-2 hover:text-white cursor-pointer"
            >
              Soluções
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('solucoes', 'automacoes')}
              className="text-left py-2 hover:text-white cursor-pointer"
            >
              Automações
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('solucoes', 'sistemas')}
              className="text-left py-2 hover:text-white cursor-pointer"
            >
              Sistemas
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('instaladores')}
              className="text-left py-2 hover:text-white cursor-pointer"
            >
              Instaladores
            </button>
          </nav>
          <div className="pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAdmin();
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
            >
              <Shield className="w-4 h-4" aria-hidden="true" />
              <span>{isAuthenticated ? 'Painel Admin' : 'Administração'}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
