# Writing and reading on dolfo.codes

## Approach and example on Home (AC1–AC3)

`src/build.ts` passes the resolved public registry to Home, including
during draft preview. In `src/render/approach.ts`, ApproachIntro reserves
`#approach` for the single H1. Approved claims get `#claim-<id>` targets
to avoid collisions with page headings. Each names its attribution and
links to the supporting heading or shows the supporting excerpt.

Registry order selects the first article for EvidenceCard. The example
action targets the focusable H2 at `#example`. The H3 carries the full
title. SourceNote follows it and the summary in reading order. Its
observation date describes the source check, separate from publication
and update dates. An index entry links only to the index. An unavailable
original retains its title and offers Writing. Neither state links to an
unchecked original. Related writing uses only the selected article’s
verified references. ProfileSummary omits absent optional fields.
The lower lists exclude featured and related IDs and retain the Lab link
even when all its entries already appear above.

The initial `data/evidence.json` has no approval reference. The public
page therefore leads with a topic heading and Writing. The example,
diagram, approach claims and profile require approved data. The local
article `content/posts/building-my-personal-agentic-platform-with-docker-sandboxes.md`
describes research, proposals and social drafts in “Three attempts for
one editorial decision”. The owner assignment gap appears in its summary.
The proposed handoff is a separate section. Neither this source nor
`content/posts/introducing-workchoir.md` establishes a measured improvement.
Confirm profile wording, claims, illustration labels, reuse and exact
live originals before populating the registry. Assistance remains separate.

## Decision and recovery (AC2–AC6, AC8)

The example links to the focusable heading at `#decision`. DecisionSummary
uses a definition list in reading order. Situation, choice, alternatives,
benefit, cost and outcome share the same row styling. At 48rem the label
moves beside its value. Each claim group takes its accessible name from
the statement. Its adjacent attribution, original link, observation date
and exact fragment or excerpt come from the same resolved evidence as the
intro. The original link after the list requires a verified canonical URL.
Back to approach and Browse writing remain ordinary links in every state.

On 2026-12-23 an offline Chromium 160 check used a temporary decision
fixture and intercepted requests served from local output. With page
scripts disabled, following the example and decision links focused the
decision heading. The choice citation opened the generated Docker article
at `#the-handoff-im-designing`. Browser Back restored `#decision`, then
Back to approach and Browse writing led to the index with the full title.
In both system themes at 320, 390 and 1280 CSS px, the fixture fit the
viewport and journey link heights were at least 44px. Rows stacked at
the two narrow widths. Screen-reader announcements, keyboard traversal,
native zoom, all target widths and live source correspondence remain open.
The palette tests check token contrast. No AI comparison was run.

## Finding a piece

Home shows up to three recent public projects. Until one qualifies, the
WorkChoir origin article can appear under Building in public. From the Lab
shows up to two recent entries. Recent writing excludes both selections.
Writing at `/posts/` offers five starting points across delivery, agents,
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

## Shared layout and design tokens

The site uses the Approach first v0.2.0 light contract in
`assets/site.css`. The proposed v0.3.0 extension adds dark values for the
owner's two-theme requirement and error colors for both themes (AC6).
These additions await owner review. Keep token revisions versioned and record
the reason, affected criteria and measurements for any exceptions.

### Header and appearance (AC3–AC6, AC9)

The skip link targets main content. The primary navigation wraps in reading
order, starting with the Rodolfo / Dolfo home link and decorative initial.
Approach targets the existing focusable Home heading at `/#approach`.
Writing links to `/posts/`. Dark mode follows Writing. Secondary navigation
keeps eligible Projects, Lab, Topics, About and Search links visible.
A thicker underline marks the current page or parent section alongside
`aria-current`. Home marks Approach once, leaving the identity unmarked.

Dark mode is a native toggle button with a stable accessible name.
On and Off mirror its pressed state. The state has reserved width and the
button stays invisible until interactive. With scripts unavailable, system
colors still apply and the hidden button is absent from keyboard order.
Light is the fallback. Native controls follow the effective palette.
The existing v0.3.0 color values and target sizes are unchanged.

### Color and contrast (AC6)

Each ratio pair gives contrast against canvas first and surface second.
`tests/design_test.ts` linearizes sRGB channels, computes relative luminance
and compares unrounded ratios. Every text role including syntax and focus
colors must reach 4.5:1, including on large text. Borders require 3:1.

