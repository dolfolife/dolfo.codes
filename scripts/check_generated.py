"""Check the rendered PaperMod site without requesting any remote resources."""
import csv
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.references = []
        self.has_title = self.has_content = self.in_title = False
        self.content_depth = 0
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        classes = (attrs.get("class") or "").split()
        if "id" in attrs:
            self.ids.add(attrs["id"])
        if tag == "a" and attrs.get("href"):
            self.references.append(("link", attrs["href"]))
        if tag == "img":
            self.references.append(("image", attrs.get("src") or ""))
        if tag == "h1" and "post-title" in classes:
            self.in_title = True
        if tag == "div" and (self.content_depth or "post-content" in classes):
            self.content_depth += 1

    def handle_data(self, data):
        if data.strip():
            self.has_title |= self.in_title
            self.has_content |= self.content_depth > 0

    def handle_endtag(self, tag):
        if tag == "h1":
            self.in_title = False
        if tag == "div" and self.content_depth:
            self.content_depth -= 1


def check_site(root, articles):
    pages = {path: Page(path) for path in root.rglob("*.html")}
    if not articles:
        yield "Hugo found no published posts."
        return
    origin = urlsplit(articles[0]["permalink"])
    if not origin.hostname:
        yield "Expected absolute permalinks in Hugo's published list."
        return

    def target(url):
        path = (root / unquote(url.path).lstrip("/")).resolve()
        if path.is_dir():
            path = (path / "index.html").resolve()
        return path if root in path.parents else None

    published = set()
    for entry in articles:
        path = target(urlsplit(entry["permalink"]))
        if path in published:
            yield f"{entry['path']}: duplicate published URL"
        published.add(path)
        page = pages.get(path)
        if not page or not page.has_title or not page.has_content:
            yield f"{entry['path']}: expected a rendered post with a title and body"

    for path, page in pages.items():
        relative = path.relative_to(root).as_posix()
        base = urljoin(origin.geturl(), "/" + relative)
        for kind, ref in page.references:
            url = urlsplit(urljoin(base, ref))
            if url.scheme not in ("http", "https") or url.hostname != origin.hostname:
                continue
            dest = target(url)
            if not ref.strip() or not dest or not dest.is_file() or not dest.stat().st_size:
                yield f"{relative}: missing {kind} target {ref!r}"
            elif kind == "image":
                if dest in pages:
                    yield f"{relative}: image points to a page {ref!r}"
                elif dest.suffix.lower() == ".svg":
                    try:
                        if ET.parse(dest).getroot().tag.split("}")[-1] != "svg":
                            yield f"{relative}: expected an SVG image {ref!r}"
                    except ET.ParseError:
                        yield f"{relative}: malformed SVG image {ref!r}"
            elif url.fragment and dest in pages and unquote(url.fragment) not in pages[dest].ids:
                yield f"{relative}: missing link fragment {ref!r}"


if __name__ == "__main__":
    with open(sys.argv[2], encoding="utf-8", newline="") as stream:
        posts = [row for row in csv.DictReader(stream)
                 if row["kind"] == "page" and row["section"] == "posts"]
    errors = sorted(set(check_site(Path(sys.argv[1]).resolve(), posts)))
    if errors:
        sys.exit("\n".join(errors))
    print(f"Checked {len(posts)} published articles, local images and internal links.")
