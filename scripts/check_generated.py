"""Independently verify one offline build and its private manifest."""
from datetime import datetime, timezone
from email.utils import format_datetime
import html
import hashlib
import json
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

ORIGIN = "https://dolfo.codes"
EMAIL = "mailto:me@dolfo.codes"
THEME_BUTTON = (
    '<button id="theme" type="button" aria-label="Dark mode"><svg viewBox="0 0 24 24" aria-hidden="true"><mask id="'
    'theme-mask"><rect x="-12" y="-12" width="48" height="48" fill="#fff"/><circle class="bite" cx="17" cy="7" r="8'
    '"/></mask><circle class="disc" cx="12" cy="12" r="9" fill="currentColor" mask="url(#theme-mask)"/><path class='
    '"rays" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2'
    'M4.6 4.6 6 6M18 18l1.4 1.4M4.6 19.4 6 18M18 6l1.4-1.4"/></svg></button>'
)
FOOTER = [(EMAIL, "Email"), ("https://github.com/dolfolife", "GitHub"),
          ("https://www.linkedin.com/in/dolfolife", "LinkedIn"),
          ("/search/", "Search"), ("/posts/index.xml", "RSS"), ("/agents/", "For Agents"),
          ("/privacy/", "Privacy"), (None, "Writing © Dolfo")]

ICONS = [dict(rel="icon", href="/favicon.ico", sizes="32x32"),
         dict(rel="icon", href="/favicon.svg", type="image/svg+xml"),
         dict(rel="apple-touch-icon", href="/apple-touch-icon.png"),
         dict(rel="manifest", href="/site.webmanifest")]

CATALOGS = ["/knowledge/index.json", "/knowledge/topics.json", "/knowledge/projects.json"]
DISCOVERY = [*CATALOGS, "/llms.txt"]
FONTS = ["/assets/fonts/" + name for name in (
    "familjen-italic.woff2", "familjen-license.txt", "familjen.woff2",
    "literata-italic.woff2", "literata-license.txt", "literata.woff2")]
SOURCE = Path(__file__).parent.parent


def hashed(name):
    """The address of a stylesheet or script, named after its contents."""
    stem, kind = name.split(".")
    return f"/assets/{stem}.{hashlib.sha256((SOURCE / 'assets' / name).read_bytes()).hexdigest()[:16]}.{kind}"


THEME, READING, SEARCH, STYLES = map(hashed, ("theme.js", "reading.js", "search.js", "site.css"))
ARTIFACTS = [THEME, READING, SEARCH, STYLES, *FONTS, "/index.json", *DISCOVERY]
DATA = Path(__file__).parent.parent / "data"
AUTHORS = json.loads((DATA / "authors.json").read_text())
GROUPS = json.loads((DATA / "groups.json").read_text())
FEATURED = json.loads((DATA / "featured.json").read_text())
TOPICS = json.loads((DATA / "topics.json").read_text())
PROJECTS = json.loads((DATA / "projects.json").read_text())


def unique_object(pairs):
    if len(dict(pairs)) != len(pairs):
        raise ValueError("duplicate key")
    return dict(pairs)


LIFECYCLES = {
    "idea": "idea", "exploring": "exploring", "prototype": "prototype",
    "active": "active", "maintained": "maintained", "archived": "archived",
    "early-pre-release": "early pre-release", "private-beta": "private beta",
    "beta": "beta", "in-development": "in development",
}


PROJECT_LINKS = {
    "/projects/monara/": [("https://dev.monara.live/", "Join the waitlist")],
    "/projects/ai-hub-house/": [("https://dev.aihub.house/", "Website")],
    "/projects/workchoir/": [
        ("https://github.com/WorkChoir/workchoir", "GitHub repository"),
        ("https://workchoir.github.io/workchoir/", "the tutorial"),
        ("https://github.com/WorkChoir/workchoir/issues/new/choose", "open an issue"),
    ],
}


# The AI Hub House link may be left out while its website is down.
OPTIONAL_LINKS = PROJECT_LINKS["/projects/ai-hub-house/"]


