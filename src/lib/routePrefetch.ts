const prefetched = new Set<string>();

const ROUTE_LOADERS: Record<string, () => Promise<unknown>> = {
  '/': () => import('../pages/LandingPage'),
  '/login': () => import('../pages/AuthPage'),
  '/signup': () => import('../pages/AuthPage'),
  '/overview': () => import('../pages/OverviewPage'),
  '/projects': () => import('../pages/ProjectsPage'),
  '/tasks': () => import('../pages/TasksPage'),
  '/calendar': () => import('../pages/CalendarPage'),
  '/github': () => import('../pages/GitHubPage'),
  '/notes': () => import('../pages/NotesPage'),
  '/analytics': () => import('../pages/AnalyticsPage'),
  '/settings': () => import('../pages/SettingsPage'),
};

export function prefetchRoute(path: string): void {
  const basePath = path.split('?')[0];
  const normalized = basePath.startsWith('/projects/') ? '/projects' : basePath;
  if (prefetched.has(normalized)) return;

  const loader = ROUTE_LOADERS[normalized];
  if (!loader) return;

  prefetched.add(normalized);
  loader().catch(() => {
    prefetched.delete(normalized);
  });

  if (normalized === '/overview' || normalized === '/projects') {
    import('../components/layout/AppShell').catch(() => {});
  }
}
