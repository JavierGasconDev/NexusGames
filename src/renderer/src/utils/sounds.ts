/**
 * Utilidad de efectos de sonido UI para Nexus Launcher.
 * Genera los sonidos proceduralmente via Web Audio API — sin archivos externos.
 * Inspirados en la estética de PS5 / Nintendo Switch.
 */

type SoundId = 'hover' | 'select' | 'back' | 'launch' | 'success' | 'error' | 'tab' | 'toggle';

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let enabled = true;
let volume = 0.5;

/** Inicializa el contexto de audio (debe llamarse tras un gesto del usuario) */
function getCtx(): AudioContext {
  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new AudioContext();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = volume;
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function getMaster(): GainNode {
  getCtx();
  return masterGain!;
}

function playTone(opts: {
  type?: OscillatorType;
  freq: number;
  endFreq?: number;
  duration: number;
  gainStart?: number;
  gainEnd?: number;
  delay?: number;
}): void {
  if (!enabled) return;
  try {
    const ctx = getCtx();
    const gain = ctx.createGain();
    gain.connect(getMaster());

    const osc = ctx.createOscillator();
    osc.type = opts.type || 'sine';
    osc.connect(gain);

    const start = ctx.currentTime + (opts.delay || 0);
    const end = start + opts.duration;
    const gs = opts.gainStart ?? 0.4;
    const ge = opts.gainEnd ?? 0;

    osc.frequency.setValueAtTime(opts.freq, start);
    if (opts.endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(opts.endFreq, end);
    }
    gain.gain.setValueAtTime(gs, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(ge, 0.0001), end);

    osc.start(start);
    osc.stop(end);
  } catch {}
}

const SOUNDS: Record<SoundId, () => void> = {
  /** Hover suave — tono breve y sutil tipo PS5 */
  hover: () => {
    playTone({ type: 'sine', freq: 880, endFreq: 1000, duration: 0.06, gainStart: 0.07, gainEnd: 0 });
  },

  /** Selección / clic confirmado */
  select: () => {
    playTone({ type: 'sine', freq: 740, endFreq: 1200, duration: 0.08, gainStart: 0.18, gainEnd: 0 });
    playTone({ type: 'sine', freq: 1200, duration: 0.12, gainStart: 0.1, gainEnd: 0, delay: 0.06 });
  },

  /** Volver / cancelar */
  back: () => {
    playTone({ type: 'sine', freq: 600, endFreq: 350, duration: 0.1, gainStart: 0.15, gainEnd: 0 });
  },

  /** Lanzar juego — más épico */
  launch: () => {
    playTone({ type: 'sine', freq: 440, endFreq: 880, duration: 0.12, gainStart: 0.2, gainEnd: 0.05 });
    playTone({ type: 'triangle', freq: 880, endFreq: 1760, duration: 0.18, gainStart: 0.15, gainEnd: 0, delay: 0.1 });
    playTone({ type: 'sine', freq: 1760, duration: 0.25, gainStart: 0.12, gainEnd: 0, delay: 0.22 });
  },

  /** Operación completada con éxito */
  success: () => {
    playTone({ type: 'sine', freq: 523, duration: 0.1, gainStart: 0.18, gainEnd: 0.05 });
    playTone({ type: 'sine', freq: 659, duration: 0.1, gainStart: 0.18, gainEnd: 0.05, delay: 0.1 });
    playTone({ type: 'sine', freq: 784, duration: 0.18, gainStart: 0.18, gainEnd: 0, delay: 0.2 });
  },

  /** Error */
  error: () => {
    playTone({ type: 'sawtooth', freq: 300, endFreq: 150, duration: 0.15, gainStart: 0.2, gainEnd: 0 });
    playTone({ type: 'sawtooth', freq: 250, endFreq: 120, duration: 0.15, gainStart: 0.15, gainEnd: 0, delay: 0.12 });
  },

  /** Cambiar pestaña / sección */
  tab: () => {
    playTone({ type: 'sine', freq: 660, endFreq: 820, duration: 0.07, gainStart: 0.12, gainEnd: 0 });
  },

  /** Toggle (favorito, estado...) */
  toggle: () => {
    playTone({ type: 'triangle', freq: 800, endFreq: 1000, duration: 0.08, gainStart: 0.14, gainEnd: 0 });
  }
};

/** Reproduce un efecto de sonido UI */
export function playSound(id: SoundId): void {
  if (!enabled) return;
  SOUNDS[id]?.();
}

/** Activa / desactiva todos los sonidos */
export function setSoundEnabled(val: boolean): void {
  enabled = val;
  if (typeof window !== 'undefined') {
    localStorage.setItem('nexus_sfx_enabled', String(val));
  }
}

/** Cambia el volumen master (0-1) */
export function setSoundVolume(val: number): void {
  volume = Math.max(0, Math.min(1, val));
  if (masterGain) masterGain.gain.value = volume;
  if (typeof window !== 'undefined') {
    localStorage.setItem('nexus_sfx_volume', String(volume));
  }
}

export function isSoundEnabled(): boolean { return enabled; }
export function getSoundVolume(): number { return volume; }

/** Cargar preferencias de sonido almacenadas */
export function loadSoundPreferences(): void {
  if (typeof window === 'undefined') return;
  const storedEnabled = localStorage.getItem('nexus_sfx_enabled');
  const storedVolume = localStorage.getItem('nexus_sfx_volume');
  if (storedEnabled !== null) enabled = storedEnabled === 'true';
  if (storedVolume !== null) volume = parseFloat(storedVolume) || 0.5;
}

