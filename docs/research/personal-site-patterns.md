# What strong current personal sites do well

The strongest examples say who the person is and what they work on in one
or two sentences, then point to a small, deliberate selection of work. Their
character comes from one or two distinctive choices around plain, readable
text. This note reports findings and options. It does not choose a direction.

Research for [issue 51](https://github.com/dolfolife/dolfo.codes/issues/51).
All sites and standards were observed on **2026-12-23**.

## Main findings

1. **Introductions are short and specific.** Eight of the 12 homepages state
   a role, subject or body of work in their opening text. Current work and
   named books or projects carry more information than adjectives.
2. **Selection helps newcomers; chronology helps returning readers.** Several
   sites offer both: recent posts plus popular, starred or "start here" work.
3. **Good project entries explain the person's part.** The clearest format
   found gives role, what, why, impact and collaborators.
4. **Reading text is conservative.** Body text in the measured samples is
   16-17px in columns about 570-740px wide. Personality sits in headings,
   one accent color or an illustration.
5. **Icon-only theme controls are common but not consistently built.** Six
   sites have a theme control, five of them icon-only. One of those five
   cannot be reached with the Tab key.
6. **Sites disagree on what the sun or moon means.** Some show the current
   theme, others the theme you will get. The accessible name must be clear
   whichever is used.

## Sites observed

The sample is a judgment-based selection, not a ranking or survey. The first
four are engineering leaders or people who write for them.

| Site | Notable observation |
| --- | --- |
| [Will Larson](https://lethain.com/) | One-paragraph introduction naming four books, then a dated list with starred posts |
| [Lara Hogan](https://larahogan.me/) | Name, one-line role and audience, portrait; then book, blog, speaking and technical work |
| [Michael Lopp, Rands in Repose](https://randsinrepose.com/) | Opens on writing; the introduction is on [About](https://randsinrepose.com/about/) |
| [Addy Osmani](https://addyosmani.com/) | Very large name, role, dense biography, stage photo, books; separate [Built](https://addyosmani.com/built/) page |
| [Simon Willison](https://simonwillison.net/) | Dense weblog with content types, topics and a Highlights column |
| [Lee Robinson](https://leerob.com/) | Bio with Default and Long versions; undated topic Notes separated from dated Blogs |
| [Josh W. Comeau](https://www.joshwcomeau.com/) | Illustrated header, articles, categories and popular content |
| [Maggie Appleton](https://maggieappleton.com/) | One-sentence statement in large serif type; writing grouped by kind |
| [swyx](https://swyx.io/) | Short introduction, 11 selected essays, then "What I'm building" |
| [Anthony Fu](https://antfu.me/) | Compact biography listing projects by relationship: creator, core team, maintainer |
| [Kent C. Dodds](https://kentcdodds.com/) | Mission statement with "Read the blog" and "Take a course" actions |
| [Julia Evans](https://jvns.ca/) | Two-line welcome, 10 recent posts, then every post by category |

**Method.** Each homepage was rendered in Chromium through Playwright at
1280x800, with a screenshot reviewed and computed styles read. Homepages
were also loaded at 390px wide, with dark and reduced-motion preferences
emulated. Secondary pages were checked for text and headings only, not
visual design.

## Introducing the person

- **Role plus audience.** Hogan: "Author, public speaker, and coach for
  managers and leaders across the tech industry." A visitor learns who she
  is and whether the site is for them.
- **Statement of the work.** Appleton leads with what she makes, then adds
  her disciplines and current workplace in two smaller lines.
- **Evidence in the introduction.** Larson links his books and Fu links his
  projects inside the introduction instead of describing seniority.
- **Bio at several lengths.** Robinson offers two on the homepage. swyx offers
  short, medium and long versions on [About](https://swyx.io/about), along
  with bios and photos.
- **Faces are optional.** Only Hogan and Osmani show a photograph in the first
  desktop screen. Comeau and Dodds use illustrated characters.
- **Writing-first has a cost.** Lopp, Willison and Comeau show no biography in
  the first desktop screen. This may suit an established readership; it
  gives a new visitor less to go on.

## Organizing projects, writing and about

- **Separate by purpose.** Robinson splits undated topic Notes from dated Blogs.
  Appleton's menu gives each kind a short definition, such as Essays,
  "Opinionated, long-form narrative writing with an agenda".
- **Mark good starting points.** Larson stars selected posts and links to
  Popular. swyx labels one essay "start here". Willison keeps Highlights
  beside the chronological stream.
- **Feature few projects, link to the rest.** swyx's "What I'm building"
  describes two main projects in one line each. Fu's
  [Projects](https://antfu.me/projects) page opens with "Current Focus",
  then groups the larger list.
- **Explain contribution.** Osmani's [Built](https://addyosmani.com/built/)
  entries use a role label, What, Why, Impact and named collaborators. This
  suits leadership work, where the person did not build everything alone.
- **Connect projects and writing.** Evans's
  [Projects](https://jvns.ca/projects/) page gives years, reasons for building
  and, for some entries, a related post. It also warns that it may be out
  of date.
- **Use About for depth.** swyx routes visitors by need: reading, projects,
  company building, sponsorship, bio or the longer story.

## Typography, spacing, color and motion

Values are computed styles from the first substantial homepage paragraph.

| Site | Text size / line height | Paragraph width | Typeface |
| --- | --- | --- | --- |
| Larson | 16 / 24px | 736px | Avenir Next stack |
| Lopp | 17 / 25.5px | 575px | Ideal Sans |
| Robinson | 17 / 27.2px | 600px | Iowan Old Style stack |
| Comeau | 16 / 24px | 627px | Wotfard |
| Fu | 16 / 28px | 656px | Inter |
| Evans | 16 / 20px | 570px | PT Serif |

- **Type contrast.** Appleton pairs an 82px Canela Deck heading with light
  Lato text. swyx pairs a 74px Newsreader heading with Inter. Lopp keeps
  headings modest and uses a slab serif with a sans-serif body.
- **Spacing.** Larson, Robinson and Fu separate groups mostly with space and
  thin rules. Willison shows that a dense page can also work when labels
  and hierarchy are strong.
- **Color.** Lopp and Evans use one strong accent, red-orange and orange, for
  brand and links. Appleton uses warm off-white with dark text and a small
  red accent.
- **Dark themes are designed separately.** In dark mode Lopp's accent becomes
  lighter and Comeau's whole illustration changes.
- **Motion can be switched off.** At the time sampled, Comeau's page had one
  running animation and Fu's had 14; both had none with reduced motion
  requested. MDN notes that motion can cause
  [discomfort for people with vestibular disorders](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion).
- **Narrow screens need checking.** Osmani's homepage scrolled sideways at
  390px (content width 1264px), with most navigation links off screen.

## Icon-only theme switching

### What the sites do

| Site | Element and accessible name | Icon in light theme | Notes |
| --- | --- | --- | --- |
| Lopp | Button, "Toggle dark mode", with `aria-pressed` | Moon | Name stays fixed; state changes; 32x32px |
| Comeau | Button with visually hidden "Activate dark mode" | Sun | Name changes to "Activate light mode"; 32x32px |
| Dodds | Button with visually hidden "Switch to ... mode" | Sun, or a laptop when following the system | Cycles system, light, dark; the name changes; 56x56px |
| Fu | `<a>` without `href`, `title="Toggle Color Scheme"` | Sun | Skipped by Tab; no role or name in the accessibility snapshot; about 19x24px |
| Willison | Footer button, "Theme: Light. Click to switch to dark." | Not separately verified | Cycles auto, light, dark; name gives state and next action; about 31x18px |
| swyx | Button, "Toggle Dark Mode", with `aria-pressed` | Moon plus the word "dark" | Included for comparison; not icon-only |

Except for Willison's, these controls sit in the header. All six sites
followed a dark system preference with no saved choice, and kept a manual
choice after reload. Robinson and Appleton also turned dark with the system
preference; no theme control was found on their homepages.

### What the standards say

- Choose **one** naming approach. With `aria-pressed`, the label must not
  change. If the label changes, omit `aria-pressed`
  ([WAI-ARIA APG, Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/);
  [MDN, aria-pressed](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-pressed)).
  A switch also needs a fixed label
  ([APG, Switch](https://www.w3.org/WAI/ARIA/apg/patterns/switch/)).
- Name, role and state must be available to assistive technology
  ([WCAG 2.2, 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html)).
  APG advises against relying on `title`, whose tooltip is not available to
  sighted users without a pointing device
  ([Names and descriptions](https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/)).
- Targets need at least 24x24 CSS px, with exceptions such as spacing
  ([WCAG 2.2, 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)).
  The visuals needed to identify a control need 3:1 contrast
  ([1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)).
- `prefers-color-scheme` reads the visitor's
  [system or browser preference](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-color-scheme).
  The `color-scheme` property makes
  [scrollbars and form controls match](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/color-scheme).

### Two valid naming options

| Option | Name in light theme | Name in dark theme | State |
| --- | --- | --- | --- |
| Fixed name | "Dark mode" | "Dark mode" | `aria-pressed` false, then true |
| Action name | "Switch to dark mode" | "Switch to light mode" | None |

In either case, use a native `button` and hide the decorative icon from
assistive technology. The icon can show the current theme or the next one,
but should do so consistently.

## Patterns that look overused

This is a judgment informed by the 12 sites, not a measure of the wider web.
Repetition does not make a pattern wrong; it makes it less distinctive.

- **"Hey, I'm..." greetings.** Five homepages use a version of this: Larson,
  swyx, Fu, Dodds and Evans. The useful part is the sentence that follows.
- **Warm paper background with a large editorial serif.** Appleton and swyx
  both use it. swyx adds handwriting, tape and postcards that are personal
  to him and would look borrowed elsewhere.
- **Small colored uppercase labels above sections.** Seen on Comeau and swyx.
- **Pills and badges for everything.** Topic, category or project pills appear
  on Lopp, Willison, Comeau and Fu. They weaken hierarchy when numerous.
- **Rows of unlabeled icons.** Fu's header has seven, including the theme
  control. A familiar theme icon is easier to read alone than in a long row.
- **Audience and impact counters.** Dodds, swyx and Osmani show large numbers.
  Without comparable, verifiable figures the format adds little.
- **Mascots and decorative interaction.** Comeau and Dodds make these part of
  their teaching brands; copied without that link, they are decoration.

## Patterns to consider

These are inputs for later decisions, not recommendations of a direction.

- Open with role, subjects and audience, then one line of current work.
- Put a few chosen projects and articles before full archives.
- Give each project a consistent summary: role, problem, result, people.
- Separate evergreen leadership writing from dated posts, or mark a few
  articles as starting points.
- Choose one distinctive element, such as type, accent color or
  illustration, and keep reading text plain.
- Follow the system theme first, then remember a manual choice.

## Limits and unverified points

- No visitor research or analytics were available. Statements about what
  helps visitors are design judgments.
- No screen reader was used. Names and roles come from markup and Chromium's
  accessibility snapshot. Tab access was tested for Lopp, Comeau, Fu and
  swyx only. Icon contrast was not measured.
- Animation counts are single samples and miss motion drawn on canvas or
  started by scrolling, hovering or clicking.
- The 390px check measured layout width; only Osmani's narrow layout was
  reviewed visually. Real devices and other browsers were not tested.
- Charity Majors's [charity.wtf](https://charity.wtf/) was opened but excluded
  because a Substack subscription screen covered the homepage.
