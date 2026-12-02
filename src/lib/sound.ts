// src/lib/sound.ts

let audioCtx: AudioContext | null = null;
const scheduledTimeouts = new Set<ReturnType<typeof setTimeout>>();

const MIN_FREQUENCY = 60;
const MAX_FREQUENCY = 2000;
const MIN_DURATION = 0.02;
const MAX_DURATION = 2.0;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;

  try {
    if (!audioCtx) {
      const AudioContextCtor =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextCtor) return null;
      audioCtx = new AudioContextCtor();
    }

    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {
        // Autoplay policy may block resume until a user gesture occurs
      });
    }

    return audioCtx;
  } catch {
    return null;
  }
}

export const stopAllSounds = () => {
  scheduledTimeouts.forEach((id) => clearTimeout(id));
  scheduledTimeouts.clear();
};

export const playNote = (
  frequency: number,
  type: "sine" | "square" | "triangle" | "sawtooth" = "sine",
  duration = 0.1
) => {
  const ctx = getAudioContext();
  if (!ctx) return;

  const safeFreq = Number.isFinite(frequency)
    ? Math.min(MAX_FREQUENCY, Math.max(MIN_FREQUENCY, frequency))
    : 220;
  const safeDuration = Number.isFinite(duration)
    ? Math.min(MAX_DURATION, Math.max(MIN_DURATION, duration))
    : 0.1;

  try {
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(safeFreq, ctx.currentTime);

    gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + safeDuration);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start();
    oscillator.stop(ctx.currentTime + safeDuration);
  } catch {
    // Gracefully ignore Web Audio scheduling errors
  }
};

export const playCompareSound = (value: number) => {
  const safeVal = Number.isFinite(value) ? Math.min(200, Math.max(-20, value)) : 0;
  playNote(200 + safeVal * 6, "sine", 0.1);
};

export const playSwapSound = () => {
  playNote(150, "square", 0.15);
};

export const playSuccessSound = () => {
  stopAllSounds();
  playNote(400, "triangle", 0.2);

  const t1 = setTimeout(() => {
    scheduledTimeouts.delete(t1);
    playNote(500, "triangle", 0.2);
  }, 100);
  scheduledTimeouts.add(t1);

  const t2 = setTimeout(() => {
    scheduledTimeouts.delete(t2);
    playNote(600, "triangle", 0.4);
  }, 200);
  scheduledTimeouts.add(t2);
};

export const playErrorSound = () => {
  playNote(100, "sawtooth", 0.3);
};
