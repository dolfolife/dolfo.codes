# Writing and reading on dolfo.codes

## Home

`home` in `src/render/pages.ts` renders the approved introduction with three
links, the featured articles, up to three projects and a tinted contact
section. **Read Dolfo Writes** is the only filled button. **Get in touch**
moves focus to the contact heading at `#contact`. The browser title and search
description live in `src/render/layout.ts`, and the description reuses the
introduction. Tests in `tests/build_test.ts` hold the copy word for word.
Old links to `/#approach` still open Home.

Featured articles come from `data/featured.json`, in order. Projects come from
the same ordered list as Dolfo Codes, with the same status and link. With no
public project, the Codes section and its links are left out. Lab entries do
not appear here. Search lists them.

From 62rem, "Dolfo" stays in place while Writes changes to Codes. This is
`position: sticky`, with no script. The fixed word is hidden from screen
readers, and each section heading holds its full name, "Dolfo Writes" or
"Dolfo Codes". On smaller screens the full headings show and the fixed word
does not.

## Finding a piece

Dolfo Writes at `/posts/` lists every article in two groups, newest first,
with its title, date, summary and "Featured" where it applies. From 992px the
groups sit side by side. On smaller screens they stack, with Leading teams
first. Each article states its own group. `data/groups.json` holds the group
names in page order, and `data/featured.json` holds the featured articles in
the spec's order. A private draft without a group appears under "No group
yet" in its local preview.

### Dolfo Codes and project pages

Dolfo Codes shows each project's name and status on the left, with its
summary and one link on the right. [The project list](../data/projects.json)
sets the order, and only the owner decides it. A project missing from the list
goes last. Below 62rem everything stacks.

A project page shows the name, status, summary and the same link as a filled
button. Each main heading in the body then sits beside its text. The page ends
with **Related articles**, which lists explicit connections in either
direction and nothing else. Dates and author stay in the structured data.

The one link is the `website`, or the `repository` when there is no website.
It reads **Join the waitlist** when `websitePurpose` is `waitlist`,
**Website** otherwise, and **GitHub repository** for a GitHub address. With
neither field there is no link. AI Hub House works either way.

The description of Dolfo Codes names only the projects on the page, so a
private draft is never mentioned. It becomes the approved sentence once all
three projects are public.

### Dolfo About

`content/about.md` holds the text. Whatever comes before its first heading
opens the page in large type. Each heading then sits beside its text, as on
project pages. `src/render/about.ts` adds the contact panel and the two closing
links, so an email link never has to be allowed in Markdown. The homepage uses
the same contact sentence.

The page has no project or article lists, date or byline. Its `summary` is the
description for search engines and is not shown on the page. The full name
appears here and on no other page, and the generated-site check enforces that.

Lab has no page today because it has no entries. Publishing an experiment or
playbook brings `/lab/` back. Until then it redirects.

Experiments can end with a separate limitations section.

### Old addresses

Lab, the archive, topics, tags and categories redirect permanently to Dolfo
Writes. `redirects` in `src/content/routes.ts` is the only list. The preview,
the packaged release, the content map and the deployment check all read it. A
new tag needs no entry, because its redirect comes from its feed.

Every feed keeps its address, including tag and category feeds. No page or
agent file links to a redirected address, and the sitemap leaves them out.
The two exceptions are data, not links to follow: the topic catalog and the
tag directory feed keep their original addresses so existing readers do not
break. Topics remain as labels for Search and the catalogs.

## Shared layout and design tokens

