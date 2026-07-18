"""Asset-reference integrity checks.

Extracts every ``src``/``href`` from index.html and every static
``import`` specifier from each JS module (regex on import statements),
and asserts each referenced local file exists on disk. Also asserts no
reference points at an external URL — enforcing the no-CDN rule.
"""

import re

# src="..." / href="..." attributes in HTML
HTML_REF_RE = re.compile(r"""(?:src|href)\s*=\s*["']([^"']+)["']""")

# static ES-module import specifiers: import ... from '...'; import '...'
JS_IMPORT_RE = re.compile(
    r"""import\s+(?:[^'"]*?\bfrom\s+)?["']([^"']+)["']"""
)

EXTERNAL_RE = re.compile(r"^(?:https?:)?//")


def test_html_references_resolve(repo_root, read_text):
    """Every src/href in index.html points at an existing local file."""
    refs = HTML_REF_RE.findall(read_text("index.html"))
    assert refs, "expected at least one src/href reference in index.html"
    missing = [
        ref
        for ref in refs
        if not EXTERNAL_RE.match(ref) and not (repo_root / ref).is_file()
    ]
    assert not missing, f"index.html references missing files: {missing}"


def test_js_imports_resolve(repo_root, shipped_files, read_text):
    """Every static import in every JS module points at an existing file."""
    missing = []
    for path in shipped_files:
        if path.suffix != ".js":
            continue
        for spec in JS_IMPORT_RE.findall(read_text(path)):
            if EXTERNAL_RE.match(spec):
                continue
            target = (path.parent / spec).resolve()
            if not target.is_file():
                missing.append(f"{path.relative_to(repo_root)} -> {spec}")
    assert not missing, f"unresolved JS imports: {missing}"


def test_no_external_urls(shipped_files, read_text):
    """No shipped file references an external URL (no CDNs)."""
    external = []
    for path in shipped_files:
        text = read_text(path)
        refs = HTML_REF_RE.findall(text) + JS_IMPORT_RE.findall(text)
        external.extend(
            f"{path.name}: {ref}" for ref in refs if EXTERNAL_RE.match(ref)
        )
    assert not external, f"external URL references found: {external}"
