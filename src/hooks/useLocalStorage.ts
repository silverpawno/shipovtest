import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Типизированный localStorage-state с синхронизацией между вкладками.
 * Используется для витрины документов, тредов сообщества, заметок и стрика —
 * эти данные не требуют серверной миграции, но должны переживать перезагрузку.
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((previous: T) => T)) => void, () => void] {
  const initialRef = useRef(initialValue);

  const read = useCallback((): T => {
    if (typeof window === 'undefined') return initialRef.current;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return initialRef.current;
      return JSON.parse(raw) as T;
    } catch {
      return initialRef.current;
    }
  }, [key]);

  const [value, setValue] = useState<T>(read);
  const valueRef = useRef(value);
  valueRef.current = value;

  const write = useCallback(
    (next: T | ((previous: T) => T)) => {
      const resolved =
        typeof next === 'function' ? (next as (previous: T) => T)(valueRef.current) : next;
      valueRef.current = resolved;
      setValue(resolved);
      try {
        window.localStorage.setItem(key, JSON.stringify(resolved));
      } catch {
        // Квота или приватный режим — состояние останется в памяти.
      }
      // Мгновенная синхронизация соседних компонентов в этой же вкладке.
      window.dispatchEvent(new CustomEvent('vector-local-storage', { detail: key }));
    },
    [key]
  );

  const reset = useCallback(() => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
    valueRef.current = initialRef.current;
    setValue(initialRef.current);
    window.dispatchEvent(new CustomEvent('vector-local-storage', { detail: key }));
  }, [key]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleSync = (event: Event) => {
      if (event instanceof StorageEvent && event.key !== key) return;
      if (
        event instanceof CustomEvent &&
        typeof event.detail === 'string' &&
        event.detail !== key
      ) {
        return;
      }
      const next = read();
      valueRef.current = next;
      setValue(next);
    };
    window.addEventListener('storage', handleSync);
    window.addEventListener('vector-local-storage', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('vector-local-storage', handleSync);
    };
  }, [key, read]);

  return [value, write, reset];
}