| Role | Light | Ratios | Dark | Ratios |
| --- | --- | --- | --- | --- |
| Canvas | #FFFFFF | — | #101721 | — |
| Surface | #F3F4F6 | — | #1E293B | — |
| Text | #17202A | 16.45 / 14.95 | #F3F4F6 | 16.36 / 13.29 |
| Muted | #374151 | 10.31 / 9.37 | #CBD5E1 | 12.12 / 9.85 |
| Link | #174EA6 | 7.85 / 7.13 | #93C5FD | 9.98 / 8.11 |
| Focus | #7C2D12 | 9.37 / 8.51 | #FDBA74 | 10.67 / 8.67 |
| Border | #6B7280 | 4.83 / 4.39 | #94A3B8 | 7.02 / 5.71 |
| Error | #991B1B | 8.31 / 7.55 | #FCA5A5 | 9.48 / 7.71 |

- Underline links. Thicken the line on hover and current locations. Double
  it on active links. Use a 3px focus outline with a 3px gap.
- Buttons use canvas lettering over link, focus on hover and text on press.
  The canvas ratios above also apply in reverse. Disabled controls use
  muted lettering, surface fill and a dashed boundary. Invalid fields and
  alerts use the error role and a thicker border. Keep errors in words.
  Existing search and copy status messages retain normal text.
- Code uses surface with link for keywords, focus for strings and muted for
  comments. The handoff uses a surface background and link strokes,
  canvas labels on solid link fills and link lettering on surface.

### Layout and interaction (AC5, AC9)

Use system UI with a sans-serif fallback, 1rem body text, 1.6 line height
and 1.2 for headings. The content frame caps at 72rem with 1rem gutters,
increasing to 2.5rem at 48rem. Reading pages center a 65ch column. Home uses the frame for the hero and
example with 65ch prose.
Entry metadata stacks above titles and search fields stack below 48rem.
The spacing scale runs from xs through xl at 0.25, 0.5, 1, 1.5 and 2.5rem.
Long words wrap. Wide tables and preformatted code scroll locally.

Navigation, topic and artifact controls, disclosure summaries and form
controls target at least 44px per side. Inline reading links follow the text
line height. No motion is required or applied in either preference.

Keep the skip link targeting main. Keep images within the column and retain
keyboard focus on scrollable code and tables.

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
focus to the first match or, with no matches, to Browse writing. The link
sits outside the form, status and replaceable list. Clear all restores
the list and focuses the field. The same offline Chromium check restored
a no-match URL, submitted the form, checked recovery focus, cleared the
URL and results filters, then simulated an index 503 and confirmed the
static listing and Writing link remained available.

## Review

Run `deno task validate` for offline checks. The independent HTML check
compares the stylesheet and both browser modules with their sources and
checks which pages load each module.

During browser review, open a shared search URL, change filters by keyboard,
check the no-results announcement and clear the form. Repeat with the index
request blocked and with JavaScript disabled to verify static navigation.

Further browser review remains pending. At phone and desktop widths, check the
Docker Sandboxes title, the Team Modes contents list, the mentoring table
and WorkChoir code. Tab through the skip link and disclosure, follow a
heading fragment, and compare copied text with the visible code. Repeat
with clipboard permission denied, reduced motion and both system palettes.

### Local review on 2026-12-23

Headless Chromium 160 rendered generated Writing, Team Modes, Introducing
WorkChoir and Search HTML with the stylesheet inlined and external loads
blocked. The probe exposed the hidden search form directly and added a
250-character code sample. It did not run page scripts.

- Across 48 combinations of page, system theme, 320/390/1280 CSS px and
  100%/200% root text size, no page exceeded its viewport. Heading and
  entry link bounds fit. Links retained underlines. Sampled header, footer,
  topic, summary and form targets measured at least 44 × 44 CSS px.
  Overflowing code and tables scrolled within their containers.
- With reduced motion emulated, sampled styles had zero transition duration.
  In both themes Chromium showed the expected button colors and 3px focus
  ring and offset, thicker hover and double active link underlines, error
  input and dashed disabled select. Hover and press used forced browser
  states. Invalid and disabled attributes were set for inspection.
- Root scaling approximates enlarged text. Native 200% text zoom, 400%
  browser zoom, a full keyboard and screen-reader walkthrough, media loading
  and other browsers remain unverified. Assistance and its layout stability
  are outside this change. These checks do not establish accessibility compliance.

### Header review on 2026-12-23

Headless Chromium 160 loaded all 36 generated HTML files from disk with
local stylesheet and theme script paths, omitting images and other executable
modules. Both stored overrides were present at the first animation frame
against opposite system preferences. Across 432 combinations of page,
override, 320/390/1280 CSS px and 100%/200% root text size, header links
and buttons fit horizontally with room for focus and measured at least
44 × 44 CSS px.

On Home, Tab reached skip, identity, Approach, Writing and Dark mode in
order. Skip moved focus to main. Enter and Space toggled the setting,
the keyboard outline measured 3px and the accessibility tree exposed
Dark mode as a button with changing pressed state. The button and main
bounds stayed stable during activation and toggling at all three widths.
With storage denied, system changes and local toggling worked. With scripts
disabled the button stayed hidden and both system palettes applied.

