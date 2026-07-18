// voices.js — synthesized drum voice definitions. One function per voice;
// each schedules an ephemeral Web Audio node graph (oscillators, noise
// buffers, filters, gain envelopes) at an exact audio time, then lets the
// nodes be garbage-collected. No samples, no persistent voices. Extensible
// to 6 voices via the exported voices map.
// Exports: kick, snare, hat, click, voices

/**
 * Build a mono white-noise AudioBuffer of the given duration. Each hit gets
 * a fresh short buffer; the nodes playing it are ephemeral and GC'd.
 * @param {AudioContext} ctx
 * @param {number} duration - seconds
 * @returns {AudioBuffer}
 */
function noiseBuffer(ctx, duration) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/**
 * Kick — sine oscillator with fast pitch drop plus a gain envelope.
 * @param {AudioContext} ctx
 * @param {AudioNode} destination - master gain to connect into
 * @param {number} time - audio-clock time to schedule the hit
 */
export function kick(ctx, destination, time) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, time);
  osc.frequency.exponentialRampToValueAtTime(40, time + 0.12);
  gain.gain.setValueAtTime(1, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
  osc.connect(gain).connect(destination);
  osc.start(time);
  osc.stop(time + 0.32);
}

/**
 * Snare — filtered noise burst layered with a short tonal body.
 * @param {AudioContext} ctx
 * @param {AudioNode} destination
 * @param {number} time
 */
export function snare(ctx, destination, time) {
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer(ctx, 0.2);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800;
  filter.Q.value = 0.8;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.8, time);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
  noise.connect(filter).connect(noiseGain).connect(destination);
  noise.start(time);
  noise.stop(time + 0.2);

  const body = ctx.createOscillator();
  body.type = 'triangle';
  body.frequency.setValueAtTime(180, time);
  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(0.5, time);
  bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
  body.connect(bodyGain).connect(destination);
  body.start(time);
  body.stop(time + 0.12);
}

/**
 * Hat — highpassed noise/square metallic burst with a very short decay.
 * @param {AudioContext} ctx
 * @param {AudioNode} destination
 * @param {number} time
 */
export function hat(ctx, destination, time) {
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer(ctx, 0.06);
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 7000;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.4, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
  noise.connect(filter).connect(gain).connect(destination);
  noise.start(time);
  noise.stop(time + 0.06);
}

/**
 * Click — very short filtered impulse; a dry metronome-like tick.
 * @param {AudioContext} ctx
 * @param {AudioNode} destination
 * @param {number} time
 */
export function click(ctx, destination, time) {
  const osc = ctx.createOscillator();
  osc.type = 'square';
  osc.frequency.setValueAtTime(2200, time);
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 1500;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.5, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.03);
  osc.connect(filter).connect(gain).connect(destination);
  osc.start(time);
  osc.stop(time + 0.04);
}

/** Voice name -> synth function map used by engine.trigger(). */
export const voices = { kick, snare, hat, click };
