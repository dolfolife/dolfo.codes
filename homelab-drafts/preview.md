# Local draft preview

PaperMod is absent from this checkout, so its normal preview requires the theme submodule to be restored separately. A minimal, non-PaperMod layout is included for reviewing the article and visuals offline:

```sh
hugo server --buildDrafts --layoutDir homelab-drafts/preview-layouts
```

Open <http://localhost:1313/posts/a-year-of-building-with-ai/>. This fallback does not validate PaperMod styling. The SVG sequence diagrams and their Mermaid sources represent the same flows; the SVGs are hand-drawn because a Mermaid renderer was not available locally.