This checks frame state and sampled geometry. Actual screen-reader speech,
native text and 400% browser zoom, cold-load paint timing, layout shift
metrics and other browsers remain unverified.

### Homepage review on 2026-12-23 (AC2, AC3, AC5, AC6)

Offline Chromium 160 rendered the verified **test fixture** from
`tests/approach_test.ts` with the local stylesheet and page scripts omitted.
The selected desktop and mobile views guided the hierarchy. The fixture
uses test copy, visible attribution and a direct article link. Study notes
and the private retrospective are excluded.

| Width in CSS px | Title lines at default size | Diagram | Source note | Actions |
| ---: | ---: | --- | --- | --- |
| 320 | 4 | Hidden | Below | Stacked |
| 390 | 3 | Hidden | Below | Together |
| 1280 | 2 | Visible | Beside | Together |

At all three widths in both system palettes and at 100% and 200% root
font size, document width matched the viewport. Journey links had no
horizontal overflow and measured at least 44 × 44 CSS px. Enter on the
example link focused the example heading. The primary fill matched the
link, focus and text tokens at rest, on hover and on press in both
palettes. The keyboard outline and offset each measured 3px. The shared contrast tests cover its inverse
canvas lettering and the illustration’s link on surface. Native zoom,
screen-reader announcements and a complete interaction review remain
open. The later decision check above covers browser Back. The fixture citation
fragment matched the generated Docker article heading. Local validation
passed 5 inventory, 67 content and 13 Python tests and produced identical
builds with the empty registry.

The generator ships the CSS source directly. Compact rules preserve the
6,500-byte ceiling. The file opts out of automatic reformatting to retain
that spacing. Review CSS changes with the palette, reflow and payload checks.

## Static payload budgets

The [reproduction build](engineering.md#reproducing-release-checks) at
2026-12-23T08:30:39Z produced the following uncompressed byte counts.
Limits allow roughly 25% growth, rounded up for incremental changes.
Individual limits catch a single large page or asset even when the
collection stays under budget.

| Public output | Measured bytes | Maximum bytes |
| --- | ---: | ---: |
| HTML across 36 pages | 179,200 | 220,000 |
| Largest HTML page | 32,049 | 40,000 |
| CSS | 6,464 | 6,500 |
| JavaScript across three files | 7,476 | 8,000 |
| Search index at `/index.json` | 118,281 | 150,000 |
| Media including icons | 609,984 | 770,000 |
| Largest media file, `/favicon.svg` | 306,492 | 385,000 |
| Entire public tree | 953,189 | 1,200,000 |

These measurements use the empty registry. Recheck the budget with approved claims.
The tree total counts each file once and includes feeds, catalogs and
other formats. These sizes describe disk output. Browser transfer, cache
behavior and user experience require separate measurements. Investigate
growth by category and review new evidence before changing limits in
`scripts/check_performance.ts`.

## Evidence question (AC4, AC6–AC9)

After decision citations and before related writing, a collapsed native
`details` uses “Ask about this evidence” as its summary and region label.
The static answer or gap and Writing link remain available without scripts.
The summary uses the existing 44px target and 3px focus outline and offset.
No animation or delayed assistance content is added.

Calculated from the light and dark CSS tokens against the canvas, respectively,
link contrast is 7.85:1 and 9.98:1, hover and focus 9.37:1 and 10.67:1,
body text 16.45:1 and 16.36:1, and borders 4.83:1 and 7.02:1.
The offline controller uses text labels for each state. Only the short
status is live and polite. The separate answer never receives automatic focus.

For browser review, use Tab, Enter and Space on the summary in both themes.
Check visible focus, wrapping and access to each citation and Writing.
In an offline harness use native buttons for Ask/Cancel/Retry, Clear and
Close. Confirm Escape and Close return focus to the summary, Tab can leave,
and cancellation or late responses leave static content intact. Browser
keyboard, screen reader, reduced motion and layout shift checks remain open.

With the empty registry at the same reproduction instant above, the in-memory
generator and budget check measured 179,964 HTML bytes, 6,495 CSS bytes,
7,476 JavaScript bytes and 953,984 total bytes. The largest page stayed at
32,049 bytes. The existing CSS budget has five bytes left.

## Review hierarchy

The public default follows the selected desktop and mobile A views.
`src/render/approach.ts` also supports a private comparison. In B the
example and its adjacent source precede the introduction. The article
title becomes H1, the example label becomes a paragraph and the approach
becomes H2. The example jump points upward. The decision, static disclosure,
profile, references, header theme control and curated links retain the
same content. Both use the same stylesheet, labels, source IDs and revision.
No token changes accompany this comparison. Inspect the long linked H1
and focus order in both palettes using the
[dated review matrix](journey-validation.md).
