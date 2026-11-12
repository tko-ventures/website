// Canvas replay of simulated 2D possessions (schema bga.tracking2d/v0).
// One script drives every [data-court-replay] element on the page.

import { COURT, COURT_LINES } from "./court";
import { labelText } from "./labels";

interface Player { id: string; team: "home" | "away"; number: string; pos: string }
interface Event {
  type: string; t: number; t1?: number;
  from?: string; to?: string; by?: string; for?: string; on?: string;
  made?: boolean; points?: number;
}
interface Possession {
  id: string; title: string; note: string; fps: number; frames: number;
  offence: "home" | "away"; attacks: "left" | "right"; quarter: number; clock: number;
  labels: { play: string; defence: string; coverage: string };
  players: Player[]; tracks: Record<string, number[]>; ball: number[]; holder: (string | null)[];
  events: Event[];
}

const C = {
  floor: "#111317",
  paint: "rgba(255,107,26,0.06)",
  line: "rgba(238,237,232,0.26)",
  lineFaint: "rgba(238,237,232,0.12)",
  home: "#ff6b1a",
  away: "#8fb6ff",
  ball: "#ffd166",
  open: "#6fd3a0",
  cover: "rgba(238,237,232,0.38)",
  text: "#eeede8",
  dark: "#0a0b0d",
};

let dataPromise: Promise<Possession[]> | null = null;
function loadData(): Promise<Possession[]> {
  dataPromise ??= fetch("/data/possessions.json")
    .then((r) => {
      if (!r.ok) throw new Error(`possessions: HTTP ${r.status}`);
      return r.json();
    })
    .then((d) => d.possessions as Possession[]);
  return dataPromise;
}

const num = (p: Possession, id?: string) => {
  const pl = p.players.find((x) => x.id === id);
  return pl ? `#${pl.number}` : "";
};

function caption(p: Possession, e: Event): string {
  const n = (id?: string) => num(p, id);
  switch (e.type) {
    case "screen": return `${n(e.by)} sets a screen for ${n(e.for)}`;
    case "backscreen": return `${n(e.by)} back-screens for ${n(e.for)}`;
    case "tag": return `${n(e.on)} tags the roller ${n(e.for)}`;
    case "pass": return `${n(e.from)} passes to ${n(e.to)}`;
    case "shot": return `${n(e.by)} shoots: ${e.made ? "made" : "missed"} ${e.points ?? ""}`.trim();
    case "cut": return `${n(e.by)} cuts`;
    case "handoff": return `${n(e.by)} hands off to ${n(e.for)}`;
    case "drive": return `${n(e.by)} drives`;
    case "rebound": return `${n(e.by)} rebounds`;
    case "outlet": return `${n(e.by)} outlets to ${n(e.for)}`;
    case "help": return `Help defence on ${n(e.on)}`;
    case "flash": return `${n(e.by)} flashes to the high post`;
    case "switch": return `Defence switches onto ${n(e.on)}`;
    case "double": return `Double team on ${n(e.on)}`;
    case "rotation": return `Late rotation to ${n(e.on)}`;
    default: return e.type;
  }
}

function hullArea(pts: [number, number][]): number {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: [number, number][] = [], hi: [number, number][] = [];
  for (const p of s) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of s.reverse()) { while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
  const h = lo.slice(0, -1).concat(hi.slice(0, -1));
  let a = 0;
  for (let i = 0; i < h.length; i++) { const [x1, y1] = h[i], [x2, y2] = h[(i + 1) % h.length]; a += x1 * y2 - x2 * y1; }
  return Math.abs(a) / 2;
}

const fmtClock = (s: number) => {
  const v = Math.max(0, s);
  return `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, "0")}`;
};

class Replay {
  el: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  mode: "hero" | "full";
  data: Possession[] = [];
  p!: Possession;
  t = 0;
  playing = true;
  hold = 0;
  visible = true;
  last = 0;
  opts = { coverage: true, trails: true };
  dragging = false;
  scale = 1;
  ox = 0;
  oy = 0;
  view = { x0: -80, x1: COURT.length + 80 };
  reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  q = <T extends Element>(s: string) => this.el.querySelector<T>(s);

  constructor(el: HTMLElement) {
    this.el = el;
    this.canvas = el.querySelector("canvas")!;
    this.ctx = this.canvas.getContext("2d")!;
    this.mode = (el.dataset.mode as "hero" | "full") ?? "full";
  }

