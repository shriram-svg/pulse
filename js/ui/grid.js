// grid.js — renders the track rack from state: one row per track with its N
// step cells, click-to-toggle wiring, per-track mute button and step-count
// control (2–16). Re-renders a single row on structural change (step count,
// toggle, mute); never re-renders on playhead movement — that hot path
// belongs to playhead.js.
// Exports: createGrid

import { MIN_STEPS, MAX_STEPS } from '../constants.js';
import { toggleStep, setStepCount, toggleMute, subscribe } from '../state.js';

/**
 * Build the grid UI inside a container element and keep it in sync with state.
 *
 * DOM contract (consumed by ui/playhead.js): each row is `.track` with
 * `data-track="<trackId>"`; each step cell is `.cell` with `data-step="<i>"`.
 *
 * @param {HTMLElement} container - the #rack element
 * @param {object} state - shared app state (js/state.js)
 * @returns {{ renderAll: Function, renderTrack: Function }}
 */
export function createGrid(container, state) {
  /** Build a complete row element for one track. */
  function buildRow(track) {
    const row = document.createElement('div');
    row.className = track.muted ? 'track muted' : 'track';
    row.dataset.track = track.id;

    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = track.id;
    row.appendChild(label);

    const mute = document.createElement('button');
    mute.type = 'button';
    mute.className = 'mute';
    mute.textContent = 'M';
    mute.setAttribute('aria-pressed', String(track.muted));
    mute.setAttribute('aria-label', `mute ${track.id}`);
    mute.addEventListener('click', () => toggleMute(state, track.id));
    row.appendChild(mute);

    const stepCountInput = document.createElement('input');
    stepCountInput.type = 'number';
    stepCountInput.className = 'step-count';
    stepCountInput.min = String(MIN_STEPS);
    stepCountInput.max = String(MAX_STEPS);
    stepCountInput.value = String(track.stepCount);
    stepCountInput.setAttribute('aria-label', `${track.id} step count`);
    stepCountInput.addEventListener('change', () => {
      setStepCount(state, track.id, Number(stepCountInput.value));
    });
    row.appendChild(stepCountInput);

    const cells = document.createElement('div');
    cells.className = 'cells';
    for (let i = 0; i < track.stepCount; i += 1) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = track.steps[i] ? 'cell on' : 'cell';
      cell.dataset.step = String(i);
      cell.setAttribute('aria-label', `${track.id} step ${i + 1}`);
      cell.addEventListener('click', () => toggleStep(state, track.id, i));
      cells.appendChild(cell);
    }
    row.appendChild(cells);

    return row;
  }

  /**
   * Render every track row from scratch (initial boot).
   */
  function renderAll() {
    container.textContent = '';
    for (const track of state.tracks) {
      container.appendChild(buildRow(track));
    }
  }

  /**
   * Re-render a single track's row (after step-count change, toggle, mute).
   * @param {string} trackId
   */
  function renderTrack(trackId) {
    const track = state.tracks.find((t) => t.id === trackId);
    if (!track) return;
    const fresh = buildRow(track);
    const existing = container.querySelector(`.track[data-track="${trackId}"]`);
    if (existing) {
      existing.replaceWith(fresh);
    } else {
      container.appendChild(fresh);
    }
  }

  // Structural changes re-render just the affected row; playhead movement is
  // not a state mutation and never lands here (see playhead.js).
  subscribe(state, (_, changeInfo) => {
    if (
      changeInfo.type === 'toggleStep' ||
      changeInfo.type === 'setStepCount' ||
      changeInfo.type === 'toggleMute'
    ) {
      renderTrack(changeInfo.trackId);
    }
  });

  return { renderAll, renderTrack };
}
