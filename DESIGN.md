# DESIGN.md

<!--
Read by agents before any UI, prototype, or visual work on this site. Keep it under ~250 lines.
Exact values only; TODO where a value is not known. Product, principles and voice were confirmed
by the owner on 2026-11-12. Lines still marked (unconfirmed) need the owner's yes.
-->

## Product

The public website of TKO Ventures, a small venture studio for applied AI systems measured against ground truth. Three pages: a home page, the anycourse interactive learning platform page (`/work/anycourse/`), and a case study of the basketball-game-analyzer pipeline (`/work/basketball-game-analyzer/`). Readers are technical buyers, engineers and partners who will check the numbers, plus investors skimming for credibility.

## Principles

1. **Show the measurement, not the adjective.** Every claim carries a number, what it counts, and its baseline.
2. **Label honestly.** Simulated data says "simulated" wherever it appears; baselines say "baseline". A reader should never have to ask whether something is real.
3. **The product is the illustration.** Visuals are real pipeline output or drawn from its geometry (court, homography, tracks), never stock imagery.
4. **Quiet frame, loud data.** Dark, calm chrome; the accent goes to the few things that matter on each screen.

## Voice

- First person plural ("we build"), plain, short sentences, British spelling (metres, licences, colour).
- Headings are sentence case and end with a full stop: "The court is the coordinate system."
- Buttons: verb plus object, sentence case ("Read the case study", "Source on GitHub"). Primary buttons carry a trailing `→`.
- Numbers: positive first, with raw counts and the baseline ("752 → 190 track fragments", "0.648 HOTA, baseline").
- Contact address: `hi@tko.ventures`, shown in the contact section and the footer.
- Words we avoid: hype ("revolutionary", "cutting-edge"), "AI-powered" as a label, people's names in data (possessions are anonymised).

## Colour

Source: `src/styles/global.css` (`:root`). Dark only (`color-scheme: dark`); there is no light theme.

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#0a0b0d` | page ground, `theme-color` |
| `--bg-2` | `#0f1114` | inset panels: principle cards, stat cells, replay stage |
| `--surface` | `#14171b` | raised cards (case card), nav hover/current |
| `--surface-2` | `#1a1e23` | second raised level |
| `--line` | `#24282f` | hairlines, section borders, card borders |
| `--line-2` | `#333842` | stronger hairlines: tags, timeline track |
| `--line-control` | `#5c6574` | outline of anything clickable: ghost buttons, replay chips (3.35:1 on `--bg`) |
| `--text` | `#eeede8` | headings, body on cards |
| `--text-2` | `#c4c5c9` | body copy, ledes |
| `--muted` | `#8d9099` | captions, eyebrows, labels (6.3:1 on `--bg`) |
| `--accent` | `#ff6b1a` | primary button, eyebrow square, brackets, logo, home team, focus ring |
| `--accent-2` | `#ff8c4a` | link hover, primary hover, accent text on dark |
| `--accent-soft` | `rgb(255 107 26 / 0.12)` | accent tints (status pill) |
| `--away` | `#8fb6ff` | away team in court graphics |
| `--ball` | `#ffd166` | ball; "Simulated tracking data" badge |
| `--ok` | `#6fd3a0` | most open attacker; "Done" status |

- Text on the accent is `#120802`, never white.
- Court graphics repeat these hex values in code: `src/lib/replay.ts` (top) and `src/components/PixelsToCourt.astro`. Change them together with the tokens.
- Court surfaces are not tokens, and the two graphics disagree (TODO: pick one):
  - replay (`replay.ts`): floor `#111317`, lines `rgb(238 237 232 / 0.26)`, faint lines `/ 0.12`
  - pixels-to-court (`PixelsToCourt.astro`): ground `#0d0f12`, floor `#17191d`, lines `/ 0.32`, faint lines `/ 0.14`
  - both: paint (the key) is the accent at 0.06–0.07 alpha

## Type

Source: `@fontsource-variable/inter-tight` and `@fontsource/jetbrains-mono` (400, 500), imported in `global.css`. The Inter Tight latin file is preloaded in `src/layouts/Base.astro`. Both are OFL, fine to embed.

