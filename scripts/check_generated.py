"""Independently verify one offline build and its private manifest."""
import json
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

ORIGIN = "https://dolfo.codes"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.references = []
        self.landmarks = []
        self.canonicals = []
        self.title = ""
        self.has_body = False
        self.errors = []
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ("main", "article", "section", "h1"):
            self.landmarks.append(tag)
        if "id" in attrs:
            if attrs["id"] in self.ids:
                self.errors.append("duplicate ID")
            self.ids.add(attrs["id"])
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href"))
        if tag == "a":
            self.references.append(("link", attrs.get("href") or ""))
        if tag == "img":
            if not (attrs.get("alt") or "").strip():
                self.errors.append("missing alt text")
            self.references.append(("image", attrs.get("src") or ""))
        if any(key.startswith("on") for key in attrs) or tag in ("iframe", "object", "embed", "base"):
            self.errors.append("unsafe markup")
        if tag == "script" and ("src" in attrs or "article" in self.landmarks):
            self.errors.append("unexpected script")

    def handle_data(self, data):
        if self.landmarks == ["main", "article", "section"] and data.strip():
            self.has_body = True
        if "main" in self.landmarks and "h1" in self.landmarks:
            self.title += data

    def handle_endtag(self, tag):
        if tag in ("main", "article", "section", "h1"):
            if not self.landmarks or self.landmarks.pop() != tag:
                self.errors.append("unbalanced landmarks")


def check_svg(path):
    try:
        raw = path.read_bytes()
        if b"<!DOCTYPE" in raw or b"<?xml-stylesheet" in raw:
            return "unsafe SVG declaration"
        root = ET.fromstring(raw)
    except ET.ParseError:
        return "malformed SVG"
    if root.tag.split("}")[-1] != "svg":
        return "expected an SVG image"
    allowed = "svg title desc g defs marker path rect circle text use clipPath style image".split()
    for element in root.iter():
        if element.tag.split("}")[-1] not in allowed:
            return "unexpected SVG element"
        for key, value in element.attrib.items():
            name = key.split("}")[-1].lower()
            if name.startswith("on") or (name == "href" and not value.startswith(("#", "data:image/png;base64,"))):
                return "unsafe SVG attribute"
        for value in [element.text or "", *element.attrib.values()]:
            if re.search(r"@import|url\((?!#)", value, re.I):
                return "external SVG resource"


def check_site(root, manifest):
    articles = manifest["articles"]
    routes = [a["route"] for a in articles]
    if not articles or len(set(routes)) != len(routes) or len({a["id"] for a in articles}) != len(routes):
        yield "missing articles or duplicate published URL or ID"
        return
    if any(not re.fullmatch(r"/posts/[a-z0-9-]+/", route) for route in routes):
        yield "invalid article route"
        return
    expected = {"/", "/posts/", "/search/", *routes}
    assets = set(manifest["assets"])
    files = {"/" + p.relative_to(root).as_posix() for p in root.rglob("*") if p.is_file()}
    if files != {r + "index.html" for r in expected} | assets | {"/index.json"}:
        yield "file set differs from manifest"
    assets &= files
    for file in files:
        path = root / file[1:]
        if not path.stat().st_size:
            yield f"{file}: empty file"
        if file.endswith(".svg"):
            error = check_svg(path)
            if error:
                yield f"{file}: {error}"

    pages = {r: Page(root / r[1:] / "index.html") for r in expected if r + "index.html" in files}
    for route, page in pages.items():
        if not page.title.strip() or page.landmarks or page.canonicals != [ORIGIN + route]:
            yield f"{route}: invalid heading, landmarks or canonical"
        for error in page.errors:
            yield f"{route}: {error}"
        for kind, ref in page.references:
            url = urlsplit(urljoin(ORIGIN + route, ref))
            if url.scheme != "https" or ref.startswith("//"):
                yield f"{route}: unsafe {kind}"
                continue
            if url.netloc != "dolfo.codes" and kind == "link":
                continue
            dest = unquote(url.path)
            if not ref.strip() or url.netloc != "dolfo.codes" or (
                dest not in assets and (kind == "image" or dest not in pages)
            ):
                yield f"{route}: missing {kind} target {ref!r}"
            elif url.fragment and dest in pages and unquote(url.fragment) not in pages[dest].ids:
                yield f"{route}: missing link fragment {ref!r}"

    for entry in articles:
        route = entry["route"]
        page = pages.get(route)
        if not page or page.title != entry["title"] or not page.has_body:
            yield f"{route}: expected article title and body"
        for listing in ("/posts/", "/search/"):
            if listing in pages and ("link", route) not in pages[listing].references:
                yield f"{listing}: missing article {route}"

    if "/index.json" in files:
        index = json.loads((root / "index.json").read_text(encoding="utf-8"))
        if len(index) != len(routes):
            yield "search count mismatch"
        for row, article in zip(index, articles):
            if (row.get("permalink") != ORIGIN + article["route"] or row.get("title") != article["title"]
                    or not all(isinstance(row.get(k), str) and row[k].strip() for k in ("summary", "content"))):
                yield "invalid search record"


if __name__ == "__main__":
    build = Path(sys.argv[1])
    manifest = json.loads((build / "manifest.json").read_text(encoding="utf-8"))
    errors = sorted(set(check_site(build / "www", manifest)))
    if errors:
        sys.exit("\n".join(errors))
    print(f"Checked {len(manifest['articles'])} published articles, base routes, search, assets and links.")
