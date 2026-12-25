import json
import tempfile
import unittest
from pathlib import Path

from check_generated import Page, valid_project_links, valid_resource_body, valid_lifecycle
from check_generated import ICONS, THEME, READING, SEARCH, STYLES
from check_generated import check_site, keep_reading, ORIGIN, ARTIFACTS, FONTS, FOOTER, THEME_BUTTON, DISCOVERY, CATALOGS, structured


class GeneratedSiteTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        route = "/posts/example/"
        self.manifest = {"resources": [{"route": route, "id": "example", "title": "Post", "language": "en", "topics": ["quality"],
                                        "publishedAt": "2026-01-01", "type": "article", "group": "building", "related": [], "author": "dolfo", "projects": []}],
                         "generated": ["/agents/", "/", "/posts/"],
                         "utilities": ["/search/"],
                         "artifacts": ARTIFACTS + ["/404.html", "/sitemap.xml", "/index.xml", "/posts/index.xml", "/tags/index.xml", "/categories/index.xml"],
                         "assets": ["/image.svg"]}
        (self.root / "assets/fonts").mkdir(parents=True)
        for path, source in ((THEME, "theme.js"), (STYLES, "site.css"), (READING, "reading.js"), (SEARCH, "search.js"),
                             *((f, f.removeprefix("/assets/")) for f in FONTS)):
            (self.root / path[1:]).write_bytes((Path(__file__).parent.parent / "assets" / source).read_bytes())
        entry = self.manifest["resources"][0]
        self.catalog = self.root / "knowledge/index.json"
        self.catalog.parent.mkdir()
        row = dict(entry, canonical=ORIGIN + route, author={"id": "dolfo", "name": "Dolfo"})
        del row["route"]
        row.pop("group", None)
        self.catalog.write_text(json.dumps(dict(version=1, resources=[row])))
        (self.root / "knowledge/topics.json").write_text(json.dumps(dict(version=1, topics=[
            dict(id="quality", name="Architecture and quality", canonical=ORIGIN + "/topics/quality/",
                 resourceIds=["example"])])))
        (self.root / "knowledge/projects.json").write_text('{"version":1,"projects":[]}')
        (self.root / "llms.txt").write_text("".join(f"- [Link]({ORIGIN}{link})\n"
            for link in ["/agents/", *CATALOGS, "/posts/"]))
        urls = [*self.manifest["generated"], "/search/", route]
        self.sitemap = self.root / "sitemap.xml"
        self.sitemap.write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(
            f"<url><loc>{ORIGIN}{url}</loc>" + ("<lastmod>2026-01-01</lastmod>" if url == route else "") + "</url>"
            for url in sorted(urls)) + "</urlset>")
        for url in ("/", "/posts/", "/tags/", "/categories/"):
            feed = self.root / url[1:] / "index.xml"
            feed.parent.mkdir(exist_ok=True)
            item = (f'<item><title>Post</title><link>{ORIGIN}{route}</link><guid isPermaLink="true">{ORIGIN}{route}</guid>'
                    '<pubDate>Thu, 01 Jan 2026 00:00:00 GMT</pubDate></item>') if url in ("/", "/posts/") else ""
            feed.write_text('<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>'
                            f'<title>Feed</title><link>{ORIGIN}{url}</link><description>Posts</description>'
                            f'<atom:link href="{ORIGIN}{url}index.xml" rel="self" type="application/rss+xml"/>'
                            f'{item}</channel></rss>')
        for url in urls:
            path = self.root / url[1:] / "index.html"
            path.parent.mkdir(parents=True, exist_ok=True)
            section = "/" if url == "/" else "/" + url.split("/")[1] + "/"
            state = "page" if url == "/" or section == url else "location"
            def link(href, label, attrs=""):
                mark = f' aria-current="{state}"' if href == section else ""
                return f'<a href="{href}"{attrs}{mark}>{label}</a>'
            footer = "".join(link(*item) if item[0] else f"<small>{item[1]}</small>"
                             for item in FOOTER if item[0] != "/privacy/")
            extra = ""
            if url == route:
                extra = f'<script type="application/ld+json">{json.dumps(structured(entry))}</script>'
            if url == "/agents/":
                extra = "".join(f'<a href="{link}">Catalog</a>' for link in DISCOVERY)
            path.write_text(
                '<html lang="en">' + "".join("<link " + " ".join(f'{k}="{v}"' for k, v in i.items()) + ">" for i in ICONS) +
                '<link rel="index" type="application/json" href="/knowledge/index.json">'
                '<link rel="alternate" type="application/rss+xml" title="Dolfo Writes" href="/index.xml">'
                '<a href="/agents/">For Agents</a>'
                f'<script src="{THEME}"></script>'
                f'<link rel="canonical" href="{ORIGIN}{url}"><link rel="stylesheet" href="{STYLES}">'
                f'<a href="#site:main">Skip</a><nav aria-label="Main">{link("/", "Dolfo")}'
                + link("/posts/", "Writes", ' aria-label="Dolfo Writes"') + f'{THEME_BUTTON}</nav><footer>{footer}</footer>'
                f'<main id="site:main">{extra}'
                '<span id="top"></span><p>By Dolfo</p>'
                '<article><time datetime="2026-01-01"></time><h1>Post</h1><section>Text</section></article>'
                '<a href="/#top">Home</a><a href="/posts/example/">Post</a>'
                '<img alt="Diagram" src="/image.svg"></main>'
            )
            if url == "/":
                path.write_text(path.read_text().replace('<a href="/posts/example/">Post</a>', ""))
            if url == "/posts/":
                link = '<a href="/posts/example/">Post</a>'
                path.write_text(path.read_text().replace(link, f"<h3>{link}</h3>"))
        (self.root / "404.html").write_text((self.root / "agents/index.html").read_text().replace(
            f'<link rel="canonical" href="{ORIGIN}/agents/">', '').replace(' aria-current="page"', ''))
        self.search = self.root / "search/index.html"
        self.search.write_text(self.search.read_text() + f'<script type="module" src="{SEARCH}"></script>')
        self.page = path
        self.image = self.root / "image.svg"
        self.image.write_text('<svg xmlns="http://www.w3.org/2000/svg"/>')
        self.index = self.root / "index.json"
        self.index.write_text(json.dumps([dict(title="Post", summary="Intro", content="Text",
                                               type="article", language="en", topics=["quality"],
                                               terms={"post": 8, "intro": 4, "text": 1}, permalink=ORIGIN + route)]))

    def errors(self):
        return "\n".join(check_site(self.root, self.manifest))

    def test_project_links(self):
        for route, url, label in [
            ("/projects/monara/", "https://dev.monara.live/", "Join the waitlist"),
            ("/projects/ai-hub-house/", "https://dev.aihub.house/", "Website"),
        ]:
            link = f'<a href="{url}">{label}</a>'
            for markup in (link, "", link * 2, link.replace(label, "Sign in"),
                           link.replace(url, url + "?tracking=1"),
                           link + '<a href="https://example.org/">More</a>'):
                self.page.write_text(markup)
                allowed = markup == link or (not markup and route == "/projects/ai-hub-house/")
                self.assertEqual(valid_project_links(route, Page(self.page)), allowed)

    def test_dolfo_codes_links(self):
        shown = ["/projects/workchoir/", "/projects/monara/", "/projects/ai-hub-house/"]
        links = [f'<a href="{url}">{label}</a>' for url, label in (
            ("https://github.com/WorkChoir/workchoir", "GitHub repository"),
            ("https://dev.monara.live/", "Join the waitlist"), ("https://dev.aihub.house/", "Website"))]
        for projects, markup, allowed in (
            (shown, links, True), (shown, links[:2], True), (shown, links[::-1], False),
            (shown, links[:1], False), (shown[:1], links[:1], True), (shown[:1], links[:2], False)):
            self.page.write_text("".join(markup))
            self.assertEqual(valid_project_links("/projects/", Page(self.page), projects), allowed)

    def test_disclosure(self):
        for path, marker in [(self.page, b"Private local preview"), (self.image, b"PRIVATE_FIXTURE_IMAGE"),
                             (self.index, b"PRIVATE_FIXTURE_BODY"), (self.page, b"dev.monara.live"),
                             (self.page, b"aihub.house"), (self.page, b"ai-retrospective")]:
            raw = path.read_bytes()
            path.write_bytes(raw.replace(b"Text", marker) if path == self.index else raw + marker)
            self.assertIn("private marker", self.errors())
            path.write_bytes(raw)
        mirror = self.root / "knowledge/content/example.md"
        mirror.parent.mkdir()
        mirror.write_text("Unapproved")
        self.manifest["assets"].append("/knowledge/content/example.md")
        self.assertIn("unauthorized or missing Markdown mirror", self.errors())

    def test_unsafe_markup(self):
        raw = self.page.read_text()
        for markup in ('<meta http-equiv="refresh" content="0">', '<img onerror="bad()">',
                       '<form action="javascript:bad()">', '<svg></svg>'):
            self.page.write_text(raw + markup)
            self.assertIn("unsafe markup", self.errors())

    def test_homepage_listing(self):
        home = self.root / "index.html"
        home.write_text(home.read_text().replace("Text", '<a href="/posts/example/">Post</a>'))
        self.assertIn("/: incorrect resource listing", self.errors())

    def test_full_name(self):
        raw = self.page.read_text()
        self.page.write_text(raw.replace("Text", "Rodolfo"))
        self.assertIn("full name outside Dolfo About", self.errors())

    def test_groups_and_featured(self):
        writes = self.root / "posts/index.html"
        original = writes.read_text()
        writes.write_text(original.replace("</h3>", "</h3><p><strong>Featured</strong></p>"))
        self.assertIn("incorrect featured articles", self.errors())
        writes.write_text(original)
        self.assertEqual("", self.errors())
        for group in ("other", None):
            self.manifest["resources"][0]["group"] = group
            self.assertIn("article without a known group", self.errors())

    def test_email_link(self):
        raw = self.page.read_text()
        for address, safe in (("me@dolfo.codes", True), ("other@example.org", False),
                              ("me@dolfo.codes?bcc=other@example.org", False)):
            self.page.write_text(raw.replace("Text", f'Text <a href="mailto:{address}">Email</a>'))
            self.assertEqual("unsafe link" not in self.errors(), safe)

    def test_project_labels(self):
        labels = {code: code for code in ("idea", "exploring", "prototype", "beta", "active", "maintained", "archived")}
        labels.update({"early-pre-release": "early pre-release", "private-beta": "private beta",
                       "in-development": "in development"})
        for code, label in labels.items():
            self.page.write_text(f'<article><p class="status">{label.capitalize()}</p></article>')
            page = Page(self.page)
            self.assertTrue(valid_lifecycle(code, page), code)
            self.assertFalse(valid_lifecycle("released", page))
            self.assertFalse(valid_lifecycle("active" if code != "active" else "idea", page))

    def test_summary_only_requires_one_project_lead(self):
        entry = dict(type="project", summaryOnly=True, summary="Short & clear")
        lead = '<p class="lead">Short &amp; clear</p>'

        def page(content):
            self.page.write_text(f"<main><article>{content}</article></main>")
            return Page(self.page)

        self.assertTrue(valid_resource_body(entry, page(lead)))
        self.assertFalse(valid_resource_body(dict(entry, type="article"), page(lead)))
        self.assertFalse(valid_resource_body(dict(entry, summaryOnly=False), page(lead)))
        for content in ("", lead * 2, lead + '<section></section>', lead + '<p class="meta">1 min read</p>'):
            self.assertFalse(valid_resource_body(entry, page(content)))

    def test_xml(self):
        for old, new in (("2026-01-01", "2026-01-02"), ("/posts/example/", "/private/")):
            raw = self.sitemap.read_text()
            self.sitemap.write_text(raw.replace(old, new))
            self.assertIn("invalid sitemap", self.errors())
            self.sitemap.write_text(raw)
        feed = self.root / "index.xml"
        feed.write_text(feed.read_text().replace("/posts/example/", "/private/"))
        self.assertIn("inconsistent RSS", self.errors())
        feed.write_text("<rss>")
        self.assertIn("malformed RSS", self.errors())

    def test_knowledge(self):
        doc = json.loads(self.catalog.read_text())
        for field, value in (("id", "private"), ("canonical", ORIGIN + "/unknown/"),
                             ("markdown", "/missing.md"), ("projects", ["private"])):
            self.catalog.write_text(json.dumps(dict(version=1, resources=[{**doc["resources"][0], field: value}])))
            self.assertIn("inconsistent knowledge", self.errors())
        raw = self.page.read_text()
        for old, new in (("By Dolfo", "By DolfoX"), ("Person", "Unknown"), ("BreadcrumbList", "Article"), ('lang="en"', 'lang="es"')):
            self.page.write_text(raw.replace(old, new))
            self.assertIn("inconsistent JSON-LD", self.errors())
        self.page.write_text(raw.replace('"headline": "Post"', '"headline": "<Post>"'))
        self.assertIn("unsafe or malformed JSON-LD", self.errors())
        (self.root / "llms.txt").write_text("- [Private](https://dolfo.codes/unknown/)")
        self.assertIn("invalid discovery manifest", self.errors())

    def test_internal_links_and_images(self):
        self.assertEqual(self.errors(), "")
        home = self.root / "index.html"
        home.write_text("No matching ID")
        self.image.write_text("<svg>")
        self.assertIn("missing link fragment", self.errors())
        self.assertIn("malformed SVG", self.errors())
        self.image.write_text("<svg><script/></svg>")
        self.assertIn("unexpected SVG element", self.errors())
        home.unlink()
        self.image.unlink()
        self.assertIn("missing link target", self.errors())
        self.assertIn("missing image target", self.errors())

    def test_redirected_pages(self):
        raw = self.page.read_text()
        for old in ("/lab/", "/posts/archive/", "/topics/quality/", "/tags/", "/categories/"):
            self.page.write_text(raw.replace("Text", f'Text <a href="{old}">Old</a>'))
            self.assertIn(f"missing link target '{old}'", self.errors())
        self.page.write_text(raw)
        (self.root / "tags/index.html").write_text(raw)
        self.assertIn("file set differs from manifest", self.errors())

    def test_keep_reading(self):
        def entry(key, kind="article", group="building", related=(), projects=()):
            return dict(id=key, route=key, type=kind, group=group, related=list(related), projects=list(projects))
        current = entry("current", related=["related"], projects=["project"])
        rows = [entry("new"), entry("incoming", group="other", related=["current"]), current,
                entry("project", "project", None), entry("related", group="other"), entry("old")]
        self.assertEqual(keep_reading(current, rows), ["project", "related", "incoming"])
        self.assertEqual(keep_reading(entry("current"), rows), ["incoming", "new", "old"])

    def test_reading_contract(self):
        raw = self.page.read_text()
        self.page.write_text(self.page.read_text().replace("Text",
            '<h2 id="x">First</h2><h2 id="x">Second</h2><script type="module">bad()</script>'))
        errors = self.errors()
        for error in ("duplicate ID", "unexpected script"):
            self.assertIn(error, errors)
        reading = f'<script type="module" src="{READING}"></script>'
        body = "".join(f'<h2 id="{x}">{x}</h2>' for x in "abc") + '<h3 id="d">d</h3>'
        toc = '<nav aria-label="On this page">' + "".join(f'<a href="#{x}">{x}</a>' for x in "abc") + "</nav>"
        for lists, valid in ((toc * 2, True), (toc, False), ("", False),
                             (toc.replace("</nav>", '<a href="#d">d</a></nav>') * 2, False)):
            self.page.write_text(lists + raw.replace("Text", "Text" + body) + reading)
            self.assertEqual("table of contents" not in self.errors(), valid)
        self.page.write_text(lists + raw.replace("Text", "Text" + toc * 2 + body))
        self.assertIn("unexpected script", self.errors())
        self.page.write_text(raw)
        for extra, error in (('<meta name="description" content="Other">', "description differs"),
                             ('<aside><a href="/posts/">Post</a></aside>', "Keep reading"),
                             ('<link rel="alternate" type="text/markdown" href="/x.md">', "Markdown links")):
            self.page.write_text(raw + extra)
            self.assertIn(error, self.errors())
        self.page.write_text(raw)
        writes = self.root / "posts/index.html"
        writes.write_text(writes.read_text().replace('/posts/example/', '/posts/'))
        self.assertIn("incorrect resource listing", self.errors())

    def test_resource_contract(self):
        self.manifest["resources"][0]["related"] = ["private"]
        self.manifest["generated"].append("/projects/")
        self.assertIn("invalid relationship", self.errors())
        self.assertIn("invalid generated routes", self.errors())
        self.manifest["resources"][0]["type"] = "experiment"
        self.assertIn("invalid resource route", self.errors())

    def test_shared_header(self):
        theme = f'<script src="{THEME}"></script>'
        reading = f'<script type="module" src="{READING}"></script>'
        for path in (self.root / "404.html", self.root / "index.html", self.search, self.page):
            original = path.read_text()
            for replacement in ("", theme * 2, theme + reading, theme.replace("src", "defer src")):
                path.write_text(original.replace(theme, replacement))
                self.assertIn("unexpected script", self.errors())
            path.write_text(original.replace('href="/posts/"', 'href="/topics/"'))
            self.assertIn("invalid navigation", self.errors())
            path.write_text(original)
        self.page.write_text(self.page.read_text().replace("Text", "<pre>Text</pre>"))
        self.assertIn("unexpected script", self.errors())
        self.page.write_text(self.page.read_text() + reading)
        self.assertEqual(self.errors(), "")
        self.manifest["artifacts"].remove(THEME)
        self.assertIn("invalid generated routes or artifacts", self.errors())

    def test_site_icon(self):
        for old, new in (('href="/favicon.svg"', 'href="/other.svg"'), ('rel="manifest"', 'rel="other"')):
            original = self.page.read_text()
            self.page.write_text(original.replace(old, new))
            self.assertIn("site icon", self.errors())
            self.page.write_text(original)

    def test_old_styles(self):
        for path in (STYLES, THEME):
            file = self.root / path[1:]
            current = file.read_bytes()
            file.write_bytes(current + b" ")
            self.assertIn("unexpected or missing asset", self.errors())
            file.write_bytes(current)
        self.page.write_text(self.page.read_text().replace(STYLES, "/assets/site.css"))
        self.assertIn("invalid navigation or stylesheet", self.errors())

    def test_search(self):
        self.search.write_text(self.search.read_text().replace(SEARCH, READING))
        self.assertIn("unexpected script", self.errors())
        row = json.loads(self.index.read_text())[0]
        for key, value in (("language", "es"), ("topics", []), ("type", "page"), ("terms", {"text": 8})):
            self.index.write_text(json.dumps([{**row, key: value}]))
            self.assertIn("invalid search record", self.errors())

    def test_manifest(self):
        self.index.write_text("[]")
        self.assertIn("search count mismatch", self.errors())
        (self.root / "draft.md").write_text("private")
        self.assertIn("file set", self.errors())
        self.page.write_text(self.page.read_text().replace("Text", ""))
        self.assertIn("title and body", self.errors())
        self.page.unlink()
        self.assertIn("title and body", self.errors())
        self.manifest["resources"] *= 2
        self.assertIn("duplicate published URL", self.errors())


if __name__ == "__main__":
    unittest.main()
