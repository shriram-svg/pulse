// main.js — composition root. Builds initial state from constants, writes
// ACCENT_COLOR into the `--accent` CSS custom property on documentElement,
// instantiates engine/transport/UI modules, and wires subscriptions.
// No logic of its own beyond wiring.
// Exports: (none — entry point)

import { ACCENT_COLOR } from './constants.js';
import { createState, subscribe } from './state.js';
import { createTransport } from './transport.js';
import * as engine from './audio/engine.js';
import { createGrid } from './ui/grid.js';
import { createControls } from './ui/controls.js';
import { createPlayhead } from './ui/playhead.js';

/**
 * Boot the instrument: set the accent custom property, create state,
 * construct playhead + transport + grid + controls, render the rack,
 * and wire state subscriptions to UI updates.
 */
function boot() {
  document.documentElement.style.setProperty('--accent', ACCENT_COLOR);
  const state = createState();

  const rack = document.getElementById('rack');
  const playhead = createPlayhead(rack);
  const transport = createTransport(engine, state, (trackId, stepIndex) => {
    playhead.setStep(trackId, stepIndex);
  });
  const grid = createGrid(rack, state);
  createControls(state, transport, {
    bpmSlider: document.getElementById('bpm-slider'),
    bpmReadout: document.getElementById('bpm-readout'),
    playToggle: document.getElementById('play-toggle'),
  });

  grid.renderAll();

  // Playhead highlighting is transport-driven; clear it when playback stops.
  subscribe(state, (current, changeInfo) => {
    if (changeInfo.type === 'setPlaying' && !current.playing) {
      playhead.clear();
    }
  });
}

document.addEventListener('DOMContentLoaded', boot);
