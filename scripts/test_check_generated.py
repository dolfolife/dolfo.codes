import json
import tempfile
import unittest
from pathlib import Path

from check_generated import check_site, ORIGIN, ARTIFACTS, DISCOVERY, CATALOGS, structured


class GeneratedSiteTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        route = "/posts/example/"
        self.manifest = {"resources": [{"route": route, "id": "example", "title": "Post", "language": "en", "topics": ["quality"],
                                        "publishedAt": "2026-01-01", "type": "article", "related": [], "author": "dolfo", "projects": []}],
                         "generated": ["/agents/", "/", "/posts/", "/posts/archive/", "/topics/", "/topics/quality/"],
                         "utilities": ["/search/"],
                         "artifacts": ARTIFACTS.copy(),
                         "assets": ["/image.svg"]}
        (self.root / "assets").mkdir()
        for asset in ("assets/site.css", "assets/reading.js", "assets/search.js"):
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
        for url in ("/agents/", "/", "/posts/", "/posts/archive/", "/topics/", "/topics/quality/", "/search/", route):
            path = self.root / url[1:] / "index.html"
            path.parent.mkdir(parents=True, exist_ok=True)
            section = "/" if url == "/" else "/" + url.split("/")[1] + "/"
            state = "page" if section == url else "location"
            nav = "".join(
                f'<a href="{href}"' + (f' aria-current="{state}"' if href == section else "") + f'>{href}</a>'
                for href in ("/", "/posts/", "/topics/", "/search/")
            )
            extra = ""
            if url == route:
                extra = f'<script type="application/ld+json">{json.dumps(structured(entry))}</script>'
            if url == "/agents/":
                extra = "".join(f'<a href="{link}">Catalog</a>' for link in DISCOVERY)
            path.write_text(
                '<html lang="en"><link rel="index" type="application/json" href="/knowledge/index.json">'
                '<a href="/agents/">For Agents</a>'
                f'<link rel="canonical" href="{ORIGIN}{url}"><link rel="stylesheet" href="/assets/site.css">'
                f'<a href="#site:main">Skip</a><nav aria-label="Primary">{nav}</nav>'
                f'<main id="site:main">{extra}<nav aria-label="Topics"><a href="/topics/quality/">Quality</a></nav>'
                '<span id="top"></span><p>By Dolfo</p>'
                '<article><time datetime="2026-01-01"></time><h1>Post</h1><section>Text</section></article>'
                '<a href="/#top">Home</a><a href="/posts/example/">Post</a>'
                '<img alt="Diagram" src="/image.svg"></main>'
            )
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


if __name__ == "__main__":
    unittest.main()
