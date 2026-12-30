import { useEffect, useState, type FormEvent } from 'react';
import { ArrowUpRight, Mail, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Modal from './ui/Modal';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  initialMode?: 'signin' | 'signup';
}

export default function AuthModal({ open, onClose, initialMode = 'signup' }: AuthModalProps) {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
    }
  }, [open, initialMode]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (mode === 'signup' && !acceptedTerms) {
      setError('Необходимо принять правила и условия пользовательского соглашения');
      return;
    }

    setError(null);
    setLoading(true);

    const result =
      mode === 'signup' ? await signUp(email, password) : await signIn(email, password);

    setLoading(false);

    if (result.error) {
      setError(result.error);
    } else {
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'signup' ? 'Создать аккаунт' : 'С возвращением'}
      description={
        mode === 'signup'
          ? 'Один профиль — чтобы подобрать вузы и не потерять дедлайны.'
          : 'Войдите, чтобы продолжить работу с подбором и заявками.'
      }
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="auth-email" className="label">
            Электронная почта
          </label>
          <div className="relative">
            <Mail
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3"
            />
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              className="field pl-10"
            />
          </div>
        </div>

        <div>
          <label htmlFor="auth-password" className="label">
            Пароль
          </label>
          <div className="relative">
            <Lock
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3"
            />
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Минимум 6 символов"
              className="field pl-10"
            />
          </div>
        </div>

        {mode === 'signup' && (
          <div className="flex items-start gap-2.5 pt-1">
            <input
              id="auth-terms"
              type="checkbox"
              checked={acceptedTerms}
              onChange={(event) => setAcceptedTerms(event.target.checked)}
              className="mt-0.5 h-4 w-4 cursor-pointer rounded border-line bg-transparent accent-[var(--accent)]"
            />
            <label
              htmlFor="auth-terms"
              className="cursor-pointer select-none text-[11.5px] leading-relaxed text-ink-3"
            >
              Я согласен с{' '}
              <span className="text-ink-2 underline decoration-line underline-offset-2">
                правилами пользования
              </span>{' '}
              и{' '}
              <span className="text-ink-2 underline decoration-line underline-offset-2">
                политикой конфиденциальности
              </span>
            </label>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-[10px] border border-[rgba(226,146,146,0.22)] bg-[rgba(226,146,146,0.07)] px-3 py-2.5 text-[11.5px] leading-relaxed text-danger">
            <ShieldCheck size={15} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || (mode === 'signup' && !acceptedTerms)}
          className="btn-primary mt-2 w-full"
        >
          {loading ? 'Подождите…' : mode === 'signup' ? 'Создать аккаунт' : 'Войти'}
          {!loading && <ArrowUpRight size={15} />}
        </button>
      </form>

      <div className="mt-5 border-t border-line pt-4 text-center text-[11.5px] text-ink-3">
        {mode === 'signup' ? (
          <>
            Уже есть аккаунт?{' '}
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className="font-medium text-ink transition-colors hover:text-accent"
            >
              Войти
            </button>
          </>
        ) : (
          <>
            Нет аккаунта?{' '}
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className="font-medium text-ink transition-colors hover:text-accent"
            >
              Зарегистрироваться
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}