| Role | Family | Weight | Size / line height |
| --- | --- | --- | --- |
| Display (h1) | Inter Tight | 600 | `clamp(2.5rem, 6vw, 4.6rem)` / 1.02, tracking -0.04em |
| Heading (h2) | Inter Tight | 600 | `clamp(1.9rem, 3.6vw, 2.8rem)` / 1.1, tracking -0.035em |
| Heading (h3) | Inter Tight | 600 | 1.2rem / 1.1 |
| Lede | Inter Tight | 400 | `clamp(1.1rem, 1.6vw, 1.3rem)` / 1.55, `--text-2` |
| Body | Inter Tight | 400 | 17px / 1.6, features `ss01`, `cv11` |
| Button | Inter Tight | 550 | 0.98rem |
| Eyebrow, labels | JetBrains Mono | 500 | 0.75rem, uppercase, tracking 0.08em, `--muted` |
| Numbers, code, tags | JetBrains Mono | 400 / 500 | tags 0.72rem; stats 1.45rem and up |

Headings use `text-wrap: balance`, paragraphs `text-wrap: pretty`.

## Shape and space

- Layout: `.wrap` max 1180px plus gutters of `clamp(20px, 4vw, 40px)`. Sections: `.section`, vertical padding `clamp(72px, 10vw, 128px)`, hairline top border.
- Radii: `--radius` 14px (cards, stage, tables), `--radius-sm` 8px (nav items, inset grids, figures), 999px (buttons, tags, pills).
- Nested corners: inner = outer minus inset. Stat grids inside cards use 8px.
- Edges: 1px `--line` hairlines; grids of cells are drawn with `gap: 1px` over a `--line` background. No drop shadows.
- Buttons are 48px tall; tags 26px.
- Breakpoints in use: 960, 900, 820, 720, 620, 600, 520, 480, 340px. Check 1440, 1280 and 390 at least.

## Motion

- Hover and press: 150ms (`0.15s`) colour, border and 1px lift on buttons; cards lift 2px over 200ms.
- The replay canvas fades in over 500ms once its data is drawn; its box is reserved before that.
- The only looping motion is the replay itself and its "live" dot, and only while playing.
- Reduced motion: smooth scrolling off and the replay starts paused (`src/lib/replay.ts`).

## Imagery

- Illustration is the product's own geometry: FIBA court lines, homography quads, tracks, detection brackets. Built in SVG or canvas from `src/lib/court.ts`, not drawn by hand.
- The logo is `src/components/Logo.astro`, the official mark since 2026-11-20: a T built from two blocks, a lintel resting on a post, for a studio that builds. On a 64-unit grid: lintel 50 × 18, post 18 × 26, a 4-unit gap, corner radius 3.5, `#ff6b1a`. It carries no product imagery on purpose: TKO Ventures is a venture studio, and the mark must fit whatever it builds next. The earlier marks (four brackets around a ball, the "T on target" monogram, and `assets/icon.svg` "TV") are retired. Never use them.
- Lockup: mark, then "**TKO** Ventures" in Inter Tight, TKO 650 and Ventures 420, tracking -0.015em, one colour. The mark's ink is 1.7× the cap height, the gap 0.8× the cap height. In the header that is the 28px mark, a 7px gap and 1.05rem text; the wordmark is hidden below 340px.
- Brand files, outlined (no font needed): `assets/brand/`. `tko-ventures-logo.svg` (dark grounds), `-on-light.svg`, `-stacked.svg`, `-stacked-on-light.svg`, `-white.svg` and `-black.svg` (one colour, for photos and print), `tko-ventures-mark.svg`, `tko-ventures-icon.svg` (the favicon), plus PNGs. Clear space round any lockup: the lintel's height at that size.
- Favicon `public/favicon.svg` is the mark at 0.8 scale on a `#0a0b0d` square, radius 14, the same file as `assets/brand/tko-ventures-icon.svg`.
- Social preview: `public/og.png`, a screenshot of the hero.
- Third-party logos: none on the site today.

## Building blocks

- No component library. Shared styles are global classes in `src/styles/global.css`; components are in `src/components/`, and the page shell is `src/layouts/Base.astro`.
- Tokens: CSS custom properties on `:root` in `global.css`. Page styles are scoped `<style>` blocks in each `.astro` file.
- Icons: none. Arrows are the text glyph `→` (`aria-hidden`); play and pause are inline SVG in `CourtReplay.astro`.
- Preview: `pnpm dev` (port 4321) or `pnpm build && pnpm preview`.

