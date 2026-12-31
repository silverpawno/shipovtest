import { lazy, Suspense, useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext';
import VectorLogo from './components/VectorLogo';

const LandingPage = lazy(() => import('./components/LandingPage'));
const Questionnaire = lazy(() => import('./components/Questionnaire'));
const Dashboard = lazy(() => import('./components/Dashboard'));
const AdminPanel = lazy(() => import('./components/AdminPanel'));

function PageFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-6">
      <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.22em] text-ink-3">
        <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-ink" />
        Загружаем…
      </div>
    </div>
  );
}

export default function App() {
  const { user, profile, loading } = useAuth();
  const [authedView, setAuthedView] = useState<'workspace' | 'home'>('workspace');

  // Скрытый служебный маршрут: не фигурирует в пользовательской навигации.
  const isAdminRoute =
    typeof window !== 'undefined' && /^\/admin\/?$/.test(window.location.pathname);

  useEffect(() => {
    if (user) setAuthedView('workspace');
  }, [user]);

  if (isAdminRoute) {
    return (
      <Suspense fallback={<PageFallback />}>
        <AdminPanel />
      </Suspense>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg px-6">
        <div className="flex flex-col items-center gap-5">
          <VectorLogo markSize={38} wordmarkClassName="text-[22px]" />
          <p className="text-[10px] uppercase tracking-[0.22em] text-ink-3">
            Загружаем профиль…
          </p>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={<PageFallback />}>
      {!user && <LandingPage />}
      {user && (!profile || !profile.profile_completed) && <Questionnaire />}
      {user &&
        profile &&
        profile.profile_completed &&
        (authedView === 'home' ? (
          <LandingPage
            isAuthenticated
            onOpenWorkspace={() => setAuthedView('workspace')}
          />
        ) : (
          <Dashboard onOpenHome={() => setAuthedView('home')} />
        ))}
    </Suspense>
  );
}
