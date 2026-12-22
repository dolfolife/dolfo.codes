# Writing and reading on dolfo.codes

## Finding a piece

Home shows up to two recent public projects. Until one qualifies, the
WorkChoir origin article can appear under Building in public. From the Lab
shows up to two recent entries. Recent writing excludes both selections.
Writing at `/posts/` offers four starting points across delivery, agents,
coaching and testing. About links to selected published writing. Curated IDs
in `src/render/pages.ts` resolve only against eligible records.

Projects and Lab appear in navigation when populated. Lab groups experiments,
playbooks and writing separately. The Docker Sandboxes article stays under
Writing with its original URL and appears in Lab as a link. Project rows
show lifecycle alongside the date. Project details expose available artifact
links, and experiments can end with a separate limitations section.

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

## Review

Run `deno task validate` for offline checks. The independent HTML check
compares the stylesheet and reading module to their sources and pins the
existing inline Search script by digest. Review any script change before
updating that expectation.

Browser review remains pending. At phone and desktop widths, check the
Docker Sandboxes title, the Team Modes contents list, the mentoring table
and WorkChoir code. Tab through the skip link and disclosure, follow a
heading fragment, and compare copied text with the visible code. Repeat
with clipboard permission denied, reduced motion and both system palettes.
