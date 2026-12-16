import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminAuthView } from './components/admin/AdminAuthView';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { PublicPortal } from './components/public/PublicPortal';
import { SolutionPage } from './components/public/SolutionPage';
import {
  fetchPublicCategories,
  fetchPublicSolutions,
} from './services/api';
import type {
  AdminUser,
  Category,
  EcosystemIndicators,
  PortalTab,
  Solution,
} from './types/index';

type RouteState =
  | { view: 'public' }
  | { view: 'admin' }
  | { view: 'solution'; slug: string };

function parseRoute(pathname: string): RouteState {
  if (pathname.startsWith('/admin')) {
    return { view: 'admin' };
  }
  const match = pathname.match(/^\/solucoes\/([^/]+)\/?$/);
  if (match && match[1]) {
    return { view: 'solution', slug: decodeURIComponent(match[1]) };
  }
  return { view: 'public' };
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(() =>
    parseRoute(window.location.pathname)
  );
  const [portalTab, setPortalTab] = useState<PortalTab>('home');
  const [portalStatusFilter, setPortalStatusFilter] = useState<'all' | 'deploying'>('all');

  // Admin auth token & user kept strictly in React memory (never localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);

  const [solutions, setSolutions] = useState<Solution[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [indicators, setIndicators] = useState<EcosystemIndicators>({
    total: 0,
    automations: 0,
    systems: 0,
    apps: 0,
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

  const navigateTo = useCallback((nextRoute: RouteState) => {
    setRoute(nextRoute);
    const targetPath =
      nextRoute.view === 'admin'
        ? '/admin'
        : nextRoute.view === 'solution'
        ? `/solucoes/${encodeURIComponent(nextRoute.slug)}`
        : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const matchedSolution = useMemo(() => {
    if (route.view !== 'solution') return null;
    return solutions.find((s) => s.slug === route.slug) ?? null;
  }, [route, solutions]);

  if (route.view === 'admin') {
    if (!authToken || !adminUser) {
      return (
        <AdminAuthView
          onSuccess={(token, admin) => {
            setAuthToken(token);
            setAdminUser(admin);
          }}
          onBack={() => navigateTo({ view: 'public' })}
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
          navigateTo({ view: 'public' });
        }}
        onExitToPortal={() => navigateTo({ view: 'public' })}
        onDataChanged={loadPublicData}
      />
    );
  }

  if (route.view === 'solution') {
    return (
      <SolutionPage
        slug={route.slug}
        initialSolution={matchedSolution}
        allSolutions={solutions}
        onBack={(tab) => {
          if (tab) {
            setPortalTab(tab);
          } else if (portalTab === 'home') {
            if (
              matchedSolution?.category_slug === 'aplicativos' ||
              matchedSolution?.publication_type === 'android' ||
              Boolean(matchedSolution?.latest_apk)
            ) {
              setPortalTab('apps');
            } else {
              setPortalTab(
                matchedSolution?.category_slug === 'sistemas' ? 'systems' : 'automations'
              );
            }
          }
          setPortalStatusFilter('all');
          navigateTo({ view: 'public' });
        }}
        onSelectSolution={(sol) => navigateTo({ view: 'solution', slug: sol.slug })}
        onOpenAdmin={() => navigateTo({ view: 'admin' })}
        isAuthenticated={Boolean(authToken && adminUser)}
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
      onOpenAdmin={() => navigateTo({ view: 'admin' })}
      onOpenSolution={(sol) => navigateTo({ view: 'solution', slug: sol.slug })}
      isAuthenticated={Boolean(authToken && adminUser)}
      activeTab={portalTab}
      onChangeTab={(nextTab) => setPortalTab(nextTab)}
      initialStatusFilter={portalStatusFilter}
      onClearInitialStatusFilter={() => setPortalStatusFilter('all')}
    />
  );
}