def valid_project_links(route, page, projects=()):
    """A project page has its approved links. Dolfo Codes has the first link of each."""
    if route == "/projects/":
        expected = [link for project in projects for link in PROJECT_LINKS.get(project, [])[:1]]
    else:
        expected = PROJECT_LINKS.get(route, [])
    without = [link for link in expected if link not in OPTIONAL_LINKS]
    return page.external_target is None and page.external_links in (expected, without)


def disclosure_markers(projects):
    markers = [b"private_fixture", b"private-fixture", b"private-image", b"private_body",
               b"private local preview", b"ai-retrospective", b"year-building-ai",
               b"a-year-of-building-with-ai", b"-----begin private key-----"]
    if "/projects/monara/" not in projects:
        markers.append(b"monara")
    if "/projects/ai-hub-house/" not in projects:
        markers.extend([b"ai hub house", b"ai-hub-house", b"aihub.house"])
    return markers


def valid_lifecycle(status, page):
    return (isinstance(status, str) and status in LIFECYCLES
            and page.statuses == [LIFECYCLES[status].capitalize()])


def valid_resource_body(entry, page):
    if not entry.get("summaryOnly"):
        return page.has_body
    summary = entry.get("summary")
    return (entry["type"] == "project" and isinstance(summary, str) and summary.strip()
            and page.leads == [summary] and not page.has_section
            and not page.reading_time)


