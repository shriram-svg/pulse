"""Shared fixtures for the PULSE smoke-test suite.

Provides the repo root path, the list of shipped app files (all
``.html``/``.css``/``.js`` excluding ``tests/``), and a helper to read
file text. Python stdlib only.
"""

from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent

SHIPPED_SUFFIXES = {".html", ".css", ".js"}


@pytest.fixture(scope="session")
def repo_root() -> Path:
    """Absolute path to the repository root (the serve root)."""
    return ROOT


@pytest.fixture(scope="session")
def shipped_files(repo_root: Path) -> list:
    """All shipped .html/.css/.js files, excluding tests/ and dotdirs."""
    files = []
    for path in repo_root.rglob("*"):
        if path.suffix not in SHIPPED_SUFFIXES:
            continue
        rel = path.relative_to(repo_root)
        if rel.parts[0] == "tests" or any(p.startswith(".") for p in rel.parts):
            continue
        files.append(path)
    return sorted(files)


@pytest.fixture(scope="session")
def read_text(repo_root: Path):
    """Helper: read a repo-relative or absolute file path as text."""

    def _read(path) -> str:
        p = Path(path)
        if not p.is_absolute():
            p = repo_root / p
        return p.read_text(encoding="utf-8")

    return _read
