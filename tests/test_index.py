"""Structural checks on index.html.

Uses a lightweight ``html.parser.HTMLParser`` subclass that tracks a tag
stack to catch gross malformation (mismatched or unclosed non-void tags).
HTML5 void elements (input, link, meta, br, hr, ...) are exempt from the
closing-tag check so the BPM ``<input type="range">`` etc. don't
false-fail. Also asserts the required structural hooks exist: module
script tag, stylesheet link, grid container, BPM control.
"""

from html.parser import HTMLParser

VOID_ELEMENTS = {
    "area", "base", "br", "col", "embed", "hr", "img", "input",
    "link", "meta", "param", "source", "track", "wbr",
}


class TagBalanceParser(HTMLParser):
    """Tracks a tag stack; records mismatched/unclosed non-void tags."""

    def __init__(self):
        super().__init__()
        self.stack = []
        self.errors = []

    def handle_starttag(self, tag, attrs):
        if tag not in VOID_ELEMENTS:
            self.stack.append(tag)

    def handle_endtag(self, tag):
        if tag in VOID_ELEMENTS:
            return
        if self.stack and self.stack[-1] == tag:
            self.stack.pop()
        elif tag in self.stack:
            while self.stack and self.stack[-1] != tag:
                self.errors.append(
                    f"unclosed <{self.stack.pop()}> before </{tag}>"
                )
            self.stack.pop()
        else:
            self.errors.append(f"unmatched closing tag </{tag}>")


def test_index_html_is_well_formed(read_text):
    """index.html parses with a balanced tag stack (void tags exempt)."""
    parser = TagBalanceParser()
    parser.feed(read_text("index.html"))
    parser.close()
    errors = parser.errors + [f"unclosed <{tag}>" for tag in parser.stack]
    assert not errors, f"index.html tag balance errors: {errors}"


def test_index_html_has_structural_hooks(read_text):
    """Module script, stylesheet link, rack container, and BPM control exist."""
    html = read_text("index.html")
    hooks = {
        "module script tag": 'type="module"' in html and 'src="js/main.js"' in html,
        "stylesheet link": 'rel="stylesheet"' in html,
        "rack container": 'id="rack"' in html,
        "bpm control": 'id="bpm-slider"' in html,
    }
    missing = [name for name, present in hooks.items() if not present]
    assert not missing, f"index.html missing structural hooks: {missing}"
