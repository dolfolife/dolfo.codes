import json
import sys
import tempfile
import unittest
from pathlib import Path

from check_generated import Page, valid_project_links, valid_resource_body, valid_lifecycle
from check_generated import check_evidence, check_site, ORIGIN, ARTIFACTS, DISCOVERY, CATALOGS, structured


class GeneratedSiteTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        route = "/posts/example/"
        self.manifest = {"evidence": {"profile": None, "articles": [], "sources": []},
                         "resources": [{"route": route, "id": "example", "title": "Post", "language": "en", "topics": ["quality"],
                                        "publishedAt": "2026-01-01", "type": "article", "related": [], "author": "dolfo", "projects": []}],
                         "generated": ["/tags/", "/categories/", "/agents/", "/", "/posts/", "/posts/archive/", "/topics/", "/topics/quality/"],
                         "utilities": ["/search/"],
                         "artifacts": ARTIFACTS + ["/404.html", "/sitemap.xml", "/index.xml", "/posts/index.xml", "/tags/index.xml", "/categories/index.xml"],
                         "assets": ["/image.svg"]}
        (self.root / "assets").mkdir()
        for asset in ("assets/theme.js", "assets/site.css", "assets/reading.js", "assets/search.js"):
            (self.root / asset).write_bytes((Path(__file__).parent.parent / asset).read_bytes())
        entry = self.manifest["resources"][0]
        self.catalog = self.root / "knowledge/index.json"
        self.catalog.parent.mkdir()
        row = dict(entry, canonical=ORIGIN + route, author={"id": "dolfo", "name": "Dolfo"})
        del row["route"]
        self.catalog.write_text(json.dumps(dict(version=1, resources=[row])))
        (self.root / "knowledge/topics.json").write_text(json.dumps(dict(version=1, topics=[
            dict(id="quality", name="Architecture and quality", canonical=ORIGIN + "/topics/quality/",
                 resourceIds=["example"])])))
        (self.root / "knowledge/projects.json").write_text('{"version":1,"projects":[]}')
        (self.root / "llms.txt").write_text("".join(f"- [Link]({ORIGIN}{link})\n"
            for link in ["/agents/", *CATALOGS, "/posts/", "/topics/"]))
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
            section = "/#approach" if url == "/" else "/" + url.split("/")[1] + "/"
            state = "page" if url == "/" or section == url else "location"
            def nav(*links):
                return "".join(
                    f'<a href="{href}"' + (f' aria-current="{state}"' if href == section else "") + f'>{href}</a>'
                    for href in links
                )
            extra = ""
            if url == "/":
                extra = '<div class="journey"></div>'
            if url == route:
                extra = f'<script type="application/ld+json">{json.dumps(structured(entry))}</script>'
            if url == "/agents/":
                extra = '<a href="/#approach">Approach</a>' + "".join(f'<a href="{link}">Catalog</a>' for link in DISCOVERY)
            path.write_text(
                '<html lang="en"><link rel="index" type="application/json" href="/knowledge/index.json">'
                '<link rel="alternate" type="application/rss+xml" title="Writing" href="/index.xml">'
                '<a href="/agents/">For Agents</a>'
                '<script src="/assets/theme.js"></script>'
                f'<link rel="canonical" href="{ORIGIN}{url}"><link rel="stylesheet" href="/assets/site.css">'
                f'<a href="#site:main">Skip</a><nav aria-label="Primary">{nav("/", "/#approach", "/posts/")}</nav>'
                f'<nav aria-label="Secondary">{nav("/topics/", "/search/")}</nav>'
                f'<main id="site:main">{extra}<nav aria-label="Topics"><a href="/topics/quality/">Quality</a></nav>'
                '<span id="approach"></span><span id="top"></span><p>By Dolfo</p>'
                '<article><time datetime="2026-01-01"></time><h1>Post</h1><section>Text</section></article>'
                '<a href="/#top">Home</a><a href="/posts/example/">Post</a>'
                '<img alt="Diagram" src="/image.svg"></main>'
            )
            if url in ("/tags/", "/categories/"):
                path.write_text(path.read_text().replace('<a href="/posts/example/">Post</a>', ''))
        (self.root / "404.html").write_text((self.root / "tags/index.html").read_text().replace(
            f'<link rel="canonical" href="{ORIGIN}/tags/">', ''))
        self.search = self.root / "search/index.html"
        self.search.write_text(self.search.read_text() + '<script type="module" src="/assets/search.js"></script>')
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
            ("/projects/ai-hub-house/", "https://www.aihub.house/", "Website"),
        ]:
            link = f'<a href="{url}">{label}</a>'
            for markup in (link, "", link * 2, link.replace(label, "Sign in"),
                           link.replace(url, url + "?tracking=1"),
                           link + '<a href="https://example.org/">More</a>'):
                self.page.write_text(markup)
                self.assertEqual(valid_project_links(route, Page(self.page)), markup == link)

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

    def test_project_labels(self):
        labels = {code: code for code in ("idea", "exploring", "prototype", "beta", "active", "maintained", "archived")}
        labels.update({"early-pre-release": "early pre-release", "private-beta": "private beta",
                       "in-development": "in development"})
        for code, label in labels.items():
            self.page.write_text(f'<p class="lifecycle">Project status · {label}</p>')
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

    def test_reading_contract(self):
        self.page.write_text(self.page.read_text().replace("Text",
            '<h2 id="x">First</h2><h2 id="x">Second</h2><script type="module">bad()</script>'))
        errors = self.errors()
        for error in ("duplicate ID", "table of contents", "unexpected script"):
            self.assertIn(error, errors)
        topic = self.root / "topics/quality/index.html"
        topic.write_text(topic.read_text().replace('/posts/example/', '/posts/'))
        self.assertIn("incorrect resource listing", self.errors())

    def test_resource_contract(self):
        self.manifest["resources"][0]["related"] = ["private"]
        self.manifest["generated"].append("/projects/")
        self.assertIn("invalid relationship", self.errors())
        self.assertIn("invalid generated routes", self.errors())
        self.manifest["resources"][0]["type"] = "experiment"
        self.assertIn("invalid resource route", self.errors())

    def test_shared_header(self):
        theme = '<script src="/assets/theme.js"></script>'
        reading = '<script type="module" src="/assets/reading.js"></script>'
        for path in (self.root / "404.html", self.root / "index.html", self.search, self.page):
            original = path.read_text()
            for replacement in ("", theme * 2, theme + reading, theme.replace("src", "defer src")):
                path.write_text(original.replace(theme, replacement))
                self.assertIn("unexpected script", self.errors())
            path.write_text(original.replace('href="/#approach"', 'href="/"'))
            self.assertIn("invalid navigation", self.errors())
            path.write_text(original)
        self.page.write_text(self.page.read_text().replace("Text", "<pre>Text</pre>"))
        self.assertIn("unexpected script", self.errors())
        self.page.write_text(self.page.read_text() + reading)
        self.assertEqual(self.errors(), "")
        self.manifest["artifacts"].remove("/assets/theme.js")
        self.assertIn("invalid generated routes or artifacts", self.errors())

    def test_search(self):
        self.search.write_text(self.search.read_text().replace("/assets/search.js", "/assets/reading.js"))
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


    def test_unapproved_or_hidden_evidence(self):
        path = self.root / "index.html"
        original = path.read_text()
        for markup, error in [
            ('<div id="claim-private">Claim</div>', "unexpected evidence"),
            ('<p aria-hidden="true">Claim</p>', "hidden evidence"),
            ('<p data-claim="Hidden claim">Text</p>', "unexpected evidence attribute"),
            ('<template>Only for agents</template>', "hidden evidence"),
        ]:
            path.write_text(original.replace('<div class="journey">', '<div class="journey">' + markup))
            self.assertIn(error, self.errors())


