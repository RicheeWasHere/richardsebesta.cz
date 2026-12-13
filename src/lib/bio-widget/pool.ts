import { encodeWidget, type EncodedWidget } from './encode';
import { renderFrames } from './render';
import { buildTimeline } from './timeline';

const TARGET = 3;

type Variant = EncodedWidget & { id: number };

let nextId = 1;
const pool: Variant[] = [];
let filling = false;

export function renderVariant(): Promise<Variant> {
  const frames = buildTimeline();
  const rendered = renderFrames(frames);
  return encodeWidget(rendered.frames, rendered.width, rendered.height).then((encoded) => ({
    ...encoded,
    id: nextId++,
  }));
}

async function refill(): Promise<void> {
  if (filling) return;
  filling = true;
  try {
    while (pool.length < TARGET) {
      const variant = await renderVariant();
      pool.push(variant);
    }
  } catch (err) {
    console.error('[bio-widget] pool refill failed', err);
  } finally {
    filling = false;
  }
}

export function warmPool(): void {
  void refill();
}

export async function takeEncoded(format: 'webp' | 'gif'): Promise<Buffer> {
  const hit = pool.shift();
  void refill();
  if (hit) return hit[format];
  const fresh = await renderVariant();
  return fresh[format];
}
