import { useTheme } from '../context/ThemeContext';

/**
 * Компактный двухпозиционный переключатель MONO / COLOR для верхнего заголовка.
 * Визуально подчинён существующей hairline-системе: без радиусов, без заливок,
 * только 1px рамка и инверсная активная позиция.
 */
export default function ThemeToggle({ className = '' }: { className?: string }) {
  const { mode, setMode } = useTheme();

  return (
    <div
      role="group"
      aria-label="Визуальная тема"
      className={`inline-flex h-9 items-center border border-line ${className}`}
    >
      {(['mono', 'color'] as const).map((option) => {
        const active = mode === option;
        return (
          <button
            key={option}
            type="button"
            onClick={() => setMode(option)}
            aria-pressed={active}
            title={option === 'mono' ? 'Монохромная тема' : 'Editorial Color'}
            className={`inline-flex h-full items-center gap-1.5 px-2 text-[9px] font-medium uppercase tracking-[0.16em] transition-colors duration-150 sm:px-2.5 ${
              active ? 'bg-ink text-bg' : 'text-ink-3 hover:text-ink-2'
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                option === 'color'
                  ? active
                    ? 'bg-[#10B981]'
                    : 'bg-[#10B981]/60'
                  : active
                    ? 'bg-bg'
                    : 'bg-ink-3'
              }`}
            />
            <span className="sm:hidden">{option === 'mono' ? 'M' : 'C'}</span>
            <span className="hidden sm:inline">{option === 'mono' ? 'mono' : 'color'}</span>
          </button>
        );
      })}
    </div>
  );
}
