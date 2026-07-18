"""Text-level interface checks pinning each module's documented contract.

Verifies that each JS module defines its documented exports by name, and
that AudioContext construction appears only in js/audio/engine.js (the
gesture-gating architecture check).
"""

import re

# module path -> export names that must appear in the file text
EXPECTED_EXPORTS = {
    "js/state.js": [
        "createState",
        "toggleStep",
        "setStepCount",
        "setBpm",
        "toggleMute",
        "setPlaying",
    ],
    "js/scheduler.js": ["stepDuration", "advance"],
    "js/audio/voices.js": ["kick", "snare", "hat", "click"],
}

# names/values that must appear in constants.js
EXPECTED_CONSTANTS = ["MIN_STEPS", "MAX_STEPS", "#ff2d55"]

# `export function name` / `export const name` / etc.
EXPORT_RE_TEMPLATE = (
    r"export\s+(?:async\s+)?(?:function\*?|const|let|var|class)\s+{name}\b"
)

# AudioContext construction, incl. webkit prefix and window-qualified forms
AUDIOCTX_RE = re.compile(r"new\s+\(?\s*(?:window\.)?(?:webkit)?[Aa]udioContext\b")


def test_modules_define_documented_exports(read_text):
    """Each module's file text contains an export for every documented name."""
    missing = []
    for module, names in EXPECTED_EXPORTS.items():
        text = read_text(module)
        for name in names:
            pattern = EXPORT_RE_TEMPLATE.format(name=re.escape(name))
            if not re.search(pattern, text):
                missing.append(f"{module}: {name}")
    assert not missing, f"missing documented exports: {missing}"


def test_constants_documented_values(read_text):
    """constants.js contains MIN_STEPS, MAX_STEPS, and the accent hex."""
    text = read_text("js/constants.js")
    missing = [token for token in EXPECTED_CONSTANTS if token not in text]
    assert not missing, f"js/constants.js missing documented values: {missing}"


def test_audiocontext_constructed_only_in_engine(shipped_files, read_text):
    """`new AudioContext` (incl. webkit prefix) appears only in engine.js."""
    offenders = [
        str(path)
        for path in shipped_files
        if path.name != "engine.js" and AUDIOCTX_RE.search(read_text(path))
    ]
    assert not offenders, (
        f"AudioContext constructed outside js/audio/engine.js: {offenders}"
    )
