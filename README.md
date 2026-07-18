# PULSE

Browser-based polymeter grid drum machine. Tracks share a global 16th-note
pulse at the current BPM but wrap independently at their own step counts
(2–16), so patterns drift apart and realign. Four synthesized voices
(kick, snare, hat, click), Web Audio lookahead scheduling, zero
dependencies, zero build step.

## Run

```
python -m http.server
```

Open http://localhost:8000. Space or the play button starts the clock;
click cells to toggle steps.

## Test

```
pip install pytest
pytest
```

Text-level smoke tests: HTML well-formedness, asset/import integrity,
module interface contracts, and a no-stub-markers scan.
