import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

/**
 * Двойная визуальная система VECTOR.
 *
 * MONO — подписная бруталистско-редакционная тема (по умолчанию).
 * COLOR — «Editorial Color»: та же сетка и типографика, но семантические
 * акценты включаются только там, где цвет несёт смысл (Запас / Цель / Мечта).
 *
 * Выбор хранится в localStorage и проставляется атрибутом data-theme на <html>,
 * поэтому все компоненты продолжают работать через CSS-переменные.
 */

export type ThemeMode = 'mono' | 'color';

const STORAGE_KEY = 'vector-theme';

interface ThemeContextValue {
  mode: ThemeMode;
  isColor: boolean;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function readStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'mono';
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'color' ? 'color' : 'mono';
  } catch {
    return 'mono';
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(readStoredTheme);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.dataset.theme = mode;
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Приватный режим может запрещать запись — тема всё равно применится на сессию.
    }
  }, [mode]);

  const setMode = useCallback((next: ThemeMode) => setModeState(next), []);

  const toggle = useCallback(
    () => setModeState((current) => (current === 'mono' ? 'color' : 'mono')),
    []
  );

  const value = useMemo<ThemeContextValue>(
    () => ({ mode, isColor: mode === 'color', setMode, toggle }),
    [mode, setMode, toggle]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}

/** Быстрое чтение темы вне React (для canvas-экспорта и 3D-сцены). */
export function getThemeMode(): ThemeMode {
  if (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'color') {
    return 'color';
  }
  return readStoredTheme();
}