def concealed(tag, attrs):
    return (tag in ("template", "noscript") or "inert" in attrs or "style" in attrs
            or "hidden" in attrs or (attrs.get("aria-hidden") or "").lower() == "true")


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.headings = []
        self.toc = []
        self.descriptions = []
        self.markdown = []
        self.keep = []
        self.in_aside = False
        self.nav = None
        self.primary = []
        self.footer = []
        self.in_footer = False
        self.theme_buttons = 0
        self.featured = []
        self.current = []
        self.styles = []
        self.scripts = []
        self.metadata = []
        self.languages = []
        self.indexes = []
        self.icons = []
        self.topic_links = []
        self.in_script = False
        self.code = False
        self.h1_count = 0
        self.references = []
        self.main_links = []
        self.external_links = []
        self.external_target = None
        self.link_text = ""
        self.dates = []
        self.text = []
        self.landmarks = []
        self.canonicals = []
        self.title = ""
        self.has_body = False
        self.has_section = False
        self.leads = []
        self.statuses = []
        self.reading_time = False
        self.paragraph = None
        self.errors = []
        raw = path if isinstance(path, str) else path.read_text(encoding="utf-8")
        # The theme button holds the only inline SVG a page may have.
        self.theme_buttons = raw.count(THEME_BUTTON)
        self.feed(raw.replace(THEME_BUTTON, ""))
        self.close()

    def handle_starttag(self, tag, attrs):
        if len(attrs) != len(dict(attrs)):
            self.errors.append("duplicate attribute")
        attrs = dict(attrs)
        if tag in ("html", "body", "main") and concealed(tag, attrs):
            self.errors.append("hidden content")
        if tag == "section" and "article" in self.landmarks:
            self.has_section = True
        if tag == "p" and "article" in self.landmarks:
            self.paragraph = attrs.get("class")
        if tag == "html":
            self.languages.append(attrs.get("lang"))
        if tag == "link" and attrs.get("type") == "text/markdown":
            self.markdown.append(attrs.get("href"))
        elif tag == "link" and attrs.get("rel") in ("icon", "apple-touch-icon", "manifest"):
            self.icons.append(attrs)
        elif tag == "link" and attrs.get("rel") != "canonical" and attrs.get("rel") != "stylesheet":
            self.indexes.append(attrs)
        if tag == "meta" and attrs.get("name") == "description":
            self.descriptions.append(attrs.get("content"))
        if tag == "aside":
            self.in_aside = True
        if tag == "a" and self.in_aside:
            self.keep.append(attrs.get("href"))
        if tag == "a" and self.nav == "Topics":
            self.topic_links.append(attrs.get("href"))
        if tag == "h1":
            self.h1_count += 1
        if tag == "h3":
            self.featured.append(False)
        if tag == "nav":
            self.nav = attrs.get("aria-label")
        if tag == "footer":
            self.in_footer = True
        if tag in ("a", "small") and self.in_footer:
            self.footer.append([attrs.get("href"), ""])
        if tag == "a" and (self.nav == "Main" or self.in_footer):
            if self.nav == "Main":
                self.primary.append((attrs.get("href"), attrs.get("aria-label")))
            if "aria-current" in attrs:
                self.current.append((attrs.get("href"), attrs["aria-current"]))
        if tag == "a" and self.nav == "On this page":
            self.toc.append(attrs.get("href"))
        if tag in ("h2", "h3", "h4", "h5", "h6") and "section" in self.landmarks:
            self.headings.append((tag, attrs.get("id")))
        if tag == "pre":
            self.code = True
        if tag == "link" and attrs.get("rel") == "stylesheet":
            self.styles.append(attrs.get("href"))
        if tag in ("main", "article", "section", "h1"):
            self.landmarks.append(tag)
        if "id" in attrs:
            if attrs["id"] in self.ids:
                self.errors.append("duplicate ID")
            self.ids.add(attrs["id"])
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href"))
        if tag == "a":
            href = attrs.get("href") or ""
            self.references.append(("link", href))
            if not self.in_footer and (not href.startswith(("/", "#")) or href.startswith("//")):
                self.external_target = href
                self.link_text = ""
            if "main" in self.landmarks:
                self.main_links.append(attrs.get("href"))
        if tag == "time" and "article" in self.landmarks and not self.has_body:
            self.dates.append(attrs.get("datetime"))
        if tag == "img":
            if not (attrs.get("alt") or "").strip():
                self.errors.append("missing alt text")
            self.references.append(("image", attrs.get("src") or ""))
        if (any(key.startswith("on") for key in attrs)
                or tag in ("iframe", "object", "embed", "base", "svg", "math", "style", "area")
                or attrs.keys() & {"http-equiv", "srcdoc", "formaction", "action", "ping", "srcset"}
                or any("\\" in value or re.search(r"[\x00-\x1f]", value)
                       for value in (attrs.get("href") or "", attrs.get("src") or ""))):
            self.errors.append("unsafe markup")
        if tag == "script":
            self.scripts.append([attrs, ""])
            self.in_script = True

    def handle_data(self, data):
        if self.in_script:
            self.scripts[-1][1] += data
            return
        if self.external_target is not None:
            self.link_text += data
        if self.in_footer and self.footer:
            self.footer[-1][1] += data
        self.text.append(data)
        if data == "Featured" and self.featured:
            self.featured[-1] = True
        if self.paragraph == "meta" and re.search(r" min(ute)? read", data):
            self.reading_time = True
        if self.paragraph == "status":
            self.statuses.append(data)
        if self.paragraph == "lead":
            self.leads.append(data)
        if self.landmarks == ["main", "article", "section"] and data.strip():
            self.has_body = True
        if "main" in self.landmarks and "h1" in self.landmarks:
            self.title += data

    def handle_endtag(self, tag):
        if tag == "a" and self.external_target is not None:
            self.external_links.append((self.external_target, self.link_text))
            self.external_target = None
        if tag == "p":
            self.paragraph = None
        if tag == "nav":
            self.nav = None
        if tag == "aside":
            self.in_aside = False
        if tag == "footer":
            self.in_footer = False
        if tag == "script":
            self.in_script = False
            if self.scripts and self.scripts[-1][0] == {"type": "application/ld+json"}:
                _, raw = self.scripts.pop()
                try:
                    if re.search("[<>&]", raw):
                        raise ValueError("unsafe JSON")
                    self.metadata.append(json.loads(raw, object_pairs_hook=unique_object))
                except ValueError:
                    self.errors.append("unsafe or malformed JSON-LD")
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


