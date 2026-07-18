// transport.js — thin driver binding pure scheduler math to the audio clock.
// Owns the lookahead loop (SCHEDULE_INTERVAL_MS tick, SCHEDULE_HORIZON_S
// horizon): each tick reads audioCtx.currentTime, calls scheduler.advance,
// dispatches hits to the audio engine, and emits per-track playhead
// positions for the UI. Never triggers sound directly from timer callbacks —
// all audio events are scheduled ahead on the Web Audio clock.
// Exports: createTransport

import { SCHEDULE_INTERVAL_MS, SCHEDULE_HORIZON_S } from './constants.js';
import { advance } from './scheduler.js';

/**
 * Create a transport bound to an audio engine and the shared state.
 *
 * @param {object} engine - audio engine (js/audio/engine.js) providing
 *   getCurrentTime() for audio-clock access and trigger(voiceName, time, muted)
 * @param {object} state - shared app state (js/state.js)
 * @param {Function} onPlayhead - callback (trackId, stepIndex) invoked when a
 *   scheduled step becomes current, for playhead painting
 * @returns {{ start: Function, stop: Function, isRunning: Function }}
 */
export function createTransport(engine, state, onPlayhead) {
  /** Lookahead loop interval id, or null when stopped. */
  let intervalId = null;
  /** Per-track scheduler cursor (trackId -> { nextStepIndex, nextStepTime }). */
  let cursor = {};
  /** Pending playhead setTimeout ids, cleared on stop(). */
  const playheadTimers = new Set();

  /**
   * One lookahead tick: read the audio clock, run the pure scheduler over the
   * horizon, place every emitted hit on the Web Audio clock via
   * engine.trigger (mute applied there), and arm a matching UI timer that
   * fires onPlayhead when the scheduled step becomes current. No sound is
   * produced directly from this timer callback — engine.trigger only
   * schedules ahead on the audio clock.
   */
  function tick() {
    const now = engine.getCurrentTime();
    const result = advance(cursor, now, SCHEDULE_HORIZON_S, state.tracks, state.bpm);
    cursor = result.cursor;
    for (const event of result.events) {
      const track = state.tracks.find((t) => t.id === event.trackId);
      if (!track) continue;
      engine.trigger(track.voice, event.time, track.muted);
      const delayMs = Math.max(0, (event.time - now) * 1000);
      const timerId = setTimeout(() => {
        playheadTimers.delete(timerId);
        onPlayhead(event.trackId, event.stepIndex);
      }, delayMs);
      playheadTimers.add(timerId);
    }
  }

  /**
   * Start the lookahead loop. Assumes engine.init() has already been called
   * from a user gesture (controls.js guarantees this ordering).
   */
  function start() {
    if (intervalId !== null) return;
    cursor = {};
    tick();
    intervalId = setInterval(tick, SCHEDULE_INTERVAL_MS);
  }

  /**
   * Stop the loop, clear pending playhead timers, reset cursors.
   */
  function stop() {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
    for (const timerId of playheadTimers) clearTimeout(timerId);
    playheadTimers.clear();
    cursor = {};
  }

  /**
   * @returns {boolean} whether the lookahead loop is active
   */
  function isRunning() {
    return intervalId !== null;
  }

  return { start, stop, isRunning };
}
