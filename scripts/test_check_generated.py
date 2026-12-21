import tempfile
import unittest
from pathlib import Path

from check_generated import check_site


class GeneratedSiteTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.page = self.root / "posts/example/index.html"
        self.page.parent.mkdir(parents=True)
        self.posts = [{"path": "example.md", "permalink": "https://example.org/posts/example/"}]
        self.page.write_text(
            '<h1 class="post-title">A post</h1><div class="post-content">Text</div>'
            '<a href="/#top">Home</a><a href="https://elsewhere.invalid/">External</a>'
            '<a href="https://example.org/posts/example/?from=test">Self</a>'
            '<img src="../../image.svg">'
        )
        self.home = self.root / "index.html"
        self.home.write_text('<main id="top">Home</main>')
        self.image = self.root / "image.svg"
        self.image.write_text('<svg xmlns="http://www.w3.org/2000/svg"/>')

    def test_internal_links_and_images(self):
        self.assertEqual(list(check_site(self.root, self.posts)), [])
        self.home.write_text("No matching ID")
        self.image.write_text("<svg>")
        errors = list(check_site(self.root, self.posts))
        self.assertTrue(any("missing link fragment" in error for error in errors))
        self.assertTrue(any("malformed SVG" in error for error in errors))
        self.home.unlink()
        self.image.unlink()
        errors = list(check_site(self.root, self.posts))
        self.assertTrue(any("missing link target" in error for error in errors))
        self.assertTrue(any("missing image target" in error for error in errors))

    def test_missing_empty_and_duplicate_posts(self):
        self.assertIn("duplicate published URL", next(check_site(self.root, self.posts * 2)))
        self.page.write_text('<h1 class="post-title">No body</h1>')
        self.assertIn("title and body", next(check_site(self.root, self.posts)))
        self.page.unlink()
        self.assertIn("title and body", next(check_site(self.root, self.posts)))


if __name__ == "__main__":
    unittest.main()
