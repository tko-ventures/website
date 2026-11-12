<img src="public/favicon.svg" width="64" height="64" alt="">

# TKO Ventures website

The public website of TKO Ventures, a vehicle for applied AI: computer vision systems that turn real-world footage into measurements. It has a home page and a case study of [basketball-game-analyzer](https://github.com/tko-ventures/basketball-game-analyzer).

Static site built with [Astro](https://astro.build) and deployed on Vercel.

## Develop

```bash
pnpm install
pnpm dev        # http://localhost:4321
pnpm build      # static output in dist/
pnpm preview    # serve dist/
```

## Layout

| Path | What it is |
|---|---|
| `src/pages/index.astro` | Home page |
| `src/pages/work/basketball-game-analyzer.astro` | Case study |
| `src/components/CourtReplay.astro`, `src/lib/replay.ts` | Canvas replay of 2D possessions: nearest-defender lines, the most open attacker, spacing |
| `src/components/PixelsToCourt.astro` | Build-time SVG that projects the court and players through a homography |
| `src/lib/court.ts` | FIBA court geometry in centimetres and the rectangle-to-quad homography |
| `public/data/possessions.json` | Eight simulated possessions, anonymised |
| `public/og.png` | Social preview image, a screenshot of the hero |

## Possession data

`public/data/possessions.json` is generated from the synthetic fixtures of basketball-game-analyzer (`data/fixtures/synthetic/`, schema `bga.tracking2d/v0`). The possessions are simulated, not measured, and the site says so wherever it shows them. The export drops player and team names and keeps every second frame.

```bash
pnpm export:possessions ../basketball-game-analyzer/data/fixtures/synthetic
```

## Case study numbers

Every figure on the case study page comes from that repository's `docs/metrics.md`, `docs/decisions.md`, `docs/gold.md` and `docs/costs.md`. Scores are on gold v0. When a new metrics row lands there, update the `stats`, `metrics` and `layers` arrays at the top of the case study page.

## Deploy

Pushes to `main` deploy to production through Vercel's Git integration, at https://www.tko.ventures (`tko.ventures` redirects there). `site` in `astro.config.mjs` is that domain, so canonical and Open Graph URLs use it.
