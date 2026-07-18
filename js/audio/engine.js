// engine.js — AudioContext lifecycle and hit routing. This is the ONLY
// module in the codebase that constructs an AudioContext; construction is
// gated on a user gesture (init() is called from the first play interaction
// by ui/controls.js). Owns the master gain and routes trigger() calls to the
// voice synths in voices.js.
// Exports: init, resume, trigger, getCurrentTime

import { voices } from './voices.js';

/** Module-level singletons — created once by init(), never rebuilt. */
let audioCtx = null;
let masterGain = null;

/**
 * Create the AudioContext and master gain. Must be called from a user
 * gesture handler. Idempotent — subsequent calls are no-ops.
 */
export function init() {
  if (audioCtx) return;
  audioCtx = window.AudioContext
    ? new AudioContext()
    : new webkitAudioContext();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.9;
  masterGain.connect(audioCtx.destination);
}

/**
 * Resume the AudioContext if it is suspended (e.g. after tab backgrounding).
 * @returns {Promise<void>}
 */
export function resume() {
  if (audioCtx && audioCtx.state === 'suspended') {
    return audioCtx.resume();
  }
  return Promise.resolve();
}

/**
 * Schedule one drum hit at an exact audio-clock time by delegating to the
 * named voice synth. Mute is applied here at trigger time (skip / zero gain)
 * so muted tracks keep phasing visibly without sounding.
 * @param {string} voiceName - 'kick' | 'snare' | 'hat' | 'click'
 * @param {number} time - AudioContext time in seconds to schedule the hit
 * @param {boolean} muted - if true, the hit is silent
 */
export function trigger(voiceName, time, muted) {
  if (!audioCtx || muted) return;
  const voice = voices[voiceName];
  if (voice) voice(audioCtx, masterGain, time);
}

/**
 * @returns {number} audioCtx.currentTime, or 0 if not yet initialized
 */
export function getCurrentTime() {
  return audioCtx ? audioCtx.currentTime : 0;
}
