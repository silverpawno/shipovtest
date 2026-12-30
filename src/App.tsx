import { lazy, Suspense } from 'react';
import { Compass } from 'lucide-react';
import { useAuth } from './context/AuthContext';

const LandingPage = lazy(() => import('./components/LandingPage'));
const Questionnaire = lazy(() => import('./components/Questionnaire'));
const Dashboard = lazy(() => import('./components/Dashboard'));

function PageFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-6">
      <div className="flex items-center gap-3 text-[12px] text-ink-3">
        <Compass size={15} className="animate-spin-slow text-accent" />
        Загружаем…
      </div>
    </div>
  );
}

export default function App() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg px-6">
        <div className="flex flex-col items-center gap-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-[12px] border border-line bg-surface text-accent">
            <Compass size={20} className="animate-spin-slow" />
          </div>
          <div className="text-center">
            <p className="text-[13px] font-medium text-ink">EduCompass</p>
            <p className="mt-1 text-[12px] text-ink-3">Загружаем профиль…</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={<PageFallback />}>
      {!user && <LandingPage />}
      {user && (!profile || !profile.profile_completed) && <Questionnaire />}
      {user && profile && profile.profile_completed && <Dashboard />}
    </Suspense>
  );
}
