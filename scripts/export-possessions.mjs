#!/usr/bin/env node
// Export the simulated 2D possessions of basketball-game-analyzer
// (data/fixtures/synthetic/*.json, schema bga.tracking2d/v0) into one compact,
// anonymised file for the case-study replay: public/data/possessions.json.
//
// Usage: node scripts/export-possessions.mjs <path-to>/basketball-game-analyzer/data/fixtures/synthetic
//
// What changes on the way:
// - player names and team names are dropped; players keep team, number and position;
// - positions are rounded to whole centimetres and kept on every 2nd frame (12.5 fps),
//   the page interpolates between them;
// - only the fields the replay draws are kept.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const src = process.argv[2];
if (!src) {
  console.error("usage: export-possessions.mjs <fixtures dir>");
  process.exit(1);
}

const STEP = 2;

// Short captions written for the website, from docs/fixtures.md of the source project.
const ABOUT = {
  "q1-0842-high-pnr": {
    title: "High pick-and-roll",
    note: "The roll pulls the corner defender in to tag, and the pass goes to the corner three he left.",
  },
  "q1-0615-horns": {
    title: "Horns into a drive",
    note: "A hand-off and a drive into a crowded lane end in a contested shot while the weak-side wing stands open.",
  },
  "q2-0730-spain-pnr": {
    title: "Spain pick-and-roll",
    note: "A back-screen on the dropping centre frees the roller for a lay-up.",
  },
  "q2-0305-fast-break": {
    title: "Fast break, 3 on 2",
    note: "Outlet pass, wide lanes, and a lay-up before the defence is set.",
  },
  "q3-0910-rotations": {
    title: "Help and recover",
    note: "Two drives, help and recovery on time, a contested corner three, a defensive rebound.",
  },
  "q3-0548-zone-attack": {
    title: "Attacking a 2-3 zone",
    note: "A high-post flash and one extra pass find the open corner three.",
  },
  "q4-0420-switch-double": {
    title: "Switch and double team",
    note: "A switch, a post-up, a double team, and a late last rotation that leaves an open three.",
  },
  "q4-0038-stagger": {
    title: "Stagger screens",
    note: "Staggered screens free the shooter for a catch-and-shoot three in the last minute.",
  },
};

const ORDER = Object.keys(ABOUT);
const files = readdirSync(src).filter((f) => f.endsWith(".json"));
const out = [];

for (const f of files) {
  const d = JSON.parse(readFileSync(join(src, f), "utf8"));
  if (d.schema !== "bga.tracking2d/v0" || d.synthetic !== true) {
    throw new Error(`${f}: not a synthetic bga.tracking2d/v0 fixture`);
  }
  const about = ABOUT[d.id];
  if (!about) throw new Error(`${f}: no caption for ${d.id}`);

  const keep = (arr) => arr.filter((_, i) => i % STEP === 0);
  const players = d.players.map((p) => ({ id: p.id, team: p.team, number: p.number, pos: p.pos }));
  const tracks = {};
  for (const p of players) {
    tracks[p.id] = keep(d.tracks[p.id]).flatMap(([x, y]) => [Math.round(x), Math.round(y)]);
  }
  const ball = keep(d.ball).flatMap(([x, y, z]) => [Math.round(x), Math.round(y), Math.round(z)]);
  const holder = keep(d.holder);
  const events = d.events.map((e) => {
    const k = { type: e.type, t: e.t };
    for (const key of ["t1", "from", "to", "by", "for", "on", "made", "points"]) {
      if (e[key] !== undefined) k[key] = e[key];
    }
    return k;
  });

  out.push({
    id: d.id,
    ...about,
    fps: d.fps / STEP,
    frames: holder.length,
    offence: d.offence,
    attacks: d.attacks,
    quarter: d.game.quarter,
    clock: d.game.clock_start_s,
    labels: d.labels,
    players,
    tracks,
    ball,
    holder,
    events,
  });
}

out.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

const dest = resolve(new URL("..", import.meta.url).pathname, "public/data/possessions.json");
writeFileSync(
  dest,
  JSON.stringify({ schema: "bga.tracking2d/v0", synthetic: true, court: { length_cm: 2800, width_cm: 1500 }, possessions: out }),
);
console.log(`wrote ${out.length} possessions to ${dest}`);
