import { useSyncExternalStore } from 'react';

/**
 * Тихий фоновый звук.
 *
 * Autoplay строго выключен: элемент создаётся лениво и запускается только
 * по явному жесту пользователя. Синглтон сохраняет состояние между
 * переходами между лендингом и кабинетом.
 */

const TRACK_SRC = '/audio/bruh.mp3?v=2';
const TARGET_VOLUME = 0.32;

let audio: HTMLAudioElement | null = null;
let isAudioPlaying = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function getAudioElement(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;

  if (!audio) {
    audio = new Audio(TRACK_SRC);
    audio.loop = true;
    audio.preload = 'none';
    audio.volume = TARGET_VOLUME;
    audio.addEventListener('play', () => {
      isAudioPlaying = true;
      emit();
    });
    audio.addEventListener('pause', () => {
      isAudioPlaying = false;
      emit();
    });
    audio.addEventListener('error', () => {
      isAudioPlaying = false;
      emit();
    });
  }

  return audio;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return isAudioPlaying;
}

export function useAmbientAudio() {
  const playing = useSyncExternalStore(subscribe, getSnapshot, () => false);

  const toggle = async () => {
    const element = getAudioElement();
    if (!element) return;

    if (isAudioPlaying) {
      element.pause();
      return;
    }

    element.preload = 'auto';
    element.volume = TARGET_VOLUME;

    try {
      await element.play();
    } catch {
      // Браузер может отклонить воспроизведение — оставляем переключатель выключенным.
      isAudioPlaying = false;
      emit();
    }
  };

  return { playing, toggle };
}
