# Website architecture

The current Hugo site still renders Markdown with PaperMod. Its profile home leads to Blog and Search. Fuse.js consumes the home JSON output. Hugo copies static files independently of draft visibility. The [migration inventory](migration.md) runs alongside this site without rendering it. The two repository deployment workflows are frozen.

## Target after migration

[ADR 1](adr/0001-typed-static-website.md) selects strict TypeScript for a personal website that connects writing, projects and practical work. The following components are planned.

1. Read Markdown under `content/` with versioned JSON-compatible metadata. Validate article, project, experiment, playbook and supporting page records at runtime. Keep stable IDs independent of paths. Check author, topic, language, translation and related IDs. Preserve publication precision and distinguish edits from build timestamps.
2. Select public records once against an explicit build clock, editorial approval and visibility. Resolve links within that selection. Keep project lifecycle and redistribution rights separate. Reject conflicting routes, unsafe URLs and missing media. Copy only approved assets. Isolate draft previews on loopback with separate output.
3. Render Markdown with Pandoc using fixed arguments and raw HTML and executable extensions disabled. Escape template values and check rendered HTML and SVG. Build in a fresh directory. Never import tracked output or repository notes.
4. Compose Home from selected work, recent writing and experiments. Preserve Writing at `/posts/` with a date-sorted archive and curated paths. Connect Projects, Lab, About, Search, Topics and For Agents. Prefer explicit relationships, then shared topics with stable tie-breaking. Test keyboard navigation, contrast, responsive reading, headings and reduced motion against WCAG 2.2 AA.
5. Derive search, feeds, sitemap, structured data and public knowledge exports from the same selection. See [AI readiness](ai-readiness.md). Independently inspect generated pages and XML with Python, retaining link, fragment, image and SVG checks as Hugo CSV and theme selectors are retired.

The replacement validation path must work without Hugo. Switch default commands and CI only after a minimal renderer works and preinstalled tools are verified. Preserve the legacy path through cutover review.
