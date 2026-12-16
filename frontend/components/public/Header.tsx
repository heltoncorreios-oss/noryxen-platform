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
  { id: 'automations', label: 'Automações' },
  { id: 'systems', label: 'Sistemas' },
  { id: 'apps', label: 'Aplicativos' },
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
    <header className="sticky top-0 z-40 border-b border-[#263449] bg-[#0B1220]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-2.5">
        {/* Zone 1: Brand logo (preserved untouched) */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleTabClick('home');
          }}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-xl shrink-0"
          aria-label="NORYXEN — Página inicial"
        >
          <NoryxenLogo />
        </a>

        {/* Zone 2: Top window tabs (desktop) */}
        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-2"
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabClick(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                  isActive
                    ? 'bg-[#131F32] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:bg-[#101A2B] hover:text-[#F8FAFC]'
                }`}
              >
                <span>{tab.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3.5 bottom-0.5 h-[2px] rounded-full bg-[#3B82F6]"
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
            className="hidden md:inline-flex items-center gap-2 rounded-xl border border-[#3B82F6]/40 bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-4 py-2 text-xs font-semibold text-[#F8FAFC] shadow-[0_8px_20px_-10px_rgba(37,99,235,0.75)] transition-all duration-150 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isAuthenticated ? 'Painel Admin' : 'Administração'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#263449] bg-[#131F32] text-[#F8FAFC] hover:bg-[#192943] cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile quick window strip */}
      <nav
        aria-label="Janelas rápidas"
        className="md:hidden border-t border-[#263449] bg-[#101A2B] px-4 py-1.5 flex items-center gap-1.5 overflow-x-auto"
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
                  ? 'bg-[#2563EB] text-[#F8FAFC]'
                  : 'text-[#94A3B8] hover:bg-[#131F32] hover:text-[#F8FAFC]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#263449] bg-[#0B1220] px-6 py-4 space-y-3">
          <nav className="flex flex-col gap-1.5 text-sm font-medium text-[#94A3B8]">
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabClick(tab.id)}
                  className={`rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#131F32] text-[#F8FAFC] font-semibold border border-[#263449]'
                      : 'hover:bg-[#101A2B] hover:text-[#F8FAFC]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
          <div className="pt-2 border-t border-[#263449]">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAdmin();
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#3B82F6]/40 bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-4 py-2.5 text-sm font-semibold text-[#F8FAFC] hover:brightness-110 cursor-pointer"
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