def structured(entry):
    kind, title = entry["type"], entry["title"]
    url = ORIGIN + entry["route"]
    node = {"@type": "Article" if kind == "article" else "WebPage",
            "identifier": entry["id"], "name": title, "url": url, "inLanguage": entry["language"],
            "author": {"@type": "Person", "identifier": entry["author"],
                       "name": AUTHORS[entry["author"]]["name"]}}
    for field, key in (("summary", "description"), ("publishedAt", "datePublished"), ("updatedAt", "dateModified")):
        if field in entry:
            node[key] = entry[field]
    trail = [("Dolfo", "/")]
    if kind == "article":
        node["headline"] = title
        trail.append(("Dolfo Writes", "/posts/"))
    elif kind == "project":
        node["mainEntity"] = {"@type": "Project", "name": title, "url": url}
        trail.append(("Dolfo Codes", "/projects/"))
    elif kind != "page":
        trail.append(("Lab", "/lab/"))
    trail.append((title, entry["route"]))
    crumbs = [{"@type": "ListItem", "position": i, "name": name, "item": ORIGIN + route}
              for i, (name, route) in enumerate(trail, 1)]
    return {"@context": "https://schema.org", "@graph": [
        node, {"@type": "BreadcrumbList", "itemListElement": crumbs}]}


MIRROR_CATALOG = "/knowledge/markdown.json"


def mirror_paths(resources):
    return {entry["route"]: "/knowledge/content/" + entry["id"] + ".md"
            for entry in resources if entry.get("markdownApproved") is True and entry["type"] != "page"}


def check_knowledge(root, resources, expected):
    def linked(a, b):
        return b["id"] in a["related"] + a["projects"]

    mirrors = mirror_paths(resources)
    approved = []
    rows = []
    projects = []
    for entry in resources:
        row = {k: v for k, v in entry.items() if k not in ("route", "markdownApproved", "references", "tags", "summaryOnly", "group")}
        row["canonical"] = ORIGIN + entry["route"]
        row["author"] = {"id": entry["author"], "name": AUTHORS[entry["author"]]["name"]}
        rows.append(row)
        path = mirrors.get(entry["route"])
        if path:
            approved.append(dict(id=entry["id"], markdownUrl=ORIGIN + path))
            try:
                raw = (root / path[1:]).read_text()
                start, data, end, body = raw.split("\n", 3)
                header = json.loads(data, object_pairs_hook=unique_object)
                fields = ("id", "type", "language", "title", "canonical", "author",
                          "publishedAt", "updatedAt", "lifecycle")
                if (start != "---" or end != "---" or not body.strip() or not isinstance(header, dict)
                        or header.get("version") != 1
                        or any(header.get(k) != row.get(k) for k in fields)
                        or header.get("references") != entry.get("references", [])):
                    yield f"{path}: inconsistent Markdown attribution"
            except (OSError, ValueError):
                yield f"{path}: invalid Markdown"
        if entry["type"] == "project":
            projects.append(dict(id=entry["id"], canonical=row["canonical"], lifecycle=entry["lifecycle"],
                                 resourceIds=[r["id"] for r in resources if linked(entry, r) or linked(r, entry)]))
    topics = []
    for key, name in TOPICS.items():
        ids = [r["id"] for r in resources if key in r["topics"]]
        if ids:
            topics.append(dict(id=key, name=name, canonical=f"{ORIGIN}/topics/{key}/", resourceIds=ids))
    catalogs = CATALOGS + ([MIRROR_CATALOG] if approved else [])
    for path, key, items in zip(catalogs, ("resources", "topics", "projects", "mirrors"), (rows, topics, projects, approved)):
        try:
            doc = json.loads((root / path[1:]).read_text(), object_pairs_hook=unique_object)
            if doc != {"version": 1, key: items} or type(doc["version"]) is not int:
                yield f"{path}: inconsistent knowledge catalog"
        except (OSError, ValueError):
            yield f"{path}: missing or malformed knowledge catalog"
    paths = ["/agents/", *catalogs, "/posts/", "/projects/", "/lab/", "/about/"]
    if (root / "llms.txt").is_file():
        raw = (root / "llms.txt").read_text()
        urls = re.findall(r"^- \[[^\]\n]+\]\(([^)]+)\)$", raw, re.M)
        if (urls != [ORIGIN + p for p in paths if p in expected or p in catalogs]
                or raw.count("](") != len(urls) or raw.count("https://") != len(urls) or ".md" in raw):
            yield "invalid discovery manifest"