  async init() {
    try {
      this.data = await loadData();
    } catch {
      this.el.classList.add("is-error");
      return;
    }
    const start = this.data.findIndex((d) => d.id === this.el.dataset.start);
    this.buildControls();
    this.select(Math.max(0, start));
    if (this.reduced) this.pause();
    else this.play();

    new ResizeObserver(() => this.resize()).observe(this.canvas);
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; }, { threshold: 0.05 }).observe(this.el);
    this.resize();
    this.el.classList.add("is-ready");
    this.q("[inert]")?.removeAttribute("inert");
    requestAnimationFrame((ts) => this.tick(ts));
  }

  get duration() { return (this.p.frames - 1) / this.p.fps; }

  select(i: number) {
    this.p = this.data[i];
    this.t = 0;
    this.hold = 0;
    if (this.reduced) {
      const shot = this.p.events.find((e) => e.type === "shot");
      this.t = shot ? Math.max(0, shot.t - 0.4) : this.duration / 2;
    }
    this.el.querySelectorAll<HTMLButtonElement>("[data-chip]").forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
    const title = this.q<HTMLElement>("[data-title]");
    if (title) title.textContent = this.p.title;
    const note = this.q<HTMLElement>("[data-note]");
    if (note) note.textContent = this.p.note;
    this.canvas.setAttribute("aria-label", `Top-down court replay, simulated: ${this.p.title}. ${this.p.note}`);
    const ticks = this.q<HTMLElement>("[data-ticks]");
    if (ticks) {
      ticks.replaceChildren(...this.p.events.map((e) => {
        const s = document.createElement("span");
        s.style.left = `${(e.t / this.duration) * 100}%`;
        s.title = caption(this.p, e);
        if (e.type === "shot") s.className = "shot";
        return s;
      }));
    }
    this.resize();
  }

  buildControls() {
    const chips = this.q<HTMLElement>("[data-chips]");
    if (chips && !chips.querySelector("[data-chip]")) {
      chips.replaceChildren(...this.data.map((d) => {
        const b = document.createElement("button");
        b.type = "button";
        b.dataset.chip = "";
        b.textContent = d.title;
        return b;
      }));
    }
    this.el.querySelectorAll<HTMLButtonElement>("[data-chip]").forEach((b, i) => {
      b.addEventListener("click", () => { this.select(i); this.play(); });
    });
    this.q<HTMLButtonElement>("[data-toggle-play]")?.addEventListener("click", () => {
      if (this.playing) this.pause();
      else { if (this.t >= this.duration) this.t = 0; this.play(); }
    });
    const scrub = this.q<HTMLInputElement>("[data-scrub]");
    scrub?.addEventListener("pointerdown", () => { this.dragging = true; });
    for (const ev of ["pointerup", "pointercancel"]) scrub?.addEventListener(ev, () => { this.dragging = false; });
    scrub?.addEventListener("input", () => {
      this.pause();
      this.t = (Number(scrub.value) / 1000) * this.duration;
      this.hold = 0;
    });
    this.el.querySelectorAll<HTMLInputElement>("[data-opt]").forEach((cb) => {
      cb.addEventListener("change", () => { (this.opts as Record<string, boolean>)[cb.dataset.opt!] = cb.checked; });
    });
  }

  play() {
    this.playing = true;
    this.el.classList.add("is-playing");
    const b = this.q<HTMLButtonElement>("[data-toggle-play]");
    b?.setAttribute("aria-label", "Pause");
  }

  pause() {
    this.playing = false;
    this.el.classList.remove("is-playing");
    const b = this.q<HTMLButtonElement>("[data-toggle-play]");
    b?.setAttribute("aria-label", "Play");
  }

  resize() {
    if (!this.p) return;
    const w = this.canvas.clientWidth;
    if (!w) return;
    const narrow = w < 620;
    const pad = 80;
    // The box keeps the aspect CourtReplay.astro reserves (full court, or half court under
    // 620px), so switching possessions never moves the page. On the half court the view widens
    // to keep every player of this possession in it (a fast break crosses half court), and the
    // court is centred vertically in the box.
    const boxW = narrow ? COURT.length / 2 + 2 * pad : COURT.length + 2 * pad;
    if (narrow) {
      const xs = Object.values(this.p.tracks).flatMap((tr) => tr.filter((_, i) => i % 2 === 0));
      this.view = this.p.attacks === "right"
        ? { x0: Math.min(COURT.length / 2 - pad, Math.min(...xs) - pad), x1: COURT.length + pad }
        : { x0: -pad, x1: Math.max(COURT.length / 2 + pad, Math.max(...xs) + pad) };
    } else {
      this.view = { x0: -pad, x1: COURT.length + pad };
    }
    const vw = this.view.x1 - this.view.x0;
    const vh = COURT.width + 2 * pad;
    const h = Math.round((w * vh) / boxW);
    this.canvas.style.height = `${h}px`;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.scale = (w / vw) * dpr;
    this.ox = -this.view.x0 * this.scale;
    this.oy = (this.canvas.height - COURT.width * this.scale) / 2;
    this.draw();
  }

  X = (x: number) => this.ox + x * this.scale;
  Y = (y: number) => this.oy + y * this.scale;

  pos(id: string, f: number): [number, number] {
    const tr = this.p.tracks[id];
    const n = this.p.frames;
    const i = Math.min(Math.floor(f), n - 1);
    const j = Math.min(i + 1, n - 1);
    const a = f - i;
    return [tr[2 * i] + (tr[2 * j] - tr[2 * i]) * a, tr[2 * i + 1] + (tr[2 * j + 1] - tr[2 * i + 1]) * a];
  }

  ballAt(f: number): [number, number, number] {
    const b = this.p.ball;
    const n = this.p.frames;
    const i = Math.min(Math.floor(f), n - 1);
    const j = Math.min(i + 1, n - 1);
    const a = f - i;
    return [0, 1, 2].map((k) => b[3 * i + k] + (b[3 * j + k] - b[3 * i + k]) * a) as [number, number, number];
  }

  tick(ts: number) {
    const dt = Math.min(0.05, (ts - (this.last || ts)) / 1000);
    this.last = ts;
    if (this.visible && this.playing) {
      if (this.t < this.duration) {
        this.t = Math.min(this.duration, this.t + dt);
      } else {
        this.hold += dt;
        if (this.hold > 1.6) {
          if (this.mode === "hero") this.select((this.data.indexOf(this.p) + 1) % this.data.length);
          else { this.t = 0; this.hold = 0; }
        }
      }
    }
    if (this.visible) this.draw();
    requestAnimationFrame((n) => this.tick(n));
  }

  drawCourt() {
    const { ctx, X, Y, scale } = this;
    ctx.fillStyle = C.floor;
    ctx.fillRect(X(0), Y(0), COURT.length * scale, COURT.width * scale);
    ctx.fillStyle = C.paint;
    ctx.fillRect(X(0), Y(505), 580 * scale, 490 * scale);
    ctx.fillRect(X(2220), Y(505), 580 * scale, 490 * scale);
    ctx.lineWidth = Math.max(1, 5 * scale);
    ctx.lineJoin = "round";
    for (const l of COURT_LINES) {
      ctx.strokeStyle = l.faint ? C.lineFaint : C.line;
      ctx.beginPath();
      l.pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
      if (l.closed) ctx.closePath();
      ctx.stroke();
    }
  }

  draw() {
    if (!this.p) return;
    const { ctx, X, Y, scale, p } = this;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.drawCourt();

    const f = Math.min(this.t * p.fps, p.frames - 1);
    const r = Math.max(5 * dpr, 36 * scale);
    const offence = p.players.filter((x) => x.team === p.offence);
    const defence = p.players.filter((x) => x.team !== p.offence);
    const at = new Map(p.players.map((pl) => [pl.id, this.pos(pl.id, f)]));

    // trails, last 2 s
    if (this.opts.trails) {
      const back = Math.round(2 * p.fps);
      for (const pl of p.players) {
        const i0 = Math.max(0, Math.floor(f) - back);
        const col = pl.team === "home" ? C.home : C.away;
        ctx.lineWidth = Math.max(1.2 * dpr, 7 * scale);
        ctx.lineCap = "round";
        for (let i = i0; i < Math.floor(f); i++) {
          const [x1, y1] = this.pos(pl.id, i);
          const [x2, y2] = this.pos(pl.id, Math.min(i + 1, f));
          ctx.globalAlpha = 0.05 + 0.35 * ((i - i0) / back);
          ctx.strokeStyle = col;
          ctx.beginPath();
          ctx.moveTo(X(x1), Y(y1));
          ctx.lineTo(X(x2), Y(y2));
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    // nearest defender per attacker, and the most open attacker
    let open: { id: string; d: number } | null = null;
    const gaps: number[] = [];
    {
      ctx.setLineDash([5 * dpr, 5 * dpr]);
      ctx.lineWidth = Math.max(1, 1.2 * dpr);
      for (const a of offence) {
        const pa = at.get(a.id)!;
        let best: [number, number] | null = null, bd = Infinity;
        for (const d of defence) {
          const pd = at.get(d.id)!;
          const dd = Math.hypot(pa[0] - pd[0], pa[1] - pd[1]);
          if (dd < bd) { bd = dd; best = pd; }
        }
        if (!best) continue;
        gaps.push(bd);
        if (!open || bd > open.d) open = { id: a.id, d: bd };
        if (!this.opts.coverage) continue;
        ctx.strokeStyle = C.cover;
        ctx.beginPath();
        ctx.moveTo(X(pa[0]), Y(pa[1]));
        ctx.lineTo(X(best[0]), Y(best[1]));
        ctx.stroke();
        if (this.mode === "full" && scale > 0.25 * dpr) {
          ctx.font = `500 ${10 * dpr}px "JetBrains Mono", monospace`;
          ctx.fillStyle = "rgba(238,237,232,0.6)";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(`${(bd / 100).toFixed(1)}`, X((pa[0] + best[0]) / 2), Y((pa[1] + best[1]) / 2) - 8 * dpr);
        }
      }
      ctx.setLineDash([]);
    }

    // players
    const holder = p.holder[Math.round(f)];
    for (const pl of p.players) {
      const [x, y] = at.get(pl.id)!;
      const home = pl.team === "home";
      if (open && open.id === pl.id) {
        ctx.strokeStyle = C.open;
        ctx.lineWidth = 2 * dpr;
        ctx.beginPath();
        ctx.arc(X(x), Y(y), r + 5 * dpr, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (pl.id === holder) {
        ctx.strokeStyle = C.ball;
        ctx.lineWidth = 1.5 * dpr;
        ctx.beginPath();
        ctx.arc(X(x), Y(y), r + 2.5 * dpr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(X(x), Y(y), r, 0, Math.PI * 2);
      ctx.fillStyle = home ? C.home : C.dark;
      ctx.fill();
      if (!home) {
        ctx.strokeStyle = C.away;
        ctx.lineWidth = Math.max(1.5 * dpr, 6 * scale);
        ctx.stroke();
      }
      ctx.fillStyle = home ? C.dark : C.away;
      ctx.font = `600 ${Math.round(r * 1.02)}px "JetBrains Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(pl.number, X(x), Y(y) + r * 0.05);
    }

    if (open && this.opts.coverage) {
      const [x, y] = at.get(open.id)!;
      const label = `open ${(open.d / 100).toFixed(1)} m`;
      ctx.font = `600 ${11 * dpr}px "JetBrains Mono", monospace`;
      const tw = ctx.measureText(label).width + 12 * dpr;
      const bx = Math.min(Math.max(X(x) - tw / 2, 4), this.canvas.width - tw - 4);
      const above = Y(y) - r - 26 * dpr;
      const by = above < 40 * dpr ? Y(y) + r + 8 * dpr : above;
      ctx.fillStyle = "rgba(10,11,13,0.85)";
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 18 * dpr, 4 * dpr);
      ctx.fill();
      ctx.fillStyle = C.open;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(label, bx + 6 * dpr, by + 9.5 * dpr);
    }

    // ball, lifted by its height
    const [bx, by, bz] = this.ballAt(f);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.ellipse(X(bx), Y(by), Math.max(2.5 * dpr, 14 * scale), Math.max(1.5 * dpr, 8 * scale), 0, 0, Math.PI * 2);
    ctx.fill();
    const lift = bz * scale * 0.35;
    ctx.fillStyle = C.ball;
    ctx.beginPath();
    ctx.arc(X(bx) + lift * 0.3, Y(by) - lift, Math.max(3.5 * dpr, (14 + bz * 0.02) * scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(10,11,13,0.6)";
    ctx.lineWidth = 1 * dpr;
    ctx.stroke();

    this.hud(gaps, open, offence.map((a) => at.get(a.id)!));
  }

  hud(gaps: number[], open: { id: string; d: number } | null, attackers: [number, number][]) {
    const p = this.p;
    const set = (sel: string, v: string) => { const n = this.q<HTMLElement>(sel); if (n && n.textContent !== v) n.textContent = v; };
    set("[data-clock]", `Q${p.quarter} · ${fmtClock(p.clock - this.t)}`);
    set("[data-time]", `${this.t.toFixed(1)} s`);
    const recent = [...p.events].reverse().find((e) => e.t <= this.t + 0.05 && this.t - e.t < 2.4);
    set("[data-caption]", recent ? caption(p, recent) : "");
    this.q<HTMLElement>("[data-caption]")?.classList.toggle("on", !!recent);
    const scrub = this.q<HTMLInputElement>("[data-scrub]");
    if (scrub && !this.dragging) scrub.value = String(Math.round((this.t / this.duration) * 1000));
    if (this.mode === "full") {
      set("[data-open]", open ? `${num(p, open.id)} · ${(open.d / 100).toFixed(1)} m` : "–");
      set("[data-gap]", gaps.length ? `${(gaps.reduce((a, b) => a + b, 0) / gaps.length / 100).toFixed(1)} m` : "–");
      set("[data-spacing]", `${Math.round(hullArea(attackers) / 10000)} m²`);
      set("[data-labels]", labelText(p.labels));
    }
  }
}

export function mountReplays() {
  document.querySelectorAll<HTMLElement>("[data-court-replay]").forEach((el) => {
    if (el.dataset.mounted) return;
    el.dataset.mounted = "1";
    void new Replay(el).init();
  });
}
