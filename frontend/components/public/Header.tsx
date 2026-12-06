import { useState } from 'react';
import { Menu, Shield, X } from 'lucide-react';
import type { PortalTab } from '../../types/index';
import { NoryxenLogo } from '../common/NoryxenLogo';

interface HeaderProps {
  onOpenAdmin: () => void;
  isAuthenticated: boolean;
  activeTab: PortalTab | null;
  onSelectTab: (tab: PortalTab) => void;
}

const NAV_TABS: Array<{ id: PortalTab; label: string }> = [
  { id: 'home', label: 'Início' },
  { id: 'solutions', label: 'Soluções' },
  { id: 'automations', label: 'Automações' },
  { id: 'systems', label: 'Sistemas' },
];

export function Header({
  onOpenAdmin,
  isAuthenticated,
  activeTab,
  onSelectTab,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleTabClick = (tab: PortalTab) => {
    setMobileOpen(false);
    onSelectTab(tab);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B1220]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-3.5">
        {/* Zone 1: Brand wordmark only */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleTabClick('home');
          }}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg shrink-0"
          aria-label="NORYXEN — Página inicial"
        >
          <NoryxenLogo />
        </a>

        {/* Zone 2: Top window tabs (desktop) */}
        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-1.5"
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabClick(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative rounded-lg px-3.5 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                  isActive
                    ? 'bg-[#17243A] text-white'
                    : 'text-slate-300 hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 bottom-0.5 h-0.5 rounded-full bg-[#2563EB]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Admin action + Mobile toggle */}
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

      {/* Mobile quick window strip so users switch windows directly without scrolling or opening drawer */}
      <nav
        aria-label="Janelas rápidas"
        className="md:hidden border-t border-white/[0.06] bg-[#0F1829]/90 px-4 py-2 flex items-center gap-1.5 overflow-x-auto"
      >
        {NAV_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabClick(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/[0.08] bg-[#0B1220] px-6 py-4 space-y-3">
          <nav className="flex flex-col gap-1.5 text-sm font-medium text-slate-300">
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabClick(tab.id)}
                  className={`rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#17243A] text-white font-semibold'
                      : 'hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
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
