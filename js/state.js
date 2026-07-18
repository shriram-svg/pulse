// state.js — pure store for app state. Zero browser APIs: no DOM, no audio,
// no timers. Every mutation is a plain function; subscribers are notified
// after each mutation so UI/transport can react (one-way data flow).
// Exports: createState, toggleStep, setStepCount, setBpm, toggleMute,
//          setPlaying, subscribe, notify

import {
  MIN_STEPS,
  MAX_STEPS,
  MIN_BPM,
  MAX_BPM,
  DEFAULT_BPM,
  DEFAULT_TRACKS,
} from './constants.js';

/** Clamp a number into [min, max]. */
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** Find a track by id, or undefined. */
function findTrack(state, trackId) {
  return state.tracks.find((track) => track.id === trackId);
}

/**
 * Create the initial application state from constants.
 * Shape: {
 *   tracks: [{ id, voice, steps: boolean[], stepCount, muted }],
 *   bpm: number,
 *   playing: boolean,
 *   listeners: Function[],
 * }
 * @returns {object} fresh state object
 */
export function createState() {
  return {
    tracks: DEFAULT_TRACKS.map((track) => ({
      id: track.id,
      voice: track.voice,
      stepCount: track.stepCount,
      steps: track.steps.slice(),
      muted: track.muted,
    })),
    bpm: DEFAULT_BPM,
    playing: false,
    listeners: [],
  };
}

/**
 * Toggle a single step on/off for a track. Notifies subscribers.
 * @param {object} state
 * @param {string} trackId
 * @param {number} stepIndex
 */
export function toggleStep(state, trackId, stepIndex) {
  const track = findTrack(state, trackId);
  if (!track || stepIndex < 0 || stepIndex >= track.stepCount) return;
  track.steps[stepIndex] = !track.steps[stepIndex];
  notify(state, { type: 'toggleStep', trackId, stepIndex });
}

/**
 * Change a track's step count (clamped to MIN_STEPS..MAX_STEPS), preserving
 * the existing pattern — truncating when shrinking, padding with false when
 * growing. Notifies subscribers.
 * @param {object} state
 * @param {string} trackId
 * @param {number} stepCount
 */
export function setStepCount(state, trackId, stepCount) {
  const track = findTrack(state, trackId);
  if (!track) return;
  const next = clamp(Math.round(stepCount), MIN_STEPS, MAX_STEPS);
  const steps = track.steps.slice(0, next);
  while (steps.length < next) steps.push(false);
  track.stepCount = next;
  track.steps = steps;
  notify(state, { type: 'setStepCount', trackId, stepCount: next });
}

/**
 * Set the global BPM, clamped to MIN_BPM..MAX_BPM. Notifies subscribers.
 * @param {object} state
 * @param {number} bpm
 */
export function setBpm(state, bpm) {
  state.bpm = clamp(bpm, MIN_BPM, MAX_BPM);
  notify(state, { type: 'setBpm', bpm: state.bpm });
}

/**
 * Toggle a track's mute flag. Muting affects trigger time only — the
 * track's cursor and playhead keep moving. Notifies subscribers.
 * @param {object} state
 * @param {string} trackId
 */
export function toggleMute(state, trackId) {
  const track = findTrack(state, trackId);
  if (!track) return;
  track.muted = !track.muted;
  notify(state, { type: 'toggleMute', trackId, muted: track.muted });
}

/**
 * Set the global playing flag. Notifies subscribers.
 * @param {object} state
 * @param {boolean} playing
 */
export function setPlaying(state, playing) {
  state.playing = Boolean(playing);
  notify(state, { type: 'setPlaying', playing: state.playing });
}

/**
 * Register a listener called with (state, changeInfo) after every mutation.
 * @param {object} state
 * @param {Function} listener
 * @returns {Function} unsubscribe function
 */
export function subscribe(state, listener) {
  state.listeners.push(listener);
  return function unsubscribe() {
    const index = state.listeners.indexOf(listener);
    if (index !== -1) state.listeners.splice(index, 1);
  };
}

/**
 * Notify all subscribers of a change. Called internally by mutation functions.
 * @param {object} state
 * @param {object} changeInfo - e.g. { type: 'toggleStep', trackId, stepIndex }
 */
export function notify(state, changeInfo) {
  for (const listener of state.listeners.slice()) {
    listener(state, changeInfo);
  }
}
