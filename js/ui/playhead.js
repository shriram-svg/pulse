// playhead.js — per-track playhead painting on the hot path. Receives step
// positions from transport every step and does class swaps ONLY (add the
// accent class to the current cell, remove it from the previous one). No
// re-rendering, no layout work — kept separate from grid.js so visuals stay
// locked to the audio phasing.
// Exports: createPlayhead

/**
 * Create a playhead painter over the rendered grid.
 *
 * @param {HTMLElement} container - the #rack element containing track rows
 * @returns {{ setStep: Function, clear: Function }}
 */
export function createPlayhead(container) {
  /** trackId -> the cell element currently carrying the accent class. */
  const current = new Map();

  /**
   * Move a track's playhead to a step: swap the accent class from the
   * previous cell to the new one.
   * @param {string} trackId
   * @param {number} stepIndex
   */
  function setStep(trackId, stepIndex) {
    const previous = current.get(trackId);
    if (previous) previous.classList.remove('playhead');
    const cell = container.querySelector(
      `.track[data-track="${trackId}"] .cell[data-step="${stepIndex}"]`
    );
    if (cell) {
      cell.classList.add('playhead');
      current.set(trackId, cell);
    } else {
      current.delete(trackId);
    }
  }

  /**
   * Remove all playhead highlighting (on stop).
   */
  function clear() {
    for (const cell of current.values()) {
      cell.classList.remove('playhead');
    }
    current.clear();
    // Sweep any cells re-rendered since we last tracked them.
    for (const cell of container.querySelectorAll('.cell.playhead')) {
      cell.classList.remove('playhead');
    }
  }

  return { setStep, clear };
}
