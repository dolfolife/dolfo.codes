import json
import tempfile
import unittest
from pathlib import Path

from check_generated import check_site, ORIGIN


class GeneratedSiteTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        route = "/posts/example/"
        self.manifest = {"resources": [{"route": route, "id": "example", "title": "Post", "language": "en", "topics": ["quality"],
                                        "publishedAt": "2026-01-01", "type": "article", "related": []}],
                         "generated": ["/", "/posts/", "/posts/archive/", "/topics/", "/topics/quality/"],
                         "utilities": ["/search/"],
                         "artifacts": ["/assets/reading.js", "/assets/search.js", "/assets/site.css", "/index.json"],
                         "assets": ["/image.svg"]}
        (self.root / "assets").mkdir()
        for asset in ("assets/site.css", "assets/reading.js", "assets/search.js"):
            (self.root / asset).write_bytes((Path(__file__).parent.parent / asset).read_bytes())
        for url in ("/", "/posts/", "/posts/archive/", "/topics/", "/topics/quality/", "/search/", route):
            path = self.root / url[1:] / "index.html"
            path.parent.mkdir(parents=True, exist_ok=True)
            section = "/" if url == "/" else "/" + url.split("/")[1] + "/"
            state = "page" if section == url else "location"
            nav = "".join(
                f'<a href="{href}"' + (f' aria-current="{state}"' if href == section else "") + f'>{href}</a>'
                for href in ("/", "/posts/", "/topics/", "/search/")
            )
            path.write_text(
                f'<link rel="canonical" href="{ORIGIN}{url}"><link rel="stylesheet" href="/assets/site.css">'
                f'<a href="#site:main">Skip</a><nav aria-label="Primary">{nav}</nav>'
                '<main id="site:main"><a href="/topics/quality/">Quality</a><span id="top"></span>'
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
