"""Independently verify one offline build and its private manifest."""
from datetime import datetime, timezone
from email.utils import format_datetime
import html
import json
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

ORIGIN = "https://dolfo.codes"


CATALOGS = ["/knowledge/index.json", "/knowledge/topics.json", "/knowledge/projects.json"]
DISCOVERY = [*CATALOGS, "/llms.txt"]
ARTIFACTS = ["/assets/theme.js", "/assets/reading.js", "/assets/search.js", "/assets/site.css", "/index.json", *DISCOVERY]
DATA = Path(__file__).parent.parent / "data"
AUTHORS = json.loads((DATA / "authors.json").read_text())
TOPICS = json.loads((DATA / "topics.json").read_text())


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
    "/projects/ai-hub-house/": [("https://www.aihub.house/", "Website")],
    "/projects/workchoir/": [
        ("https://github.com/WorkChoir/workchoir", "Repository"),
        ("https://workchoir.github.io/workchoir/", "Documentation"),
        ("https://github.com/WorkChoir/workchoir/issues/new/choose", "Open an issue"),
    ],
}


def valid_project_links(route, page):
    return page.external_target is None and page.external_links == PROJECT_LINKS.get(route, [])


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
            and f"Project status · {LIFECYCLES[status]}" in page.text)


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
        self.main = ET.Element("main")
        self.stack = []
        self.ids = set()
        self.headings = []
        self.toc = []
        self.nav = None
        self.primary = []
        self.secondary = []
        self.current = []
        self.styles = []
        self.scripts = []
        self.metadata = []
        self.languages = []
        self.indexes = []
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
        self.reading_time = False
        self.paragraph = None
        self.errors = []
        self.feed(path if isinstance(path, str) else path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        if len(attrs) != len(dict(attrs)):
            self.errors.append("duplicate attribute")
        attrs = dict(attrs)
        if tag == "main":
            self.stack = [self.main]
        elif self.stack:
            child = ET.SubElement(self.stack[-1], tag, attrs)
            if tag not in ("br", "img", "hr", "input", "source", "wbr", "col", "track"):
                self.stack.append(child)
        if tag in ("html", "body", "main") and concealed(tag, attrs):
            self.errors.append("hidden content")
        if tag == "section" and "article" in self.landmarks:
            self.has_section = True
        if tag == "p" and "article" in self.landmarks:
            self.paragraph = attrs.get("class")
        if tag == "html":
            self.languages.append(attrs.get("lang"))
        if tag == "link" and attrs.get("rel") != "canonical" and attrs.get("rel") != "stylesheet":
            self.indexes.append(attrs)
        if tag == "a" and self.nav == "Topics":
            self.topic_links.append(attrs.get("href"))
        if tag == "h1":
            self.h1_count += 1
        if tag == "nav":
            self.nav = attrs.get("aria-label")
        if tag == "a" and self.nav in ("Primary", "Secondary"):
            links = self.primary if self.nav == "Primary" else self.secondary
            links.append(attrs.get("href"))
            if "aria-current" in attrs:
                self.current.append((attrs.get("href"), attrs["aria-current"]))
        if tag == "a" and self.nav == "On this page":
            self.toc.append(attrs.get("href"))
        if tag in ("h2", "h3", "h4", "h5", "h6") and "section" in self.landmarks:
            self.headings.append(attrs.get("id"))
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
            if not href.startswith(("/", "#")) or href.startswith("//"):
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
        if self.stack:
            parent = self.stack[-1]
            if len(parent):
                parent[-1].tail = (parent[-1].tail or "") + data
            else:
                parent.text = (parent.text or "") + data
        self.text.append(data)
        if self.paragraph == "meta" and " min read" in data:
            self.reading_time = True
        if self.paragraph == "lead":
            self.leads.append(data)
        if self.landmarks == ["main", "article", "section"] and data.strip():
            self.has_body = True
        if "main" in self.landmarks and "h1" in self.landmarks:
            self.title += data

    def handle_endtag(self, tag):
        if self.stack and self.stack[-1].tag == tag:
            self.stack.pop()
        if tag == "a" and self.external_target is not None:
            self.external_links.append((self.external_target, self.link_text))
            self.external_target = None
        if tag == "p":
            self.paragraph = None
        if tag == "nav":
            self.nav = None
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
    trail = [("Home", "/")]
    if kind == "article":
        node["headline"] = title
        trail.append(("Writing", "/posts/"))
    elif kind == "project":
        node["mainEntity"] = {"@type": "Project", "name": title, "url": url}
        trail.append(("Projects", "/projects/"))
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
        row = {k: v for k, v in entry.items() if k not in ("route", "markdownApproved", "references", "tags", "summaryOnly")}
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
    paths = ["/agents/", *catalogs, "/posts/", "/topics/", "/projects/", "/lab/", "/about/"]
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


def check_evidence(pages, evidence, resources):
    """Check the rendered document independently of the TypeScript templates."""
    home, guide = pages["/"].main, pages["/agents/"].main
    journey = home.find("./div[@class='journey']")
    if journey is None or "/#approach" not in pages["/agents/"].main_links:
        yield "missing approach journey"
        return

    fields = {"data-revision", "data-attribution", "data-status", "data-source",
              "data-author", "data-verification", "data-outcome", "data-entry", "data-kind"}
    for root in (home, guide):
        level = 0
        for node in root.iter():
            if node.tag in ("h1", "h2", "h3", "h4", "h5", "h6"):
                if int(node.tag[1]) > level + 1:
                    yield "skipped evidence heading"
                level = int(node.tag[1])
            if (node.tag == "div" and node.get("class") == "handoff"
                    and not any("id" in n.attrib or n.tag == "a" for n in node.iter())):
                continue
            if any(k.startswith("data-") and k not in fields for k in node.attrib):
                yield "unexpected evidence attribute"
            if concealed(node.tag, node.attrib):
                yield "hidden evidence"

    def text(node):
        return " ".join("".join(node.itertext()).split()) if node is not None else ""

    def dates(node):
        return [(t.get("datetime"), text(t)) for t in node.iter("time")]

    def expected_dates(*values):
        return [(v, v[:10]) for v in values if v]

    def links(node):
        return [a.get("href") for a in node.iter("a")]

    def indexed(prefix):
        return {n.get("id")[len(prefix):]: n for n in home.iter()
                if n.get("id", "").startswith(prefix)}

    profile = evidence["profile"]
    example = next(iter(evidence["articles"]), None)
    claims = indexed("claim-")
    sources = indexed("source-")
    profiles = indexed("profile-")
    articles = indexed("article-")
    if not profile:
        if (claims or sources or profiles or articles or journey.get("data-revision")
                or any((h or "").startswith(("/#claim-", "/#profile-", "/#decision", "/#example"))
                       for h in links(guide))):
            yield "unexpected evidence"
        return

    revision = evidence["revision"]
    identity = profiles.get(profile["id"])
    if (identity is None or len(profiles) != 1 or journey.get("data-revision") != revision
            or "/#profile-" + profile["id"] not in links(guide)
            or any("Evidence revision " + revision not in text(n) for n in (identity, guide))
            or any(value and value not in text(identity)
                   for value in (profile["displayName"], profile["role"], profile["bio"]))
            or dates(identity) != expected_dates(profile["reviewedAt"])
            or links(identity) != ["#source-" + key for key in profile["evidenceIds"]]):
        yield "inconsistent evidence profile or revision"

    records = {r["id"]: r for r in resources}
    by_id = {s["id"]: s for s in evidence["sources"]}
    expected = list(profile["approachClaims"])
    used = set(profile["evidenceIds"])
    if set(articles) != ({example["id"]} if example else set()):
        yield "wrong featured article"
        return
    if example:
        article = articles[example["id"]]
        row = records.get(example["id"])
        card = article.find("./section[@class='feature']")
        decision = article.find(".//dl[@class='decision']")
        if (card is None or decision is None or row is None
                or card.find("aside") is None or card.find("div") is None):
            yield "missing example or decision"
            return
        used.update([example["sourceId"], *example["relatedEvidenceIds"]])
        original = example["canonicalUrl"]
        note = card.find("aside")
        primary = by_id[example["sourceId"]]
        target = "/posts/" if example["verification"] == "unavailable" else primary["url"]
        if (note.get("data-source") != primary["id"] or text(note.find("p")) != primary["supportScope"]
                or dates(note) != expected_dates(primary["observedAt"])
                or links(note) != [target, "#source-" + primary["id"]]):
            yield "wrong example source"
        related = article.findall("./ul/li/a")
        if ([(a.get("data-source"), a.get("href"), text(a)) for a in related]
                != [(k, by_id[k]["url"], by_id[k]["title"]) for k in example["relatedEvidenceIds"]]):
            yield "wrong related evidence"
        if (article.get("data-author") != profile["id"] or row["author"] != example["authorId"]
                or example["authorId"] != profile["id"] or row["type"] != "article"
                or article.get("data-verification") != example["verification"]
                or example["revision"] != revision or profile["revision"] != revision
                or not {"/#example", "/#decision"}.issubset(links(guide))
                or example["title"] != row["title"] or text(card.find(".//h3")) != row["title"]
                or example["topics"] != row["topics"]
                or example["publishedAt"] != row.get("publishedAt")
                or example["modifiedAt"] != row.get("updatedAt")
                or dates(card.find("div")) != expected_dates(row.get("publishedAt"), row.get("updatedAt"))
                or (example["summary"] and (example["summary"] != row.get("summary")
                                            or example["summary"] not in text(card)))
                or (original and (original != ORIGIN + row["route"] or original not in links(article)))
                or (not original and ORIGIN + row["route"] in links(article))
                or decision.get("data-outcome") != example["outcome"]["status"]):
            yield "inconsistent featured article"
        rows = [("Situation", [example["situation"]]), ("Choice", [example["decision"]]),
                ("Alternatives", example["alternatives"]), ("Benefit", [example["benefit"]]),
                ("Cost", [example["cost"]]), ("Outcome", [example["outcome"]["claim"]])]
        if len(decision) != len(rows):
            yield "missing decision fields"
        for field, (label, values) in zip(decision, rows):
            items = [c for c in values if c]
            expected.extend(items)
            value = field.find("dd")
            missing = ("Not reported in the original article" if label == "Outcome"
                       and example["outcome"]["status"] == "not-reported" else "Unknown")
            if (value is None or text(field.find("dt")) != label
                    or [n.get("id") for n in value] != ["claim-" + c["id"] for c in items]
                    or (not items and text(value) != missing)):
                yield "wrong decision field " + label

    ids = [c["id"] for c in expected]
    if (list(claims) != ids or [h for h in links(guide) if (h or "").startswith("/#claim-")]
            != ["/#claim-" + key for key in ids]):
        yield "wrong evidence anchors"
        return
    for claim in expected:
        node = claims[claim["id"]]
        used.update(claim["sourceIds"])
        locator = claim["supportLocator"]
        fragment = locator if locator.startswith("#") else ""
        label = "Author’s account" if claim["attribution"] == "author-assertion" else "Editorial interpretation"
        citations = node.findall("a[@data-source]")
        paragraph = node.find("p")
        display_locator = fragment or "“" + locator + "”"
        if (node.get("data-attribution") != claim["attribution"] or paragraph is None
                or (paragraph.tail or "").strip() != label + " ·"
                or [(text(a), a.get("href")) for a in node.findall("a") if not a.get("data-source")]
                != [(key, "#source-" + key) for key in claim["sourceIds"]]
                or [(t.tail or "").strip().removesuffix(" ·") for t in node.findall("time")]
                != ["· " + display_locator] * len(claim["sourceIds"])
                or node.get("data-status") != claim["status"] or claim["revision"] != revision
                or paragraph.text != claim["text"] or len(paragraph)
                or [a.get("data-source") for a in citations] != claim["sourceIds"]
                or dates(node) != expected_dates(*(by_id[k]["observedAt"] for k in claim["sourceIds"]))):
            yield "inconsistent claim " + claim["id"]
        for link in citations:
            source = by_id.get(link.get("data-source"))
            if (not source or source["verification"] != "article-text-checked"
                    or link.get("href") != source["url"] + fragment or text(link) != source["title"]):
                yield "mismatched citation"
                continue
            page = pages.get(urlsplit(source["url"]).path)
            prose = page.main.find(".//section[@class='prose']") if page else None
            if (prose is None or any(concealed(n.tag, n.attrib) and (text(n) or n.get("id"))
                                     for n in prose.iter())
                    or (fragment and fragment[1:] not in page.headings)
                    or (not fragment and locator not in text(prose))):
                yield "missing original passage"

    if set(sources) != used:
        yield "wrong source list"
        return
    for key, node in sources.items():
        s = by_id[key]
        row = records.get(s["entryId"])
        if (s["revision"] != revision or text(node.find("code")) != key
                or node.get("data-entry") != s["entryId"] or node.get("data-kind") != s["kind"]
                or node.get("data-verification") != s["verification"]
                or s["supportScope"] not in text(node) or s["title"] not in text(node)
                or dates(node) != expected_dates(s["observedAt"])
                or links(node) != ([] if s["verification"] == "unavailable" else [s["url"]])
                or (s["kind"] == "original-article" and (not row or s["url"] != ORIGIN + row["route"]
                                                         or s["title"] != row["title"]))):
            yield "inconsistent evidence source " + key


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
    projects = of_type("project")
    lab = of_type("experiment") + of_type("playbook") + [
        r["route"] for r in resources if r["type"] == "article" and r["id"] == "docker-sandboxes"]
    if not articles:
        yield "missing articles"
    groups = {}
    for article in resources:
        for topic in article["topics"]:
            if topic not in TOPICS:
                yield "invalid topic"
                return
            groups.setdefault(f"/topics/{topic}/", []).append(article["route"])

    def order(article):
        if not article.get("publishedAt"):
            return (float("inf"), article["id"])
        value = datetime.fromisoformat(article["publishedAt"])
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return (-value.timestamp(), article["id"])

    if resources != sorted(resources, key=order):
        yield "incorrect chronology"
    generated = {"/agents/", "/", "/posts/", "/posts/archive/", "/topics/", *groups}
    listings = {**groups, "/posts/archive/": articles, "/search/": routes}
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
    for route, items in feeds.items():
        if route.startswith(("/categories/", "/tags/")):
            generated.add(route)
            listings[route] = [item["route"] for item in items]
    expected = generated | {"/search/", *routes}
    if (sorted(generated) != sorted(manifest["generated"]) or manifest["utilities"] != ["/search/"]
            or set(routes) & {"/search/", "/projects/", "/lab/", "/lab/playbooks/", *generated}
            or sorted(manifest["artifacts"]) != sorted(artifacts)):
        yield "invalid generated routes or artifacts"
    primary = ["/", "/#approach", "/posts/"]
    secondary = [r for r in ("/projects/", "/lab/", "/topics/", "/about/", "/search/")
               if r in expected]
    for path in ("assets/theme.js", "assets/reading.js", "assets/search.js", "assets/site.css"):
        file = root / path
        if not file.is_file() or file.read_bytes() != (Path(__file__).parent.parent / path).read_bytes():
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
    if "/" in pages and "/agents/" in pages:
        yield from check_evidence(pages, manifest["evidence"], resources)
    for route, page in pages.items():
        section = "/#approach" if route == "/" else "/" + route.split("/")[1] + "/"
        state = "page" if route == "/" or section == route else "location"
        if (page.primary != primary or page.secondary != secondary
                or page.current != ([(section, state)] if section in primary + secondary else [])
                or ("link", "#site:main") not in page.references or page.h1_count != 1
                or page.styles != ["/assets/site.css"]):
            yield f"{route}: invalid navigation or stylesheet"
        if (page.indexes != [
                dict(rel="index", type="application/json", href=CATALOGS[0]),
                dict(rel="alternate", type="application/rss+xml", title="Writing", href="/index.xml")]
                or ("link", "/agents/") not in page.references
                or (route == "/agents/" and not set(DISCOVERY).issubset(page.main_links))):
            yield f"{route}: invalid discovery links"
        advertised = [ref for _, ref in page.references if "/knowledge/content/" in ref]
        if advertised != ([mirrors[route]] if route in mirrors else []):
            yield f"{route}: inconsistent Markdown links"
        if page.main_links.count(MIRROR_CATALOG) != int(bool(mirrors) and route == "/agents/"):
            yield f"{route}: inconsistent Markdown catalog link"
        if route.startswith("/projects/") and not valid_project_links(route, page):
            yield f"{route}: unapproved or missing project link"
        if route not in routes and page.metadata:
            yield f"{route}: unexpected JSON-LD"
        allowed = [[{"src": "/assets/theme.js"}, ""]]
        if route == "/search/":
            allowed.append([{"type": "module", "src": "/assets/search.js"}, ""])
        elif route in routes and page.code:
            allowed.append([{"type": "module", "src": "/assets/reading.js"}, ""])
        if page.scripts != allowed:
            yield f"{route}: unexpected script or missing required script"
        if route in routes:
            targets = ["#" + (h or "") for h in page.headings]
            if not all(page.headings) or page.toc != (targets if len(targets) >= 2 else []):
                yield f"{route}: invalid table of contents"
        if route in listings:
            linked = [ref for ref in page.main_links if ref in routes or (route == "/tags/" and ref.startswith("/tags/") and ref.endswith("/"))]
            if linked != listings[route]:
                yield f"{route}: incorrect resource listing"
        if route == "/topics/":
            if {ref for _, ref in page.references if ref in groups} != set(groups):
                yield "incomplete topic directory"
        if not page.title.strip() or page.landmarks or page.canonicals != ([] if route == "/404.html" else [ORIGIN + route]):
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
        if (page.metadata != [structured(entry)] or page.languages != [entry["language"]]
                or not any(t.split(" · ", 1)[0] == "By " + AUTHORS[entry["author"]]["name"] for t in page.text)
                or page.topic_links != [f"/topics/{topic}/" for topic in entry["topics"]]
                or (entry.get("summary") and entry["summary"] not in page.text)):
            yield f"{route}: inconsistent JSON-LD or visible metadata"
        if page.dates != [entry[key] for key in ("publishedAt", "updatedAt") if entry.get(key)]:
            yield f"{route}: incorrect resource dates"
        if entry["type"] == "project" and not valid_lifecycle(entry.get("lifecycle"), page):
            yield f"{route}: invalid lifecycle"
        if any(by_id.get(t, {}).get("type") != "project" for t in entry["projects"]):
            yield f"{route}: invalid project relationship"
        if "translationOf" in entry:
            original = by_id.get(entry["translationOf"])
            if (not original or original["route"] not in page.main_links or original["type"] != entry["type"]
                    or original["language"] == entry["language"] or "translationOf" in original):
                yield f"{route}: invalid translation"
        for target in entry["related"] + entry["projects"]:
            dest = by_id.get(target, {}).get("route")
            if (dest == route or dest not in pages or dest not in page.main_links
                    or route not in pages[dest].main_links):
                yield f"{route}: invalid relationship"

    if "/index.json" in files:
        index = json.loads((root / "index.json").read_text(encoding="utf-8"))
        if not isinstance(index, list) or len(index) != len(routes):
            yield "search count mismatch"
            return
        for row, article in zip(index, resources):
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