`assets/site.css` holds the colors, type and spacing for both themes. The
[redesign spec](https://github.com/dolfolife/dolfo.codes/issues/66) is the
source for their values.

### Type

- **Familjen Grotesk** is used everywhere. **Literata** is used for
  paragraphs and lists inside articles, which carry the `serif` class.
  Browsers download Literata only on those pages.
- Both are variable fonts with real italics, hosted in `assets/fonts/` beside
  their SIL Open Font License files. `fonts` in `src/content/routes.ts` lists
  the files for the build, the preview and the packaged release.
- The files cover Latin text. Arrows, check marks and emoji use the
  visitor's system fonts, and text shows in a system font until the files
  load.
- Body text is 18px with line height 1.6, or 1.7 in Literata. Headings are
  semibold with tight spacing. The homepage headline scales from 44px to
  108px and the contact heading from 40px to 80px.

### Header and appearance (AC3–AC6, AC9)

The skip link targets main content. The header has one row: **Dolfo**, which
leads home, then Writes, Codes, About and the theme icon. Codes and About
appear only when their pages exist. The current section is underlined and
marked with `aria-current`. Screen readers hear the full names, such as
"Dolfo Writes". The footer has Email, GitHub, LinkedIn, Search, RSS and For
Agents. The row wraps when the text is enlarged.

Browser titles end with "· Dolfo". Dolfo Writes, Dolfo Codes and Dolfo About
use their names alone. Both main feeds are called Dolfo Writes. "dolfo.codes"
appears only as an address.

The theme icon is a native button, 44px square and always named "Dark mode",
with a pressed state. It shows a sun in light and a moon in dark. It follows
the system setting until someone chooses, then remembers the choice. The
icon's shape comes from the same rules as the colors, so it is right on the
first frame. The button stays invisible until its script runs. Without
scripts, system colors still apply and the button is absent from keyboard
order.

### Motion

Three things move: the sun turns into the moon, colors fade between themes in
0.3 seconds, and pages fade into each other in 0.18 seconds with CSS only.
All three sit inside one `prefers-reduced-motion:no-preference` rule, so they
are off when a visitor asks for less motion. Browsers without page
transitions change pages normally.

### Color and contrast (AC6)

Each ratio pair gives contrast against the background first and the panel
second. `tests/design_test.ts` holds the values and computes the ratios.
Text, secondary text and accent must reach 4.5:1 on both. Borders of
controls must reach 3:1, so they use the secondary text color. Dividers are
decorative and exempt.

| Role | Token | Light | Ratios | Dark | Ratios |
| --- | --- | --- | --- | --- | --- |
| Background | `--canvas` | #ffffff | — | #0d1d17 | — |
| Panel and code background | `--surface` | #eaf3ee | — | #152a22 | — |
| Text | `--text` | #10291f | 15.45 / 13.65 | #e6f1eb | 15.05 / 13.09 |
| Secondary text, control borders | `--muted` | #4a6157 | 6.69 / 5.91 | #a3b9af | 8.39 / 7.29 |
| Accent, focus outline | `--accent` | #0a6b4a | 6.53 / 5.77 | #7bdcb0 | 10.54 / 9.16 |
| Dividers | `--line` | #cbdad2 | — | #2c4439 | — |

- Links use the text color with a thin underline. Hover changes them to the
  accent and thickens the line. The current page has a thicker line, and a
  pressed link has a double one. The focus outline is 3px with a 3px gap.
- **Read Dolfo Writes** is the only filled button. Other buttons have a
  border and accent lettering, and fill with the accent while pressed.
- Code uses the panel background in the system monospace font, without
  syntax colors. Its Copy button has no border.

### Layout and interaction (AC5, AC9)

Pages are up to 1440px wide, with side margins that grow from 1.25rem to
5rem. Text sits in a column 42rem (672px) wide.
Entry metadata stacks above titles below 48rem.
The spacing scale runs from xs through xl at 0.25, 0.5, 1, 1.5 and 2.5rem.
Long words wrap. Wide tables and preformatted code scroll locally.

Navigation, topic and artifact controls, disclosure summaries and form
controls target at least 44px per side. Inline reading links follow the text
line height.

Keep the skip link targeting main. Keep images within the column and retain
keyboard focus on scrollable code and tables.

## Site icon

The icon is the D logo with code brackets, white on black.
`static/favicon.svg` is the drawing, made of shapes only. The other icon files
are made from it:

- `favicon.ico` (16, 32 and 48px) and `favicon-96x96.png` keep the rounded
  corners.
- `apple-touch-icon.png` and the two `web-app-manifest` images fill the whole
  square, because phones cut their own corners. The logo is 10% smaller there
  so none of it is cut off.

Every page links the ICO, the SVG, the Apple icon and the web manifest, which
is named "Dolfo". `favicon-96x96.png` stays for older links. After changing the
drawing, make all the files again.

## Article components

`src/render/article.ts` renders articles. The other types keep the plain
column in `src/render/pages.ts`.

- **Top:** a link back to Dolfo Writes, the title, the summary, then
  "By Dolfo on January 29, 2026, 13 minute read". An update date appears only
  when supplied. Reading time counts Pandoc plain text at 220 words per
  minute, rounded up. The summary is also the description for search results.
- **On this page** lists the main sections when there are at least three.
  From 80rem (1280px) it sits beside the text, stays in view and marks the
  current section. Below that it is a folded box above the text. Both lists
  are in the page and CSS shows one, so neither needs scripts.
- **Text** is 42rem wide. Tables, figures and images on their own line can
  reach 56rem (896px). A wide table scrolls inside its own area, which
  keyboards can reach.
- **Code** is a tinted box without syntax colors. `assets/reading.js` adds
  the Copy button, which says when it has copied. If copying fails, it asks
  the reader to select the code. Without scripts there is no button. Below
  48rem the button sits above the code, so it never covers a line.
- **Keep reading** holds up to three entries: the article's projects, then
  `related` entries in source order, then entries that link to it, then its
  group, newest first. Relationships past the third are left out here and
  stay in the catalogs.
- Pandoc headings keep their generated IDs at every level, even when a body
  heading moves from level one to two. The frozen snapshot tests protect 79
  of the 82 historical targets on their original routes. The other three were
  the “Teamwork Series” headings, cut with the owner's approval.
- `reading.js` loads only on articles with a contents list and pages with
  code.

An approved article advertises its Markdown copy with a `rel="alternate"`
link in the page head. Nothing visible links to it.

Experiments, playbooks and pages end with **Related work**. It
shows all explicit connections, starting with projects, then related IDs in
source order, then incoming links. Topic matches fill the remaining places
up to three.

## Search

One box searches the full text of every article and project. Articles come
first, newest first, then projects in the owner's order. Lab entries follow
when there are any. Pages such as Dolfo About are left out.

Everything is listed until someone types. Without scripts the box stays hidden
and the page is the full list. The box appears once the index loads and matches
the list. If that fails, the page says search isn't working and keeps the list.

Results are the same list items in ranked order, with the summary or the text
around a matching word. The status line says how many there are, or "No
matches. Try fewer or different words." Screen readers announce it, and focus
stays in the box. Enter moves to the first result.

The address keeps the search in `q`, such as `/search/?q=Docker`, so it can be
shared. Older links with `type`, `topic` or `language` still open Search, but
those filters are gone and have no effect.

## Review

Run `deno task validate` for offline checks. The independent HTML check
compares the stylesheet and both browser modules with their sources and
checks which pages load each module.

During browser review, open a shared search URL, search by keyboard,
check the no-matches announcement and clear the box. Repeat with the index
request blocked and with JavaScript disabled to verify static navigation.

Further browser review remains pending. At phone and desktop widths, check the
Docker Sandboxes title, the Team Modes contents list, the mentoring table
and WorkChoir code. Tab through the skip link and disclosure, follow a
heading fragment, and compare copied text with the visible code. Repeat
with clipboard permission denied, reduced motion and both system palettes.

### Local review on 2026-12-23

This review and the header review below predate the new fonts, colors and header.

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
  and other browsers remain unverified.  These checks do not establish accessibility compliance.

### Header review on 2026-12-23

Headless Chromium 160 loaded all 36 generated HTML files from disk with
local stylesheet and theme script paths, omitting images and other executable
modules. Both stored overrides were present at the first animation frame
against opposite system preferences. Across 432 combinations of page,
override, 320/390/1280 CSS px and 100%/200% root text size, header links
and buttons fit horizontally with room for focus and measured at least
44 × 44 CSS px.

On Home, Tab reached skip, identity, the primary links and Dark mode in
order. Skip moved focus to main. Enter and Space toggled the setting,
the keyboard outline measured 3px and the accessibility tree exposed
Dark mode as a button with changing pressed state. The button and main
bounds stayed stable during activation and toggling at all three widths.
With storage denied, system changes and local toggling worked. With scripts
disabled the button stayed hidden and both system palettes applied.

This checks frame state and sampled geometry. Actual screen-reader speech,
native text and 400% browser zoom, cold-load paint timing, layout shift
metrics and other browsers remain unverified.

The generator ships the CSS source directly. The file opts out of automatic reformatting to retain
that spacing. Review CSS changes with the palette, reflow and payload checks.

## Static payload budgets

These are the uncompressed byte counts of a build on 2026-12-23. Individual
limits catch a single large page or asset even when the collection stays
under budget. Fonts have their own limit and do not count as media.

| Public output | Measured bytes | Maximum bytes |
| --- | ---: | ---: |
| HTML across 17 pages | 154,827 | 220,000 |
| Largest HTML page | 31,957 | 40,000 |
| Stylesheet | 12,161 | 14,000 |
| Fonts, all four files | 145,652 | 160,000 |
| JavaScript across three files | 6,904 | 8,000 |
| Search index at `/index.json` | 111,102 | 150,000 |
| Media including icons, without fonts | 161,690 | 770,000 |
| Largest media file, `/images/workchoir/library.png` | 117,885 | 200,000 |
| Entire public tree | 630,802 | 1,200,000 |

The tree total counts each file once and includes feeds, catalogs and
other formats. These sizes describe disk output. Browser transfer, cache
behavior and user experience require separate measurements. Investigate
growth by category and review new evidence before changing limits in
`scripts/check_performance.ts`.
