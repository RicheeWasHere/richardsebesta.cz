import { encodeWidget, type EncodedWidget } from './encode';
import { renderFrames } from './render';
import { buildTimeline } from './timeline';

const TARGET = 10;
const ROTATE_MS = 10 * 60 * 1000;

type Variant = EncodedWidget & { id: number };

let nextId = 1;
const set: Variant[] = [];
let filling = false;
let started = false;
let lastIndex = -1;
let rotateTimer: ReturnType<typeof setInterval> | undefined;

function isNextBuild(): boolean {
  const phase = process.env.NEXT_PHASE;
  return phase === 'phase-production-build' || phase === 'phase-development-build';
}

export function renderVariant(): Promise<Variant> {
  const frames = buildTimeline();
  const rendered = renderFrames(frames);
  return encodeWidget(rendered.frames, rendered.width, rendered.height).then((encoded) => ({
    ...encoded,
    id: nextId++,
  }));
}

function offer(variant: Variant): void {
  if (set.length < TARGET) set.push(variant);
}

async function fillToTarget(): Promise<void> {
  if (filling) return;
  filling = true;
  try {
    while (set.length < TARGET) {
      const variant = await renderVariant();
      offer(variant);
      if (set.length === TARGET) {
        console.log(`[bio-widget] cached ${TARGET} animations`);
      }
    }
  } catch (err) {
    console.error('[bio-widget] set fill failed', err);
  } finally {
    filling = false;
  }
}

async function rotateOne(): Promise<void> {
  if (filling || set.length === 0) return;
  filling = true;
  try {
    const variant = await renderVariant();
    const i = Math.floor(Math.random() * set.length);
    set[i] = variant;
    if (lastIndex === i) lastIndex = -1;
  } catch (err) {
    console.error('[bio-widget] set rotate failed', err);
  } finally {
    filling = false;
    if (set.length < TARGET) void fillToTarget();
  }
}

function scheduleRotate(): void {
  if (rotateTimer) return;
  rotateTimer = setInterval(() => {
    void rotateOne();
  }, ROTATE_MS);
  rotateTimer.unref?.();
}

/** Start filling the 10-variant set without blocking the caller. Safe during `next build`. */
export function kickoffSet(): void {
  if (isNextBuild() || started) return;
  started = true;
  void fillToTarget().then(() => {
    scheduleRotate();
  });
}

if (!isNextBuild()) {
  setTimeout(() => kickoffSet(), 50);
}

function pickIndex(n: number): number {
  if (n <= 1) return 0;
  if (lastIndex < 0 || lastIndex >= n) {
    return Math.floor(Math.random() * n);
  }
  // Uniform among the other n-1 slots so we never repeat the previous index.
  let idx = Math.floor(Math.random() * (n - 1));
  if (idx >= lastIndex) idx += 1;
  return idx;
}

export async function takeEncoded(format: 'webp' | 'gif'): Promise<Buffer> {
  kickoffSet();

  if (set.length === 0) {
    const fresh = await renderVariant();
    offer(fresh);
    lastIndex = 0;
    return fresh[format];
  }

  const idx = pickIndex(set.length);
  lastIndex = idx;
  return set[idx][format];
}

/** Test helper — number of variants currently held. */
export function setSize(): number {
  return set.length;
}
