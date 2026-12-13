import { createCanvas, GlobalFonts, setTextRenderer, type SKRSContext2D } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
import {
  ARROW_PAD_LEFT,
  BLOCK_GAP,
  CELL_GAP_X,
  CELL_H,
  CELL_W,
  COLORS,
  FLOW_GAP,
  FLOW_MIN_WIDTH,
  FLOW_SIZE,
  FONT_FAMILY,
  FONT_FILE,
  FONT_SIZE,
  HEIGHT,
  LABEL_SIZE,
  MATRIX_BORDER,
  MATRIX_PAD_X,
  MATRIX_PAD_Y,
  N,
  ROW_GAP,
  STAGE_GAP,
  SUB_SIZE,
  WIDTH,
} from './constants';
import type { Flow, Frame } from './timeline';

let fontReady = false;

function fontCandidates(): string[] {
  return [
    path.join(process.cwd(), 'public', 'fonts', FONT_FILE),
    path.join(process.cwd(), 'fonts', FONT_FILE),
  ];
}

export function ensureFont(): string {
  if (fontReady && GlobalFonts.has(FONT_FAMILY)) {
    const found = fontCandidates().find((p) => fs.existsSync(p));
    return found ?? fontCandidates()[0];
  }
  setTextRenderer('portable');
  const fontPath = fontCandidates().find((p) => fs.existsSync(p));
  if (!fontPath) {
    throw new Error(
      `Bundled widget font missing. Expected ${FONT_FILE} in public/fonts (cwd=${process.cwd()})`,
    );
  }
  const key = GlobalFonts.registerFromPath(fontPath, FONT_FAMILY);
  if (!key) {
    throw new Error(`Failed to register font at ${fontPath}`);
  }
  fontReady = true;
  return fontPath;
}

type Run = { text: string; sub?: boolean };

function subSizeFor(size: number): number {
  return Math.max(SUB_SIZE, Math.round(size * 0.85));
}

function measureRich(ctx: SKRSContext2D, runs: Run[], size: number): number {
  let w = 0;
  for (const run of runs) {
    ctx.font = `${run.sub ? subSizeFor(size) : size}px ${FONT_FAMILY}`;
    w += ctx.measureText(run.text).width;
  }
  return w;
}

function drawRich(
  ctx: SKRSContext2D,
  runs: Run[],
  x: number,
  baseline: number,
  size: number,
  color: string,
) {
  ctx.fillStyle = color;
  let cx = x;
  for (const run of runs) {
    if (run.sub) {
      const sub = subSizeFor(size);
      ctx.font = `${sub}px ${FONT_FAMILY}`;
      ctx.fillText(run.text, cx, baseline + size * 0.22);
      cx += ctx.measureText(run.text).width;
    } else {
      ctx.font = `${size}px ${FONT_FAMILY}`;
      ctx.fillText(run.text, cx, baseline);
      cx += ctx.measureText(run.text).width;
    }
  }
}

function rgbCss(c: { r: number; g: number; b: number }, a = 1): string {
  if (a >= 0.999) return `rgb(${c.r | 0}, ${c.g | 0}, ${c.b | 0})`;
  return `rgba(${c.r | 0}, ${c.g | 0}, ${c.b | 0}, ${a})`;
}

function flowRuns(kind: 'qr' | 'rq'): Run[] {
  if (kind === 'qr') {
    return [
      { text: 'A' },
      { text: 'k', sub: true },
      { text: ' = Q' },
      { text: 'k', sub: true },
      { text: ' R' },
      { text: 'k', sub: true },
    ];
  }
  return [
    { text: 'A' },
    { text: 'k+1', sub: true },
    { text: ' = R' },
    { text: 'k', sub: true },
    { text: ' Q' },
    { text: 'k', sub: true },
  ];
}

function layout(ctx: SKRSContext2D) {
  ctx.font = `${FONT_SIZE}px ${FONT_FAMILY}`;
  const matrixInnerW = N * CELL_W + (N - 1) * CELL_GAP_X;
  const matrixW = matrixInnerW + MATRIX_PAD_X * 2 + MATRIX_BORDER * 2;
  const matrixH = N * CELL_H + (N - 1) * ROW_GAP + MATRIX_PAD_Y * 2;

  ctx.font = `${LABEL_SIZE}px ${FONT_FAMILY}`;
  const labelH = LABEL_SIZE * 1.2;
  const blockH = labelH + BLOCK_GAP + matrixH;

  const qrW = measureRich(ctx, flowRuns('qr'), FLOW_SIZE);
  const rqW = measureRich(ctx, flowRuns('rq'), FLOW_SIZE);
  const flowW = Math.max(FLOW_MIN_WIDTH, qrW, rqW);
  const flowLineH = FLOW_SIZE * 1.2;
  const flowH = flowLineH * 3 + FLOW_GAP * 2;

  const stageW = matrixW + STAGE_GAP + flowW;
  const stageH = Math.max(blockH, flowH);
  const scale = Math.min(WIDTH / stageW, HEIGHT / stageH);
  const ox = (WIDTH - stageW * scale) / 2;
  const oy = (HEIGHT - stageH * scale) / 2;

  return {
    scale,
    ox,
    oy,
    matrixW,
    matrixH,
    matrixInnerW,
    labelH,
    blockH,
    flowW,
    flowLineH,
    flowH,
    stageW,
    stageH,
  };
}

