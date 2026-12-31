import { useEffect, useMemo, useRef, useState } from 'react';
import { Command, CornerDownLeft, Search } from 'lucide-react';

export interface PaletteCommand {
  id: string;
  label: string;
  hint?: string;
  group: string;
  keywords?: string;
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  commands: PaletteCommand[];
}

/**
 * Command Palette (Cmd/Ctrl + K): мгновенный переход между вузами,
 * документами, тредами и быстрыми действиями.
 */
export default function CommandPalette({ open, onClose, commands }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [open]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return commands.slice(0, 40);
    return commands
      .filter((command) =>
        `${command.label} ${command.hint ?? ''} ${command.keywords ?? ''}`
          .toLowerCase()
          .includes(normalized)
      )
      .slice(0, 40);
  }, [commands, query]);

  useEffect(() => {
    if (activeIndex > filtered.length - 1) setActiveIndex(0);
  }, [filtered.length, activeIndex]);

  useEffect(() => {
    if (!open) return;

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((current) => (filtered.length ? (current + 1) % filtered.length : 0));
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((current) =>
          filtered.length ? (current - 1 + filtered.length) % filtered.length : 0
        );
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        const command = filtered[activeIndex];
        if (command) {
          command.action();
          onClose();
        }
      }
    };

    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, filtered, activeIndex, onClose]);

  if (!open) return null;

  let lastGroup = '';

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh]">
      <button
        type="button"
        aria-label="Закрыть палитру команд"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
        style={{ background: 'rgba(10, 10, 12, 0.82)' }}
        tabIndex={-1}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Командная палитра"
        className="panel animate-rise relative flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden bg-bg"
      >
        <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
          <Search size={15} className="shrink-0 text-ink-3" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            placeholder="Вуз, документ, тред или действие…"
            aria-label="Поиск команды"
            className="h-7 w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-3"
          />
          <kbd className="hidden items-center gap-1 border border-line px-1.5 py-0.5 text-[9px] uppercase tracking-[0.1em] text-ink-3 sm:inline-flex">
            esc
          </kbd>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto py-1.5">
          {filtered.length === 0 ? (
            <p className="px-4 py-8 text-center text-[11.5px] text-ink-3">
              Ничего не найдено. Попробуйте «TUM» или «экспорт».
            </p>
          ) : (
            filtered.map((command, index) => {
              const showGroup = command.group !== lastGroup;
              lastGroup = command.group;
              const active = index === activeIndex;

              return (
                <div key={command.id}>
                  {showGroup && (
                    <p className="px-4 pb-1 pt-3 text-[8.5px] font-medium uppercase tracking-[0.18em] text-ink-3">
                      {command.group}
                    </p>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => {
                      command.action();
                      onClose();
                    }}
                    className={`flex w-full items-center gap-3 px-4 py-2 text-left transition-colors ${
                      active ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] text-ink">{command.label}</span>
                      {command.hint && (
                        <span className="mt-0.5 block truncate text-[9.5px] uppercase tracking-[0.08em] text-ink-3">
                          {command.hint}
                        </span>
                      )}
                    </span>
                    {active && <CornerDownLeft size={12} className="shrink-0 text-ink-3" />}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center gap-3 border-t border-line px-4 py-2 text-[9px] uppercase tracking-[0.12em] text-ink-3">
          <span className="inline-flex items-center gap-1">
            <Command size={10} />
            K
          </span>
          <span>↑↓ навигация</span>
          <span>↵ открыть</span>
        </div>
      </div>
    </div>
  );
}
