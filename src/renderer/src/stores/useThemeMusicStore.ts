import { create } from 'zustand';
import { GameItem } from '../../../preload/index.d';
import { getCoverUrl } from '../utils/media';

interface ThemeMusicStore {
  currentTrackGameId: string | null;
  currentTrackTitle: string | null;
  isPlaying: boolean;
  volume: number; // 0.0 a 1.0 (20% por defecto)
  isMuted: boolean;
  isEnabled: boolean; // Música temática activa

  // Acciones
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  setMuted: (muted: boolean) => void;
  setIsEnabled: (enabled: boolean) => void;

  playGameMusic: (game: GameItem, options?: { debounceMs?: number; immediate?: boolean }) => void;
  cancelPendingHover: (gameId?: string) => void;
  stopGameMusic: (options?: { immediate?: boolean }) => void;
  stopAllMusic: (options?: { immediate?: boolean }) => void;
  previewTrack: (urlOrPath: string, title?: string) => void;
}

// Valores iniciales guardados en localStorage
const getSavedVolume = (): number => {
  try {
    const val = localStorage.getItem('nexus_music_volume');
    if (val !== null) {
      const parsed = parseFloat(val);
      if (!isNaN(parsed) && parsed >= 0 && parsed <= 1) return parsed;
    }
  } catch {}
  return 0.20; // 20% recomendado en el roadmap
};

const getSavedMuted = (): boolean => {
  try {
    return localStorage.getItem('nexus_music_muted') === 'true';
  } catch {}
  return false;
};

const getSavedEnabled = (): boolean => {
  try {
    const val = localStorage.getItem('nexus_music_enabled');
    if (val !== null) return val === 'true';
  } catch {}
  return true;
};

// Instancia de audio dedicada
const gameAudio = new Audio();
gameAudio.loop = true;
gameAudio.preload = 'auto';

let gameFadeInterval: any = null;
let pendingHoverTimer: any = null;
let hoveredGameId: string | null = null;

function fadeElement(
  audioEl: HTMLAudioElement,
  targetVolume: number,
  durationMs: number,
  onComplete?: () => void
): void {
  if (gameFadeInterval) {
    clearInterval(gameFadeInterval);
    gameFadeInterval = null;
  }

  const startVol = audioEl.volume;
  const startTime = Date.now();
  const clampedTarget = Math.max(0, Math.min(1, targetVolume));

  gameFadeInterval = setInterval(() => {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    const newVol = startVol + (clampedTarget - startVol) * progress;

    try {
      audioEl.volume = Math.max(0, Math.min(1, newVol));
    } catch {}

    if (progress >= 1) {
      clearInterval(gameFadeInterval);
      gameFadeInterval = null;
      try {
        audioEl.volume = clampedTarget;
        if (clampedTarget <= 0.001) {
          audioEl.pause();
        }
      } catch {}
      onComplete?.();
    }
  }, 25);
}