| Need | Use | Not |
| --- | --- | --- |
| Section | `<section class="section">` + `.wrap` + `.section-head` (eyebrow, h2, p) | custom padding per section |
| Section label | `<span class="eyebrow">` (mono, accent square) | a new caption style |
| Intro paragraph | `.lede` | a one-off font size |
| Call to action | `.btn.btn-primary` (one per view) + `.btn.btn-ghost` | a styled `<a>` |
| Chip, tech name | `.tag` inside `.tags` | a bordered span |
| Featured card | `.brackets` on a host with `border-radius: var(--radius)` and no `overflow: hidden` | brackets on a clipped host |
| Court replay | `<CourtReplay mode="hero" \| "full">`; chips, title and labels are rendered at build time from `possessions.json` | another canvas |
| anycourse diagram | `<AnycourseStage mode="compact" \| "full">`; SVG steps and metrics from `kafka/the-log` | a screenshot of a lesson |
| Possession labels | `labelText()` in `src/lib/labels.ts` (plain words) | raw data keys like `high_pnr` |
| Pixels-to-court figure | `<PixelsToCourt>` | a screenshot of it |
| No line break | `<span class="nowrap">` (e.g. "fine-tuned" in headings) | `&nbsp;` hacks |
| No lone last word | `keepLast()` from `src/lib/text.ts` on copy kept in arrays; `&nbsp;` before the last word in static markup | shrinking type |
| Hidden label | `.sr-only` | `display: none` on accessible text |

## Graphics

- Ground: `#efede8`, a light warm grey, clearly different from the dark screenshots.
- Annotation ink: `#d6247f` (magenta). The site never uses it, so a note never reads as UI. Never the orange accent.
- Annotation style: the readers are technical, so use straight leaders that end in a solid dot, with labels in Inter Tight. No numbered pins.
- Tag and heading font: Inter Tight 600. Small print: JetBrains Mono 400.
- Cover for announcements: `--bg` ground, one orange accent word in the headline (as the hero does), the logo top left. (unconfirmed)

## Do / Don't

### Honesty and numbers

- **Do** state what each number counts and its baseline. A bare "87%" can read as anything.
- **Do** label simulated or staged data on the graphic itself ("Simulated tracking data" badge), not only in a caption.

### Loading and layout

- **Do** reserve the final box of anything drawn late (canvas, figures) in CSS. The replay once jumped 175px at phone width when its data arrived.
- **Do** keep a surface the same size across its states. A jump reads as a glitch.

### Emphasis

- **Do** keep one primary button per view; everything else is ghost or a text link.
- **Do** make `hi@tko.ventures` (a `mailto:` link) the primary action wherever we ask the reader to get in touch. A contact section without a way to contact us is a dead end.
- **Do** keep accent glows to the three places that have them (hero, case card, contact), at alpha 0.13 or less. **Don't** add gradient text or gradient borders.
- **Do** use eyebrows: on this site they are part of the brand (mono label plus accent square). Use one per section head, above the h2, and none elsewhere.

### Copy

- **Do** use the shortest label that works, and the same word for the same thing on both pages.
- **Don't** add a subtitle that restates the heading.
- **Don't** let a hyphenated compound split across lines in a heading or label; wrap it in `.nowrap`.
- **Don't** write "above" or "below" in copy; the layout reflows.

### Visual

- **Do** make nested corners concentric. The bracket motif follows `--radius` exactly, and its host must not clip it.
- **Do** measure alignment of sibling figures and captions; panels with different aspect ratios align by their tops.
- **Do** keep translucency and blur for the sticky header only.
- **Don't** use drop shadows; depth comes from `--bg` / `--bg-2` / `--surface` steps and hairlines.

### Logo

- **Do** use the files in `assets/brand/` or `Logo.astro`; **don't** retype the wordmark in a font. The files are outlined so they look the same everywhere.
- **Don't** recolour, outline, rotate or add effects to the mark. It is the accent orange, or all white or all black on photos and in print. On the accent ground use the black version, never orange on orange.
- **Don't** set "Ventures" heavier than "TKO". The name is TKO; Ventures is the descriptor.
- **Don't** put product or sport imagery in the logo (court lines, a ball, detection brackets, a camera). Those belong to the case studies. The owner asked for a mark that is not about basketball, and no boxing or knockout reference either.
- **Don't** set "TKO" as a loud display logotype in the header. Tried as cut-out block letters: it outweighed the navigation and crowded the phone header.

### Motion

- **Do** keep transitions at 150–200ms, ease, no spring. **Don't** animate on first paint except the replay fading in.
- **Do** give any motion that runs longer than 5 seconds a visible, labelled pause control (WCAG 2.2.2). The hero replay has a "Pause / Play" pill beside its clock (`.hud-btn` in `CourtReplay.astro`).

## Sources

- Tokens: `src/styles/global.css`
- Court geometry and colours in code: `src/lib/court.ts`, `src/lib/replay.ts`, `src/components/PixelsToCourt.astro`
- Case study numbers: basketball-game-analyzer `docs/metrics.md`, `docs/decisions.md`, `docs/gold.md`, `docs/costs.md` (see README)
- Brand guide, design files: none (TODO if they exist)
