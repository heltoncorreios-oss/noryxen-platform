import { useCallback, useEffect, useState } from 'react';
import { AdminAuthView } from './components/admin/AdminAuthView';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { PublicPortal } from './components/public/PublicPortal';
import {
  fetchPublicCategories,
  fetchPublicSolutions,
} from './services/api';
import type {
  AdminUser,
  Category,
  EcosystemIndicators,
  Solution,
} from './types/index';

type ViewMode = 'public' | 'admin';

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    window.location.pathname.startsWith('/admin') ? 'admin' : 'public'
  );

  // Admin auth token & user kept strictly in React memory (never localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);

  const [solutions, setSolutions] = useState<Solution[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [indicators, setIndicators] = useState<EcosystemIndicators>({
    total: 0,
    automations: 0,
    systems: 0,
    deploying: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPublicData = useCallback(async () => {
    setError(null);
    try {
      const [solRes, catRes] = await Promise.all([
        fetchPublicSolutions(),
        fetchPublicCategories(),
      ]);
      setSolutions(solRes.solutions);
      setIndicators(solRes.indicators);
      setCategories(catRes.categories);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar o catálogo de soluções.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  // Sync SPA URL cleanly without full-page reloads
  const navigateTo = (mode: ViewMode) => {
    setViewMode(mode);
    const targetPath = mode === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      setViewMode(window.location.pathname.startsWith('/admin') ? 'admin' : 'public');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  if (viewMode === 'admin') {
    if (!authToken || !adminUser) {
      return (
        <AdminAuthView
          onSuccess={(token, admin) => {
            setAuthToken(token);
            setAdminUser(admin);
          }}
          onBack={() => navigateTo('public')}
        />
      );
    }

    return (
      <AdminDashboard
        token={authToken}
        admin={adminUser}
        onLogout={() => {
          setAuthToken(null);
          setAdminUser(null);
          navigateTo('public');
        }}
        onExitToPortal={() => navigateTo('public')}
        onDataChanged={loadPublicData}
      />
    );
  }

  return (
    <PublicPortal
      solutions={solutions}
      categories={categories}
      indicators={indicators}
      loading={loading}
      error={error}
      onRetry={loadPublicData}
      onOpenAdmin={() => navigateTo('admin')}
      isAuthenticated={Boolean(authToken && adminUser)}
    />
  );
}
