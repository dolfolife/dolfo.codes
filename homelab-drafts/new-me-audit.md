# New Me — offline audit and proposed architecture

## Baseline

Reviewed the source at `5ce4044` and a clean local Hugo build. The inventory
covers ten published posts and one undated draft. This document proposes
an architecture. The site still uses its existing templates and routes.

Hugo reads Markdown under `content/`. The profile homepage in `hugo.yaml`
introduces Dolfo as a software engineering manager, links GitHub and LinkedIn,
and sends readers to Blog. The menu offers Search and Blog. Home outputs
HTML, RSS and JSON. PaperMod provides presentation. Goldmark allows raw HTML.
The TDD post uses an image without alt text. Review its purpose before
choosing alternative text.

## Proposed route map

Keep the following paths. Dates come from source front matter. The local
build includes all ten articles. The 34 files tracked under `public/` are
an older snapshot with only eight article pages. Use a fresh build for the
route inventory.

| Route | Published | Suggested grouping |
| --- | --- | --- |
| /posts/introducing-workchoir/ | 2026-12-19 | Agentic platforms |
| /posts/building-my-personal-agentic-platform-with-docker-sandboxes/ | 2026-12-18 | Agentic platforms |
| /posts/team-modes/ | 2026-01-29 | Delivery |
| /posts/dei-use-case/ | 2025-11-11 | Hiring |
| /posts/delegating-sponsoring/ | 2024-02-17 | Leadership |
| /posts/mentoring-coaching-sponsorship/ | 2024-02-17 | Leadership |
| /posts/test-drive-development/ | 2023-12-19 | Quality |
| /posts/weakness/ | 2023-11-20 | Hiring |
| /posts/teamwork-collaboration/ | 2023-04-02 | Leadership |
| /posts/hello-world/ | 2022-07-25 | Introduction |

Preserve `/`, `/posts/`, `/search/`, `/tags/`, `/categories/`, the four
`index.xml` feeds at root, posts, tags and categories, `/index.json`,
`/robots.txt`, `/sitemap.xml` and `/404.html`. The generated alias at
`/posts/page/1/` points to `/posts/`. Sort recent writing explicitly by
date because Hello World has weight 1.

## Proposed decision and sequence

1. Retain Hugo and the pinned theme. Use local template overrides and
   validate Markdown metadata before rendering. Astro offers content
   collections but would require another toolchain and a migration of
   templates and routes. The proposed reading experience can be static.
2. Introduce stable IDs and controlled topics. Start with the three
   teamwork essays as a linked reading path. Keep Writing at `/posts/`.
   Use the same records for home, topics and related work.
3. Use a static full-text index for this small corpus. Generate versioned
   JSON and approved Markdown from the same public selection. Check HTML,
   feeds, search and exports against an excluded draft fixture. Retain
   the current layouts as the rollback point until route and keyboard
   checks pass.

## Validation and open decisions

- A separate clean checkout included the pinned PaperMod revision
  `3bb0ca281fd17eff8e3489011a444f326d7c4c72`. Both validator tests passed
  with `python3 -B scripts/test_check_generated.py`. With Hugo Extended
  0.147.9, the version pinned in the PR workflow, `sh scripts/validate-site.sh`
  checked ten published articles, local images and internal links. The
  separate deployment workflows still specify Hugo 0.101.0.
- The AI retrospective is an undated draft. The local build omitted its
  article page but copied all seven SVG and Mermaid files from
  `static/images/year-building-ai/`. Review their visibility before adding
  further material to that directory.
- Confirm project evidence, lifecycle dates and Markdown rights before
  publishing project pages or full-text exports. The WorkChoir and Docker
  Sandboxes posts are available as sources. A dedicated Monara post
  remains a gap in this inventory.
- Live-site checks, browser accessibility, performance and retrieval
  testing remain open. No redesign or deployment is included in this change.