def evidence_fixture(payload):
    """Run by discovery_test.ts with the generated approved fixture on stdin."""
    manifest = payload["manifest"]
    documents = payload["pages"]

    def errors(raw):
        pages = {route: Page(body) for route, body in raw.items()}
        return list(check_evidence(pages, manifest["evidence"], manifest["resources"]))

    test = unittest.TestCase()
    test.assertEqual(errors(documents), [])
    for route, before, after, error in [
        ("/", "A bounded interpretation.", "An invented claim.", "inconsistent claim reading"),
        ("/", "“chose a queue”", "“another passage”", "inconsistent claim reading"),
        ("/", 'href="#source-original"', 'href="#source-home"', "inconsistent claim reading"),
        ("/", 'data-source="original"><strong>', 'data-source="home"><strong>', "wrong example source"),
        ("/", "Editorial interpretation", "Author’s account", "inconsistent claim reading"),
        ("/", 'data-revision="test-r1"', 'data-revision="other"', "inconsistent evidence profile"),
        ("/", "Not reported in the original article", "Unknown", "wrong decision field Outcome"),
        ("/", "<dd>Unknown</dd>", "<dd>None</dd>", "wrong decision field Situation"),
        ("/", 'datetime="2026-12-19"', 'datetime="2026-12-20"', "inconsistent claim reading"),
        ("/", 'datetime="2026-02-01"', 'datetime="2026-02-02"', "inconsistent featured article"),
        ("/", 'id="text-choice"', 'hidden id="text-choice"', "hidden evidence"),
        ("/", 'href="https://dolfo.codes/posts/example/#findings"', 'href="/posts/"', "mismatched citation"),
        ("/posts/example/", "We chose a queue.", "Different text.", "missing original passage"),
        ("/agents/", "/#claim-choice", "/#claim-other", "wrong evidence anchors"),
    ]:
        changed = {**documents, route: documents[route].replace(before, after, 1)}
        test.assertIn(error, "\n".join(errors(changed)))


if __name__ == "__main__":
    if sys.argv[1:] == ["--evidence"]:
        evidence_fixture(json.load(sys.stdin))
    else:
        unittest.main()