def compatibility(resources):
    posts = [r for r in resources if r["type"] == "article"]
    tags = {}
    feeds = {"/": posts, "/posts/": posts, "/categories/": []}
    for post in posts:
        for title in post.get("tags", []):
            slug = title.lower().replace(" ", "-")
            if re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
                path = f"/tags/{slug}/"
                tags[path] = dict(route=path, title=title)
                feeds.setdefault(path, []).append(post)
    feeds["/tags/"] = [tags[path] for path in sorted(tags)]
    return feeds


def check_xml(root, expected, resources, feeds):
    ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
    dates = {r["route"]: r.get("updatedAt") or r.get("publishedAt") for r in resources}
    try:
        tree = ET.parse(root / "sitemap.xml").getroot()
        rows = [(node.findtext(ns + "loc"), node.findtext(ns + "lastmod")) for node in tree]
        if (tree.tag != ns + "urlset" or any(node.tag != ns + "url" or
                [x.tag for x in node] not in ([ns + "loc"], [ns + "loc", ns + "lastmod"]) for node in tree)
                or rows != [(ORIGIN + path, dates.get(path)) for path in sorted(expected)]):
            yield "invalid sitemap coverage or lastmod"
    except (OSError, ET.ParseError):
        yield "missing or malformed sitemap"

    for route, entries in feeds.items():
        path = route + "index.xml"
        try:
            rss = ET.parse(root / path[1:]).getroot()
        except (OSError, ET.ParseError):
            yield f"{path}: missing or malformed RSS"
            continue
        channel = rss.find("channel")
        atom = "{http://www.w3.org/2005/Atom}link"
        if (rss.tag != "rss" or rss.get("version") != "2.0" or len(rss) != 1 or channel is None
                or channel.findtext("link") != ORIGIN + route or not channel.findtext("title")
                or not channel.findtext("description") or channel.find(atom) is None
                or channel.find(atom).attrib != dict(href=ORIGIN + path, rel="self", type="application/rss+xml")
                or [x.tag for x in channel] != ["title", "link", "description", atom] + ["item"] * len(entries)):
            yield f"{path}: invalid RSS channel"
            continue
        for item, entry in zip(channel.findall("item"), entries):
            link = ORIGIN + entry["route"]
            fields = dict(title=entry["title"], link=link, guid=link)
            if entry.get("publishedAt"):
                date = datetime.fromisoformat(entry["publishedAt"])
                date = date.astimezone(timezone.utc) if date.tzinfo else date.replace(tzinfo=timezone.utc)
                fields["pubDate"] = format_datetime(date, usegmt=True)
            if entry.get("summary"):
                fields["description"] = html.escape(entry["summary"]).replace("&#x27;", "&#39;")
            if ([(x.tag, x.text) for x in item] != list(fields.items()) or any(len(x) for x in item)
                    or item.find("guid").get("isPermaLink") != "true"):
                yield f"{path}: inconsistent RSS item"


def keep_reading(entry, resources):
    linked = entry["projects"] + entry["related"]
    others = [r for r in resources if r["id"] != entry["id"]]
    ranked = [r["route"] for key in linked for r in others if r["id"] == key]
    ranked += [r["route"] for r in others if entry["id"] in r["projects"] + r["related"]]
    ranked += [r["route"] for r in others if r["type"] == "article" and r.get("group") == entry.get("group")]
    return list(dict.fromkeys(ranked))[:3]


