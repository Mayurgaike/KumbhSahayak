/**
 * Synthesized Emergency Siren using Web Audio API (works offline, zero audio file dependencies).
 */

let audioCtx = null;
let oscillator = null;
let gainNode = null;
let pulseTimer = null;
let isPlaying = false;

export function stopSiren() {
  isPlaying = false;
  if (pulseTimer) {
    clearInterval(pulseTimer);
    pulseTimer = null;
  }
  try {
    if (oscillator) {
      oscillator.stop();
      oscillator.disconnect();
    }
  } catch {
    // Ignore stop errors
  }
  try {
    if (gainNode) {
      gainNode.disconnect();
    }
  } catch {
    // Ignore disconnect errors
  }
  oscillator = null;
  gainNode = null;
}

export async function startSiren() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;

    if (isPlaying) return true;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }

    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }

    if (audioCtx.state !== 'running') {
      return false;
    }

    oscillator = audioCtx.createOscillator();
    gainNode = audioCtx.createGain();

    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(660, audioCtx.currentTime);
    gainNode.gain.setValueAtTime(0.18, audioCtx.currentTime);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    oscillator.start();

    let highTone = false;
    pulseTimer = setInterval(() => {
      if (!audioCtx || !oscillator) return;
      highTone = !highTone;
      const targetFreq = highTone ? 880 : 620;
      oscillator.frequency.setTargetAtTime(targetFreq, audioCtx.currentTime, 0.05);
    }, 450);

    isPlaying = true;
    return true;
  } catch {
    return false;
  }
}

export function playChimeOnce() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = audioCtx || new AudioContextClass();
    audioCtx = ctx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(784, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Ignore audio errors
  }
}