function drawFrame(ctx: SKRSContext2D, frame: Frame) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.lang = 'en';
  ctx.textRendering = 'geometricPrecision';
  ctx.imageSmoothingEnabled = true;

  const L = layout(ctx);
  ctx.save();
  ctx.translate(L.ox, L.oy);
  ctx.scale(L.scale, L.scale);

  const blockX = 0;
  const blockY = (L.stageH - L.blockH) / 2;
  const matrixX = blockX;
  const matrixY = blockY + L.labelH + BLOCK_GAP;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const labelBaseline = blockY + LABEL_SIZE;
  const labelRuns: Run[] = [{ text: 'A' }, { text: String(frame.k), sub: true }];
  const labelW = measureRich(ctx, labelRuns, LABEL_SIZE);
  drawRich(
    ctx,
    labelRuns,
    matrixX + (L.matrixW - labelW) / 2,
    labelBaseline,
    LABEL_SIZE,
    rgbCss(COLORS.zinc),
  );

  const barX0 = matrixX + MATRIX_BORDER / 2;
  const barX1 = matrixX + L.matrixW - MATRIX_BORDER / 2;
  ctx.strokeStyle = rgbCss(COLORS.zinc);
  ctx.lineWidth = MATRIX_BORDER;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(barX0, matrixY);
  ctx.lineTo(barX0, matrixY + L.matrixH);
  ctx.moveTo(barX1, matrixY);
  ctx.lineTo(barX1, matrixY + L.matrixH);
  ctx.stroke();

  const innerX = matrixX + MATRIX_BORDER + MATRIX_PAD_X;
  const innerY = matrixY + MATRIX_PAD_Y;

  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = `${FONT_SIZE}px ${FONT_FAMILY}`;

  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const x = innerX + j * (CELL_W + CELL_GAP_X);
      const y = innerY + i * (CELL_H + ROW_GAP);
      const cell = frame.cells[i][j];

      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, CELL_W, CELL_H);
      ctx.clip();

      const drawNum = (num: { text: string; color: { r: number; g: number; b: number }; y: number; opacity: number }) => {
        if (!num.text || num.opacity <= 0.01) return;
        ctx.globalAlpha = num.opacity;
        ctx.fillStyle = rgbCss(num.color);
        ctx.fillText(num.text, x + CELL_W, y + CELL_H / 2 + num.y);
      };

      if (cell.outgoing) drawNum(cell.outgoing);
      drawNum(cell.incoming);
      ctx.restore();
    }
  }

  const flowX = matrixX + L.matrixW + STAGE_GAP;
  const flowY = (L.stageH - L.flowH) / 2;
  const zinc = rgbCss(COLORS.zinc);
  const white = rgbCss(COLORS.white);
  const muted = rgbCss(COLORS.muted);

  const lineColor = (active: Flow, self: Flow) =>
    active === self ? white : zinc;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  drawRich(
    ctx,
    flowRuns('qr'),
    flowX,
    flowY + FLOW_SIZE,
    FLOW_SIZE,
    lineColor(frame.flow, 'qr'),
  );

  ctx.font = `${FLOW_SIZE}px ${FONT_FAMILY}`;
  ctx.fillStyle = muted;
  ctx.fillText('↓', flowX + ARROW_PAD_LEFT, flowY + L.flowLineH + FLOW_GAP + FLOW_SIZE);

  drawRich(
    ctx,
    flowRuns('rq'),
    flowX,
    flowY + L.flowH - L.flowLineH + FLOW_SIZE,
    FLOW_SIZE,
    lineColor(frame.flow, 'rq'),
  );

  ctx.restore();
}

export type RenderedFrame = {
  data: Buffer;
  delayMs: number;
};

export function renderFrames(frames: Frame[]): {
  frames: RenderedFrame[];
  width: number;
  height: number;
} {
  ensureFont();
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');
  const out: RenderedFrame[] = [];

  for (const frame of frames) {
    drawFrame(ctx, frame);
    const img = ctx.getImageData(0, 0, WIDTH, HEIGHT);
    out.push({
      data: Buffer.from(img.data),
      delayMs: Math.max(20, Math.round(frame.delayMs)),
    });
  }

  return { frames: out, width: WIDTH, height: HEIGHT };
}

export function renderStillPng(frame: Frame): Buffer {
  ensureFont();
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');
  drawFrame(ctx, frame);
  return Buffer.from(canvas.toBuffer('image/png'));
}
