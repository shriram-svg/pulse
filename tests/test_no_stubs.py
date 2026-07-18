"""Stub-marker scan over all shipped files (JS, CSS, HTML).

Fails with a file+line listing if any shipped file contains a stub
marker. Test files themselves are excluded (they necessarily contain the
marker strings, as this module does).
"""

MARKERS = (
    "TODO",
    "FIXME",
    "NotImplementedError",
    "XXX",
    "HACK",
    "stub",
    "placeholder",
    "unimplemented",
)


def test_shipped_files_contain_no_stub_markers(shipped_files, read_text):
    """No shipped file contains any stub marker (case-insensitive); report file:line hits."""
    lowered_markers = tuple(marker.lower() for marker in MARKERS)
    hits = []
    for path in shipped_files:
        for lineno, line in enumerate(read_text(path).splitlines(), start=1):
            lowered_line = line.lower()
            for marker, lowered in zip(MARKERS, lowered_markers):
                if lowered in lowered_line:
                    hits.append(f"{path}:{lineno}: {marker!r} in {line.strip()!r}")
    assert not hits, "stub markers found in shipped files:\n" + "\n".join(hits)
