import { Volume2, VolumeX } from 'lucide-react';
import { useAmbientAudio } from '../lib/audio';

interface AudioToggleProps {
  className?: string;
}

/**
 * Минималистичный переключатель фонового звука для верхней навигации.
 * Без автозапуска, без плавающих панелей и лишних подписей.
 */
export default function AudioToggle({ className = '' }: AudioToggleProps) {
  const { playing, toggle } = useAmbientAudio();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={playing}
      aria-label={playing ? 'Выключить фоновый звук' : 'Включить фоновый звук'}
      title={playing ? 'Выключить фоновый звук' : 'Включить фоновый звук'}
      className={`btn-icon relative ${className}`}
    >
      {playing ? <Volume2 size={16} /> : <VolumeX size={16} />}
      {playing && (
        <span
          aria-hidden="true"
          className="absolute right-1.5 top-1.5 h-1 w-1 rounded-full bg-accent"
        />
      )}
    </button>
  );
}
