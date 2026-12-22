# Writing and reading on dolfo.codes

## Finding a piece

Home shows up to three recent public projects. Until one qualifies, the
WorkChoir origin article can appear under Building in public. From the Lab
shows up to two recent entries. Recent writing excludes both selections.
Writing at `/posts/` offers four starting points across delivery, agents,
coaching and testing. About lists all eligible projects using the same
summary rows as Home and Projects, followed by selected writing. It omits
the project section when empty. The undated About page keeps the full name,
role and selectable email in Markdown. Profile links come from the author
registry, preserving the Dolfo byline on historical articles. Curated IDs
in `src/render/pages.ts` resolve only against eligible records.

Projects and Lab appear in navigation when populated. Lab groups experiments,
playbooks and writing separately. The Docker Sandboxes article stays under
Writing with its original URL and appears in Lab as a link. Project rows
show lifecycle alongside the date. Project details expose available artifact
links, and experiments can end with a separate limitations section.

For summary-only projects, show the description once on the detail page.
Use a standard **Website** link unless `websitePurpose` is `waitlist`.
In that case, label the link **Join the waitlist**. The project lifecycle
alone does not determine the link label.

The archive at `/posts/archive/` lists every eligible article by publication
instant, newest first, with stable ID as the tie-breaker. Dates retain the
author's calendar day and the full source value in HTML. The topic directory
at `/topics/` follows registry order and omits empty groups. Each
`/topics/<id>/` lists all eligible types in archive order, with undated
pages last. Articles without topics remain
reachable from the archive and Search.

## Shared layout

Use the system sans serif for navigation, lists and section headings. Georgia
sets the page title, introduction and long-form prose. The outer frame is
60rem wide and the reading column stops at 46rem. At 52rem and below the
brand gets its own line. At 36rem dates move above titles. Keep images within the
column and allow wide tables and code to scroll locally with keyboard focus.

Use the paper, ink, muted, link, rule, wash and accent variables in
`assets/site.css`. The system color preference selects the palette. Links
keep underlines in prose. The primary navigation underlines the current page
or parent section. A skip link targets the main landmark, and the focus
outline remains visible in both palettes. Only link color transitions, and
only when the reader has no reduced-motion preference.

## Article components

- Use the source synopsis, author and publication date. Show an update only
  when supplied. Estimate reading time from Pandoc plain text at 220 words
  per minute, rounded up.
- Use one page title. Pandoc headings retain their generated IDs when a
  body heading moves from level one to two. At two or more headings, native
  disclosure shows the full contents list on demand. The frozen snapshot
  tests protect 82 historical targets on their original routes.
- Keep figures, captions and references with the article. Pandoc highlights
  recognized fenced languages. The checked reading module loads only on
  pages with code blocks and copies the code element's text on request.
  Without clipboard support the code remains selectable.
- Show all explicit connections, starting with projects, then related IDs
  in source order, then incoming links. Fill remaining places up to three
  with topic matches. Break ties by shared topic count, newest publication
  instant and stable ID.
  Omit the section when there is no match.

## Search

Keep the complete linked list usable before JavaScript runs. Reveal the
labelled search field and native selects only after the index loads and
matches the static links. On failure, announce that search is unavailable
and keep the list. Reuse those links in ranked order, with a summary or
plain text around a matching word. Announce the count or a recovery hint
through the status region without moving focus while typing.

The address reflects `q`, `type`, `topic` and `language`. For example,
`/search/?q=Docker&type=article&language=en` restores a filtered view.
Edits replace the current history entry. Empty fields drop out of the URL.
Use Tab to reach filters and result links. Enter in the search field moves
focus to the first match. Clear all restores the list and focuses the field.

## Review

Run `deno task validate` for offline checks. The independent HTML check
compares the stylesheet and both browser modules with their sources and
checks which pages load each module.

During browser review, open a shared search URL, change filters by keyboard,
check the no-results announcement and clear the form. Repeat with the index
request blocked and with JavaScript disabled to verify static navigation.

Browser review remains pending. At phone and desktop widths, check the
Docker Sandboxes title, the Team Modes contents list, the mentoring table
and WorkChoir code. Tab through the skip link and disclosure, follow a
heading fragment, and compare copied text with the visible code. Repeat
with clipboard permission denied, reduced motion and both system palettes.

## Static payload budgets

The [reproduction build](engineering.md#reproducing-release-checks) at
2026-12-22T00:00:00Z produced the following uncompressed byte counts.
Limits allow roughly 25% growth, rounded up for incremental changes.
Individual limits catch a single large page or asset even when the
collection stays under budget.

| Public output | Measured bytes | Maximum bytes |
| --- | ---: | ---: |
| HTML across 36 pages | 168,852 | 220,000 |
| Largest HTML page | 31,777 | 40,000 |
| CSS | 5,110 | 6,500 |
| JavaScript across both modules | 6,277 | 8,000 |
| Search index at `/index.json` | 118,281 | 150,000 |
| Media including icons | 609,984 | 770,000 |
| Largest media file, `/favicon.svg` | 306,492 | 385,000 |
| Entire public tree | 940,288 | 1,200,000 |

The tree total counts each file once and includes feeds, catalogs and
other formats. These sizes describe disk output. Browser transfer, cache
behavior and user experience require separate measurements. Investigate
growth by category and review new evidence before changing limits in
`scripts/check_performance.ts`.
