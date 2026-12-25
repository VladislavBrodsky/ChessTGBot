export type ChessAudioCue = "move" | "capture" | "error" | "checkmate";

/**
 * Opt-in Web Audio API tactile wooden chess synthesizer.
 * Zero audio asset downloads; call only after explicit user opt-in.
 */
export function playChessAudio(cue: ChessAudioCue): void {
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const triggerWoodClick = (
      startFreq: number,
      endFreq: number,
      dur: number,
      gainPeak: number,
      noiseFreq: number,
      noiseGainPeak: number,
    ) => {
      // Resonant wooden body thock
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      oscGain.gain.setValueAtTime(gainPeak, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.008);
      osc.connect(oscGain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.012);

      // Brief filtered noise impulse for tactile piece-on-wood contact
      const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * 0.018));
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(noiseFreq, now);
      filter.Q.setValueAtTime(1.8, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(noiseGainPeak, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

      noise.connect(filter).connect(noiseGain).connect(ctx.destination);
      noise.start(now);
    };

    if (cue === "move") {
      triggerWoodClick(190, 68, 0.055, 0.2, 900, 0.14);
    } else if (cue === "capture") {
      triggerWoodClick(260, 82, 0.048, 0.24, 1450, 0.22);
    } else if (cue === "error") {
      [0, 0.085].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + offset;
        osc.type = "sine";
        osc.frequency.setValueAtTime(135, t);
        osc.frequency.linearRampToValueAtTime(96, t + 0.065);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.072);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.08);
      });
    } else {
      // Rising Grandmaster C-major triad + octave chime on checkmate
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.055;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(idx === 3 ? 0.085 : 0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 700);
  } catch {
    // Audio synthesis is strictly progressive enhancement.
  }
}
