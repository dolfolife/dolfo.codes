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
        self.manifest = {"articles": [{"route": route, "id": "example", "title": "Post"}],
                         "assets": ["/image.svg"]}
        for url in ("/", "/posts/", "/search/", route):
            path = self.root / url[1:] / "index.html"
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(
                f'<link rel="canonical" href="{ORIGIN}{url}"><main id="top">'
                '<article><h1>Post</h1><section>Text</section></article>'
                '<a href="/#top">Home</a><a href="/posts/example/">Post</a>'
                '<img alt="Diagram" src="/image.svg"></main>'
            )
        self.page = path
        self.image = self.root / "image.svg"
        self.image.write_text('<svg xmlns="http://www.w3.org/2000/svg"/>')
        self.index = self.root / "index.json"
        self.index.write_text(json.dumps([dict(title="Post", summary="Intro", content="Text",
                                               permalink=ORIGIN + route)]))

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

    def test_manifest(self):
        self.index.write_text("[]")
        self.assertIn("search count mismatch", self.errors())
        (self.root / "draft.md").write_text("private")
        self.assertIn("file set", self.errors())
        self.page.write_text(self.page.read_text().replace("Text", ""))
        self.assertIn("title and body", self.errors())
        self.page.unlink()
        self.assertIn("title and body", self.errors())
        self.manifest["articles"] *= 2
        self.assertIn("duplicate published URL", self.errors())


if __name__ == "__main__":
    unittest.main()
