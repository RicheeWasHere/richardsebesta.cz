import {
  COLOR_MS,
  COLORS,
  FINAL_HOLD_MS,
  FRAME_MS,
  INITIAL_HOLD_MS,
  MAX_STEPS,
  N,
  OFF_DIAG_EPS,
  QR_HOLD_MS,
  ROLL_MS,
  ROLL_Y,
  RQ_HOLD_MS,
  type Tone,
} from './constants';
import { colorEase, rollEase } from './easing';
import {
  cloneMatrix,
  generateFastConvergingMatrix,
  matMul,
  offDiagonalNorm,
  qrDecompose,
  type Matrix,
} from './qr';

export type Flow = 'qr' | 'rq' | null;

export type Rgb = { r: number; g: number; b: number };

export type CellDraw = {
  text: string;
  color: Rgb;
  y: number;
  opacity: number;
};

export type Frame = {
  k: number;
  flow: Flow;
  cells: { incoming: CellDraw; outgoing: CellDraw | null }[][];
  delayMs: number;
};

type Snapshot = {
  k: number;
  flow: Flow;
  values: Matrix;
  done: boolean;
};

function formatVal(x: number): string {
  const v = Math.abs(x) < 0.005 ? 0 : x;
  return v.toFixed(2);
}

function toneFor(i: number, j: number, val: number, isDone: boolean): Tone {
  const zero = Math.abs(val) < 0.005;
  if (i === j) return isDone ? 'green' : 'white';
  if (zero) return 'muted';
  if (i > j) return 'red';
  return isDone ? 'muted' : 'dim';
}

function mixRgb(a: Tone | Rgb, b: Tone | Rgb, t: number): Rgb {
  const A = typeof a === 'string' ? toneRgb(a) : a;
  const B = typeof b === 'string' ? toneRgb(b) : b;
  const u = Math.min(1, Math.max(0, t));
  return {
    r: A.r + (B.r - A.r) * u,
    g: A.g + (B.g - A.g) * u,
    b: A.b + (B.b - A.b) * u,
  };
}

function toneRgb(tone: Tone): Rgb {
  return COLORS[tone];
}

type CellSnap = { text: string; tone: Tone; value: number };

function cellsOf(snap: Snapshot): CellSnap[][] {
  return Array.from({ length: N }, (_, i) =>
    Array.from({ length: N }, (_, j) => {
      const value = snap.values[i][j];
      return { text: formatVal(value), tone: toneFor(i, j, value, snap.done), value };
    }),
  );
}

function emptyCells(): CellSnap[][] {
  return Array.from({ length: N }, () =>
    Array.from({ length: N }, () => ({ text: '', tone: 'white' as Tone, value: NaN })),
  );
}

function staticFrame(snap: Snapshot, delayMs: number): Frame {
  const cells = cellsOf(snap);
  return {
    k: snap.k,
    flow: snap.flow,
    delayMs,
    cells: cells.map((row) =>
      row.map((c) => ({
        incoming: { text: c.text, color: toneRgb(c.tone), y: 0, opacity: 1 },
        outgoing: null,
      })),
    ),
  };
}

function motionFrames(
  from: CellSnap[][],
  toSnap: Snapshot,
  motionMs: number,
  holdMs: number,
  colorMs: number,
): Frame[] {
  const to = cellsOf(toSnap);
  const count = Math.max(1, Math.round(motionMs / FRAME_MS));
  const frames: Frame[] = [];

  for (let s = 1; s <= count; s++) {
    const t = s / count;
    const eRoll = rollEase(Math.min(1, t / (ROLL_MS / motionMs || 1)));
    const eColor = colorEase(colorMs <= 0 ? 1 : Math.min(1, (t * motionMs) / colorMs));
    const isLast = s === count;
    frames.push({
      k: toSnap.k,
      flow: toSnap.flow,
      delayMs: isLast ? Math.max(FRAME_MS, holdMs) : FRAME_MS,
      cells: to.map((row, i) =>
        row.map((next, j) => {
          const prev = from[i][j];
          const textChanged = prev.text !== next.text;
          if (!textChanged) {
            return {
              incoming: {
                text: next.text,
                color: mixRgb(prev.tone, next.tone, eColor),
                y: 0,
                opacity: 1,
              },
              outgoing: null,
            };
          }
          const fromBelow = !Number.isFinite(prev.value) || next.value >= prev.value;
          const y = fromBelow ? ROLL_Y : -ROLL_Y;
          const opIn = Math.min(1, Math.max(0, eRoll));
          const opOut = Math.min(1, Math.max(0, 1 - eRoll));
          return {
            incoming: {
              text: next.text,
              color: mixRgb(prev.tone, next.tone, 1),
              y: y * (1 - eRoll),
              opacity: opIn,
            },
            outgoing: prev.text
              ? {
                  text: prev.text,
                  color: toneRgb(prev.tone),
                  y: -y * eRoll,
                  opacity: opOut,
                }
              : null,
          };
        }),
      ),
    });
  }
  return frames;
}

function runSnapshots(): Snapshot[] {
  const snaps: Snapshot[] = [];
  let A = generateFastConvergingMatrix();
  let k = 0;
  snaps.push({ k, flow: null, values: cloneMatrix(A), done: false });

  while (k < MAX_STEPS && offDiagonalNorm(A) > OFF_DIAG_EPS) {
    snaps.push({ k, flow: 'qr', values: cloneMatrix(A), done: false });
    const { Q, R } = qrDecompose(A);
    A = matMul(R, Q);
    k += 1;
    snaps.push({ k, flow: 'rq', values: cloneMatrix(A), done: false });
  }

  snaps.push({ k, flow: null, values: cloneMatrix(A), done: true });
  return snaps;
}

/**
 * One QR run: digits roll in, iterate to convergence, tint the diagonal green, then hold.
 * The encoded image loops this sequence. A fixed in-memory set of random
 * matrices is served (see pool.ts); each HTTP request picks one of those.
 */
export function buildTimeline(): Frame[] {
  const snaps = runSnapshots();
  const frames: Frame[] = [];

  const initialHold = INITIAL_HOLD_MS - ROLL_MS;
  frames.push(
    ...motionFrames(emptyCells(), snaps[0], ROLL_MS, initialHold, 0),
  );

  for (let i = 1; i < snaps.length; i++) {
    const prev = snaps[i - 1];
    const snap = snaps[i];
    const prevCells = cellsOf(prev);
    const sameNumbers = prevCells.every((row, r) =>
      row.every((c, cidx) => c.text === formatVal(snap.values[r][cidx])),
    );

    if (snap.flow === 'qr' && sameNumbers) {
      frames.push(staticFrame(snap, QR_HOLD_MS));
      continue;
    }

    if (snap.done) {
      const colorHold = Math.max(FRAME_MS, FINAL_HOLD_MS - COLOR_MS);
      frames.push(...motionFrames(prevCells, snap, COLOR_MS, colorHold, COLOR_MS));
      continue;
    }

    // RQ step: HTML waits 420ms while the 500ms roll is in flight; keep the roll
    // visible for ROLL_MS so the backOut overshoot actually lands.
    const hold = Math.max(FRAME_MS, RQ_HOLD_MS - ROLL_MS);
    frames.push(...motionFrames(prevCells, snap, ROLL_MS, hold, COLOR_MS));
  }

  return frames;
}
