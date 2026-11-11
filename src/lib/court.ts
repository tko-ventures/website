// FIBA court geometry in centimetres. x runs along the court from the left
// baseline (0 to 2800), y across it from the top sideline (0 to 1500).

export const COURT = { length: 2800, width: 1500 } as const;

export type Pt = [number, number];
export interface Line {
  pts: Pt[];
  closed?: boolean;
  faint?: boolean;
}

const MID_Y = COURT.width / 2;
const BASKET_X = 157.5;
const THREE_R = 675;
const THREE_SIDE = 90;
const KEY_LEN = 580;
const KEY_HALF = 245;
const CIRCLE_R = 180;

function arc(cx: number, cy: number, r: number, a0: number, a1: number, n = 48): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

function half(): Line[] {
  const threeX = BASKET_X + Math.sqrt(THREE_R ** 2 - (MID_Y - THREE_SIDE) ** 2);
  const threeA = Math.atan2(THREE_SIDE - MID_Y, threeX - BASKET_X);
  return [
    // paint
    { pts: [[0, MID_Y - KEY_HALF], [KEY_LEN, MID_Y - KEY_HALF], [KEY_LEN, MID_Y + KEY_HALF], [0, MID_Y + KEY_HALF]] },
    // free-throw circle: solid outside the paint, faint inside
    { pts: arc(KEY_LEN, MID_Y, CIRCLE_R, -Math.PI / 2, Math.PI / 2, 32) },
    { pts: arc(KEY_LEN, MID_Y, CIRCLE_R, Math.PI / 2, (3 * Math.PI) / 2, 32), faint: true },
    // three-point line
    {
      pts: [
        [0, THREE_SIDE],
        ...arc(BASKET_X, MID_Y, THREE_R, threeA, -threeA, 64),
        [0, COURT.width - THREE_SIDE],
      ],
    },
    // no-charge semicircle
    {
      pts: [
        [120, MID_Y - 125],
        ...arc(BASKET_X, MID_Y, 125, -Math.PI / 2, Math.PI / 2, 24),
        [120, MID_Y + 125],
      ],
    },
    // backboard and rim
    { pts: [[120, MID_Y - 90], [120, MID_Y + 90]] },
    { pts: arc(BASKET_X, MID_Y, 22.5, 0, Math.PI * 2, 16), closed: true },
  ];
}

function mirror(l: Line): Line {
  return { ...l, pts: l.pts.map(([x, y]) => [COURT.length - x, y] as Pt) };
}

export const COURT_LINES: Line[] = [
  { pts: [[0, 0], [COURT.length, 0], [COURT.length, COURT.width], [0, COURT.width]], closed: true },
  { pts: [[COURT.length / 2, 0], [COURT.length / 2, COURT.width]] },
  { pts: arc(COURT.length / 2, MID_Y, CIRCLE_R, 0, Math.PI * 2, 48), closed: true },
  ...half(),
  ...half().map(mirror),
];

// A subset of the 33 court landmarks the keypoint model predicts.
const threeX = BASKET_X + Math.sqrt(THREE_R ** 2 - (MID_Y - THREE_SIDE) ** 2);
const leftLandmarks: Pt[] = [
  [0, 0],
  [0, THREE_SIDE],
  [0, MID_Y - KEY_HALF],
  [0, MID_Y + KEY_HALF],
  [0, COURT.width - THREE_SIDE],
  [0, COURT.width],
  [threeX, THREE_SIDE],
  [threeX, COURT.width - THREE_SIDE],
  [KEY_LEN, MID_Y - KEY_HALF],
  [KEY_LEN, MID_Y + KEY_HALF],
  [BASKET_X + THREE_R, MID_Y],
];
export const LANDMARKS: Pt[] = [
  ...leftLandmarks,
  [COURT.length / 2, 0],
  [COURT.length / 2, COURT.width],
  [COURT.length / 2, MID_Y - CIRCLE_R],
  [COURT.length / 2, MID_Y + CIRCLE_R],
  ...leftLandmarks.map(([x, y]) => [COURT.length - x, y] as Pt),
];

// Homography from the court rectangle onto any convex quad (corners in the
// order top-left, top-right, bottom-right, bottom-left), as a function.
// Optional xFrom/xTo pick the part of the court the quad shows.
export function rectToQuad(quad: [Pt, Pt, Pt, Pt], xFrom = 0, xTo: number = COURT.length): (p: Pt) => Pt {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quad;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / den;
  const h = (dx1 * dy3 - dx3 * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, c = x0;
  const d = y1 - y0 + g * y1, e = y3 - y0 + h * y3, f = y0;
  return ([px, py]) => {
    const u = (px - xFrom) / (xTo - xFrom), v = py / COURT.width;
    const w = g * u + h * v + 1;
    return [(a * u + b * v + c) / w, (d * u + e * v + f) / w];
  };
}
