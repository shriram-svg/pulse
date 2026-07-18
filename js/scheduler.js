// scheduler.js — pure polymeter timing math. The heart of the instrument.
// Deterministic and side-effect-free: no clocks, no AudioContext, no DOM.
// One step = one global 16th note at the current BPM on every track; each
// track wraps independently at its own stepCount, producing drift/realign.
// Exports: stepDuration, advance

/**
 * Duration of one global 16th-note step in seconds at the given BPM.
 * A quarter note lasts 60/bpm seconds; a 16th note is a quarter of that.
 * @param {number} bpm
 * @returns {number} seconds per step
 */
export function stepDuration(bpm) {
  return 60 / bpm / 4;
}

/**
 * Advance the per-track step cursors up to a time horizon, returning every
 * step event that must be scheduled plus the updated cursor.
 *
 * The cursor maps trackId -> { nextStepIndex, nextStepTime }. For each track,
 * events are emitted while nextStepTime < now + horizon, wrapping stepIndex
 * at the track's own stepCount. Only steps whose pattern value is on produce
 * events; muted tracks still advance (mute is applied at trigger time).
 *
 * Tracks absent from the incoming cursor start at step 0 scheduled at `now`.
 * The returned cursor contains entries only for the tracks passed in, so
 * stale entries for removed tracks are dropped naturally.
 *
 * @param {object} cursor - per-track cursor map (not mutated; new cursor returned)
 * @param {number} now - current audio-clock time in seconds
 * @param {number} horizon - lookahead window in seconds
 * @param {Array<object>} tracks - track objects ({ id, steps, stepCount, muted })
 * @param {number} bpm - current tempo
 * @returns {{ events: Array<{trackId: string, stepIndex: number, time: number}>, cursor: object }}
 */
export function advance(cursor, now, horizon, tracks, bpm) {
  const duration = stepDuration(bpm);
  const limit = now + horizon;
  const events = [];
  const nextCursor = {};
  for (const track of tracks) {
    const entry = cursor[track.id] || { nextStepIndex: 0, nextStepTime: now };
    let stepIndex = entry.nextStepIndex % track.stepCount;
    let stepTime = entry.nextStepTime;
    while (stepTime < limit) {
      if (track.steps[stepIndex]) {
        events.push({ trackId: track.id, stepIndex, time: stepTime });
      }
      stepIndex = (stepIndex + 1) % track.stepCount;
      stepTime += duration;
    }
    nextCursor[track.id] = { nextStepIndex: stepIndex, nextStepTime: stepTime };
  }
  return { events, cursor: nextCursor };
}