def check_site(root, manifest):
    resources = manifest["resources"]
    routes = [a["route"] for a in resources]
    if not resources or len(set(routes)) != len(routes) or len({a["id"] for a in resources}) != len(routes):
        yield "missing articles or duplicate published URL or ID"
        return
    prefixes = {"article": "/posts/", "project": "/projects/", "experiment": "/lab/",
                "playbook": "/lab/playbooks/", "page": "/"}
    for entry in resources:
        kind = entry["type"]
        if entry.get("author") not in AUTHORS:
            yield "unknown resource author"
            return
        if kind not in prefixes or not re.fullmatch(prefixes[kind] + r"[a-z0-9]+(?:-[a-z0-9]+)*/", entry["route"]):
            yield "invalid resource route"
            return
        if kind != "page" and not entry.get("publishedAt"):
            yield "missing publication date"
            return

    def of_type(kind):
        return [r["route"] for r in resources if r["type"] == kind]

    articles = of_type("article")
    projects = sorted(of_type("project"), key=lambda route: next(
        (i for i, name in enumerate(PROJECTS) if route == f"/projects/{name}/"), len(PROJECTS)))
    lab = of_type("experiment") + of_type("playbook")
    if not articles:
        yield "missing articles"
    if any(topic not in TOPICS for r in resources for topic in r["topics"]):
        yield "invalid topic"
        return

    def order(article):
        if not article.get("publishedAt"):
            return (float("inf"), article["id"])
        value = datetime.fromisoformat(article["publishedAt"])
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return (-value.timestamp(), article["id"])

    if resources != sorted(resources, key=order):
        yield "incorrect chronology"
    generated = {"/agents/", "/", "/posts/"}
    writes = [r["route"] for group in GROUPS for r in resources
              if r["type"] == "article" and r.get("group") == group]
    if sorted(writes) != sorted(articles):
        yield "article without a known group"
    marks = [r["id"] in FEATURED for route in writes for r in resources if r["route"] == route]
    # Search holds articles, then projects in the owner's order, then Lab entries.
    rest = [r for r in resources if r["type"] in ("experiment", "playbook")]
    searchable = [r for route in articles + projects for r in resources if r["route"] == route] + rest
    listings = {"/posts/": writes, "/search/": [r["route"] for r in searchable]}
    picks = [r["route"] for name in FEATURED for r in resources if r["id"] == name and r["type"] == "article"]
    listings["/"] = picks + projects[:3] + [r for r in routes if r == "/about/"]
    if projects:
        generated.add("/projects/")
        listings["/projects/"] = projects
    if lab:
        generated.add("/lab/")
        listings["/lab/"] = lab
    mirrors = mirror_paths(resources)
    artifacts = ARTIFACTS + ([MIRROR_CATALOG, *mirrors.values()] if mirrors else [])
    feeds = compatibility(resources)
    feed_paths = {route + "index.xml" for route in feeds}
    artifacts += ["/404.html", "/sitemap.xml", *feed_paths]
    expected = generated | {"/search/", *routes}
    if (sorted(generated) != sorted(manifest["generated"]) or manifest["utilities"] != ["/search/"]
            or set(routes) & {"/search/", "/projects/", "/lab/", "/lab/playbooks/", *generated}
            or sorted(manifest["artifacts"]) != sorted(artifacts)):
        yield "invalid generated routes or artifacts"
    primary = [("/", None), *((r, name) for r, name in (
        ("/posts/", "Dolfo Writes"), ("/projects/", "Dolfo Codes"), ("/about/", "Dolfo About")) if r in expected)]
    marked = {r for r, _ in primary} | {"/search/", "/agents/", "/privacy/"}
    footer = [(href, text) for href, text in FOOTER if href != "/privacy/" or href in expected]
    for path in (THEME, READING, SEARCH, STYLES, *FONTS):
        file = root / path[1:]
        source = re.sub(r"\.[0-9a-f]{16}\.", ".", path[1:])
        if not file.is_file() or file.read_bytes() != (SOURCE / source).read_bytes():
            yield f"unexpected or missing asset {path}"
    assets = set(manifest["assets"])
    files = {"/" + p.relative_to(root).as_posix() for p in root.rglob("*") if p.is_file()}
    if files != {r + "index.html" for r in expected} | assets | set(artifacts):
        yield "file set differs from manifest"
    yield from check_xml(root, expected, resources, feeds)
    yield from check_knowledge(root, resources, expected)
    permitted = {"/knowledge/content/workchoir-origin.md"} if any(
        r["id"] == "workchoir-origin" and r["type"] == "article" for r in resources) else set()
    if (set(mirrors.values()) != permitted
            or {f for f in files if f.lower().endswith((".md", ".markdown"))} != permitted):
        yield "unauthorized or missing Markdown mirror"
    markers = disclosure_markers(projects)
    assets &= files
    for file in files:
        path = root / file[1:]
        raw = path.read_bytes().lower()
        if any(marker in raw or marker in file.lower().encode() for marker in markers):
            yield f"{file}: private marker"
        if not raw:
            yield f"{file}: empty file"
        if file.endswith(".svg"):
            error = check_svg(path)
            if error:
                yield f"{file}: {error}"

    pages = {r: Page(root / r[1:] / "index.html") for r in expected if r + "index.html" in files}
    if "/404.html" in files:
        pages["/404.html"] = Page(root / "404.html")
    for route, page in pages.items():
        section = "/" if route == "/" else "/" + route.split("/")[1] + "/"
        state = "page" if route == "/" or section == route else "location"
        if (page.primary != primary or [tuple(link) for link in page.footer] != footer
                or page.theme_buttons != 1
                or page.current != ([(section, state)] if section in marked else [])
                or ("link", "#site:main") not in page.references or page.h1_count != 1
                or page.styles != [STYLES]):
            yield f"{route}: invalid navigation or stylesheet"
        if page.icons != ICONS:
            yield f"{route}: missing or unexpected site icon"
        if (page.indexes != [
                dict(rel="index", type="application/json", href=CATALOGS[0]),
                dict(rel="alternate", type="application/rss+xml", title="Dolfo Writes", href="/index.xml")]
                or ("link", "/agents/") not in page.references
                or (route == "/agents/" and not set(DISCOVERY).issubset(page.main_links))):
            yield f"{route}: invalid discovery links"
        visible = any("/knowledge/content/" in ref for _, ref in page.references)
        if visible or page.markdown != ([mirrors[route]] if route in mirrors else []):
            yield f"{route}: inconsistent Markdown links"
        if page.main_links.count(MIRROR_CATALOG) != int(bool(mirrors) and route == "/agents/"):
            yield f"{route}: inconsistent Markdown catalog link"
        if route.startswith("/projects/") and not valid_project_links(route, page, projects):
            yield f"{route}: unapproved or missing project link"
        if route not in routes and page.metadata:
            yield f"{route}: unexpected JSON-LD"
        allowed = [[{"src": THEME}, ""]]
        if route == "/search/":
            allowed.append([{"type": "module", "src": SEARCH}, ""])
        elif route in routes and (page.code or (route in articles and page.toc)):
            allowed.append([{"type": "module", "src": READING}, ""])
        if page.scripts != allowed:
            yield f"{route}: unexpected script or missing required script"
        if route in routes:
            targets = ["#" + (h or "") for tag, h in page.headings if tag == "h2"]
            # Articles carry the list twice: beside the text and folded above it.
            # Project pages and Dolfo About are short and have none.
            copies = 2 if route in articles else 0 if route in projects or route == "/about/" else 1
            if not all(h for _, h in page.headings) or page.toc != (targets * copies if len(targets) >= 3 else []):
                yield f"{route}: invalid table of contents"
        if route in listings:
            linked = [ref for ref in page.main_links if ref in routes]
            if linked != listings[route]:
                yield f"{route}: incorrect resource listing"
        if route == "/posts/" and page.featured != marks:
            yield "incorrect featured articles"
        if not page.title.strip() or page.landmarks or page.canonicals != ([] if route == "/404.html" else [ORIGIN + route]):
            yield f"{route}: invalid heading, landmarks or canonical"
        for error in page.errors:
            yield f"{route}: {error}"
        for kind, ref in page.references:
            if kind == "link" and ref == EMAIL:
                continue
            url = urlsplit(urljoin(ORIGIN + route, ref))
            if url.scheme != "https" or ref.startswith("//"):
                yield f"{route}: unsafe {kind}"
                continue
            if url.netloc != "dolfo.codes" and kind == "link":
                continue
            dest = unquote(url.path)
            if dest == "/404.html" and not ref.startswith("#"):
                yield f"{route}: link to error page"
            if not ref.strip() or url.netloc != "dolfo.codes" or (
                dest not in assets and (kind == "image" or (dest not in pages and dest not in feed_paths and dest not in DISCOVERY and dest != MIRROR_CATALOG and dest not in mirrors.values()))
            ):
                yield f"{route}: missing {kind} target {ref!r}"
            elif url.fragment and dest in pages and unquote(url.fragment) not in pages[dest].ids:
                yield f"{route}: missing link fragment {ref!r}"

    by_id = {r["id"]: r for r in resources}
    for entry in resources:
        route = entry["route"]
        page = pages.get(route)
        if not page or page.title != entry["title"] or not valid_resource_body(entry, page):
            yield f"{route}: expected resource title and body"
            continue
        project = entry["type"] == "project"
        about = route == "/about/"
        if (page.metadata != [structured(entry)] or page.languages != [entry["language"]]
                or not (project or about) and not any(re.split(" · | on ", t)[0] == "By " + AUTHORS[entry["author"]]["name"] for t in page.text)
                or page.topic_links
                or (entry.get("summary") and not about and entry["summary"] not in page.text)):
            yield f"{route}: inconsistent JSON-LD or visible metadata"
        # Project dates stay in the page's structured data.
        if page.dates != ([] if project else [entry[key] for key in ("publishedAt", "updatedAt") if entry.get(key)]):
            yield f"{route}: incorrect resource dates"
        if project and not valid_lifecycle(entry.get("lifecycle"), page):
            yield f"{route}: invalid lifecycle"
        if any(by_id.get(t, {}).get("type") != "project" for t in entry["projects"]):
            yield f"{route}: invalid project relationship"
        if "translationOf" in entry:
            original = by_id.get(entry["translationOf"])
            if (not original or original["route"] not in page.main_links or original["type"] != entry["type"]
                    or original["language"] == entry["language"] or "translationOf" in original):
                yield f"{route}: invalid translation"
        if (project or about or route == "/privacy/" or entry["type"] == "article") and page.descriptions != (
                [entry["summary"]] if entry.get("summary") else []):
            yield f"{route}: description differs from summary"
        if entry["type"] == "article":
            if page.keep != keep_reading(entry, resources):
                yield f"{route}: incorrect Keep reading list"
        # Keep reading stops at three, so an article may leave out a relationship.
        for target in entry["related"] + entry["projects"]:
            dest = by_id.get(target, {}).get("route")
            if (dest == route or dest not in pages
                    or (entry["type"] != "article" and dest not in page.main_links)
                    or (by_id[target]["type"] != "article" and route not in pages[dest].main_links)):
                yield f"{route}: invalid relationship"

    named = {route for route, page in pages.items() if "Rodolfo" in " ".join(page.text)}
    if named - {"/about/", "/privacy/"}:
        yield "full name outside Dolfo About and Privacy"

    if "/index.json" in files:
        index = json.loads((root / "index.json").read_text(encoding="utf-8"))
        if not isinstance(index, list) or len(index) != len(searchable):
            yield "search count mismatch"
            return
        for row, article in zip(index, searchable):
            if (not isinstance(row, dict) or set(row) != {"title", "permalink", "summary", "content",
                                                            "type", "topics", "language", "terms"}
                    or any(row[key] != article[key] for key in ("type", "topics", "language"))
                    or (article.get("summaryOnly") and (row.get("summary") != article.get("summary")
                                                        or row.get("content") != article.get("summary")))
                    or row.get("permalink") != ORIGIN + article["route"] or row.get("title") != article["title"]
                    or not all(isinstance(row.get(k), str) and row[k].strip() for k in ("summary", "content"))):
                yield "invalid search record"
                continue
            terms = {}
            for field, weight in (("content", 1), ("summary", 4), ("title", 8)):
                terms.update(dict.fromkeys(re.findall(r"[^\W_]+", row[field].lower()), weight))
            if row["terms"] != terms or any(type(v) is not int for v in row["terms"].values()):
                yield "invalid search record weights"


if __name__ == "__main__":
    build = Path(sys.argv[1])
    manifest = json.loads((build / "manifest.json").read_text(encoding="utf-8"))
    errors = sorted(set(check_site(build / "www", manifest)))
    if errors:
        sys.exit("\n".join(errors))
    print(f"Checked {len(manifest['resources'])} published resources, catalogs, JSON-LD, base routes, search, assets and links.")
