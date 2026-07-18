// controls.js — global HUD wiring: BPM slider + numeric readout binding,
// play/stop button, and the Space-bar handler (guarded so it does not fire
// while a form control has focus, avoiding double-triggering from the BPM
// slider or step-count inputs). Routes the first user gesture into
// engine.init() BEFORE transport start, satisfying gesture gating.
// Exports: createControls

import { setBpm, setPlaying, subscribe } from '../state.js';
import * as engine from '../audio/engine.js';

/**
 * Wire up the HUD controls.
 *
 * @param {object} state - shared app state (js/state.js)
 * @param {object} transport - transport instance ({ start, stop, isRunning })
 * @param {object} elements - { bpmSlider, bpmReadout, playToggle } DOM nodes
 * @returns {{ togglePlay: Function }}
 */
export function createControls(state, transport, elements) {
  const { bpmSlider, bpmReadout, playToggle } = elements;

  /** Reflect the playing flag on the play button (pressed state + label). */
  function syncPlayButton(playing) {
    playToggle.setAttribute('aria-pressed', String(playing));
    playToggle.textContent = playing ? 'STOP' : 'PLAY';
  }

  /**
   * Toggle play/stop: on first play, call engine.init() (user gesture),
   * then transport.start(); on stop, transport.stop(). Updates state.playing
   * and the play button's pressed/label state.
   */
  function togglePlay() {
    if (transport.isRunning()) {
      transport.stop();
      setPlaying(state, false);
    } else {
      engine.init();
      engine.resume();
      transport.start();
      setPlaying(state, true);
    }
  }

  bpmSlider.addEventListener('input', () => {
    setBpm(state, Number(bpmSlider.value));
  });

  playToggle.addEventListener('click', togglePlay);

  // Space toggles play/stop, but not while a form control has focus —
  // avoids double-triggering from the BPM slider or step-count inputs.
  document.addEventListener('keydown', (event) => {
    if (event.code !== 'Space') return;
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest('input, button, select, textarea')
    ) {
      return;
    }
    event.preventDefault();
    togglePlay();
  });

  subscribe(state, (_, changeInfo) => {
    if (changeInfo.type === 'setBpm') {
      bpmSlider.value = String(state.bpm);
      bpmReadout.textContent = String(state.bpm);
    } else if (changeInfo.type === 'setPlaying') {
      syncPlayButton(state.playing);
    }
  });

  syncPlayButton(state.playing);
  bpmReadout.textContent = String(state.bpm);

  return { togglePlay };
}