export const useThemeMusicStore = create<ThemeMusicStore>((set, get) => ({
  currentTrackGameId: null,
  currentTrackTitle: null,
  isPlaying: false,
  volume: getSavedVolume(),
  isMuted: getSavedMuted(),
  isEnabled: getSavedEnabled(),

  setVolume: (volume: number) => {
    const clamped = Math.max(0, Math.min(1, volume));
    try {
      localStorage.setItem('nexus_music_volume', clamped.toString());
    } catch {}
    set({ volume: clamped });

    if (!get().isMuted && get().isPlaying) {
      fadeElement(gameAudio, clamped, 200);
    }
  },

  setMuted: (muted: boolean) => {
    try {
      localStorage.setItem('nexus_music_muted', muted.toString());
    } catch {}
    gameAudio.muted = muted;
    set({ isMuted: muted, isPlaying: !muted && !gameAudio.paused && Boolean(get().currentTrackGameId) });
  },

  toggleMute: () => {
    const newMuted = !get().isMuted;
    get().setMuted(newMuted);
  },

  setIsEnabled: (enabled: boolean) => {
    try {
      localStorage.setItem('nexus_music_enabled', enabled.toString());
    } catch {}
    set({ isEnabled: enabled });
    if (!enabled) {
      get().stopGameMusic({ immediate: true });
    }
  },

  playGameMusic: (game: GameItem, options?: { debounceMs?: number; immediate?: boolean }) => {
    const state = get();
    if (!state.isEnabled) return;

    hoveredGameId = game.id;

    // Si el juego no tiene música temática asignada, no cancelamos la pista actual de fondo
    if (!game.music_path) {
      if (pendingHoverTimer) {
        clearTimeout(pendingHoverTimer);
        pendingHoverTimer = null;
      }
      return;
    }

    // Si ya está sonando este mismo juego, no reiniciar
    if (state.currentTrackGameId === game.id && state.isPlaying && !gameAudio.paused) {
      if (pendingHoverTimer) {
        clearTimeout(pendingHoverTimer);
        pendingHoverTimer = null;
      }
      return;
    }

    const startPlayGame = () => {
      if (hoveredGameId !== game.id && !options?.immediate) {
        return;
      }

      const mediaUrl = getCoverUrl(game.music_path);
      if (!mediaUrl) return;

      fadeElement(gameAudio, 0, 250, () => {
        try {
          gameAudio.src = mediaUrl;
          gameAudio.currentTime = 0;
          gameAudio.volume = 0;
          gameAudio.muted = get().isMuted;
          const playPromise = gameAudio.play();
          if (playPromise !== undefined) {
            playPromise.then(() => {
              set({
                currentTrackGameId: game.id,
                currentTrackTitle: game.title,
                isPlaying: !get().isMuted
              });
              fadeElement(gameAudio, get().volume, 700);
            }).catch((err) => {
              console.warn('[ThemeMusic] Play error:', err);
            });
          }
        } catch (e) {
          console.warn('[ThemeMusic] Audio start error:', e);
        }
      });
    };

    if (options?.immediate) {
      if (pendingHoverTimer) {
        clearTimeout(pendingHoverTimer);
        pendingHoverTimer = null;
      }
      startPlayGame();
    } else {
      if (pendingHoverTimer) {
        clearTimeout(pendingHoverTimer);
      }
      const debounceDelay = options?.debounceMs ?? 1500;
      pendingHoverTimer = setTimeout(() => {
        pendingHoverTimer = null;
        startPlayGame();
      }, debounceDelay);
    }
  },

  // Cancela únicamente el temporizador pendiente de hover sin detener la música que ya esté sonando
  cancelPendingHover: (gameId?: string) => {
    if (pendingHoverTimer) {
      if (!gameId || hoveredGameId === gameId) {
        clearTimeout(pendingHoverTimer);
        pendingHoverTimer = null;
        hoveredGameId = null;
      }
    }
  },

  stopGameMusic: (options?: { immediate?: boolean }) => {
    hoveredGameId = null;
    if (pendingHoverTimer) {
      clearTimeout(pendingHoverTimer);
      pendingHoverTimer = null;
    }

    const onGameStopped = () => {
      set({ currentTrackGameId: null, currentTrackTitle: null, isPlaying: false });
    };

    if (options?.immediate) {
      if (gameFadeInterval) clearInterval(gameFadeInterval);
      try {
        gameAudio.pause();
        gameAudio.currentTime = 0;
        gameAudio.volume = 0;
      } catch {}
      onGameStopped();
    } else {
      fadeElement(gameAudio, 0, 400, onGameStopped);
    }
  },

  stopAllMusic: (options?: { immediate?: boolean }) => {
    get().stopGameMusic(options);
  },

  previewTrack: (urlOrPath: string, title?: string) => {
    if (!urlOrPath) return;
    const state = get();
    const mediaUrl = getCoverUrl(urlOrPath);
    if (!mediaUrl) return;

    if (pendingHoverTimer) {
      clearTimeout(pendingHoverTimer);
      pendingHoverTimer = null;
    }

    fadeElement(gameAudio, 0, 200, () => {
      try {
        gameAudio.src = mediaUrl;
        gameAudio.currentTime = 0;
        gameAudio.volume = 0;
        gameAudio.muted = state.isMuted;
        const playPromise = gameAudio.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              set({
                currentTrackGameId: 'preview',
                currentTrackTitle: title || 'Vista previa de audio',
                isPlaying: !state.isMuted
              });
              fadeElement(gameAudio, state.volume, 500);
            })
            .catch((err) => console.warn('[ThemeMusic] Preview error:', err));
        }
      } catch (err) {
        console.warn('[ThemeMusic] Preview audio failed:', err);
      }
    });
  }
}));
