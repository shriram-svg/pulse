// constants.js — single source of truth for all tunables and magic numbers.
// No logic lives here; every other module imports values from this file.
// Exports: MIN_STEPS, MAX_STEPS, MIN_BPM, MAX_BPM, DEFAULT_BPM, MAX_TRACKS,
//          SCHEDULE_INTERVAL_MS, SCHEDULE_HORIZON_S, ACCENT_COLOR, DEFAULT_TRACKS

/** Minimum steps per track. */
export const MIN_STEPS = 2;

/** Maximum steps per track. */
export const MAX_STEPS = 16;

/** BPM bounds and default. */
export const MIN_BPM = 40;
export const MAX_BPM = 240;
export const DEFAULT_BPM = 120;

/** Architecture accommodates up to 6 tracks; v1 ships 4. */
export const MAX_TRACKS = 6;

/** Lookahead loop tick interval (ms) — how often transport wakes up. */
export const SCHEDULE_INTERVAL_MS = 25;

/** Schedule horizon (seconds) — how far ahead events are placed on the audio clock. */
export const SCHEDULE_HORIZON_S = 0.1;

/**
 * The single literal occurrence of the accent color in the codebase.
 * main.js writes this into the `--accent` CSS custom property at startup;
 * style.css consumes it only via var(--accent).
 */
export const ACCENT_COLOR = '#ff2d55';

/**
 * Default 4-track voice lineup with seed patterns so the phasing is audible
 * on first play. Step counts: kick=4, snare=3, hat=8, click=5.
 */
export const DEFAULT_TRACKS = [
  {
    id: 'kick',
    voice: 'kick',
    stepCount: 4,
    steps: [true, false, false, false],
    muted: false,
  },
  {
    id: 'snare',
    voice: 'snare',
    stepCount: 3,
    steps: [false, false, true],
    muted: false,
  },
  {
    id: 'hat',
    voice: 'hat',
    stepCount: 8,
    steps: [true, false, true, false, true, false, true, false],
    muted: false,
  },
  {
    id: 'click',
    voice: 'click',
    stepCount: 5,
    steps: [true, false, false, true, false],
    muted: false,
  },
];
