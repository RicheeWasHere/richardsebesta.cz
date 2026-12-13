import { GIFEncoder } from 'gifenc';
import sharp from 'sharp';
import type { RenderedFrame } from './render';

/** Brand colours plus a few greys so GIF 1-bit-alpha text edges don't halo as badly. */
const GIF_PALETTE: number[][] = [
  [0, 0, 0], // transparent index
  [244, 244, 245],
  [220, 220, 222],
  [190, 190, 196],
  [161, 161, 170],
  [130, 130, 138],
  [113, 113, 122],
  [82, 82, 91],
  [50, 50, 55],
  [239, 68, 68],
  [200, 80, 80],
  [74, 222, 128],
  [60, 170, 100],
];

function indexFrame(rgba: Buffer, width: number, height: number, threshold = 128): Uint8Array {
  const n = width * height;
  const index = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    const a = rgba[o + 3];
    if (a < threshold) {
      index[i] = 0;
      continue;
    }
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    let best = 1;
    let bestD = Infinity;
    for (let p = 1; p < GIF_PALETTE.length; p++) {
      const dr = r - GIF_PALETTE[p][0];
      const dg = g - GIF_PALETTE[p][1];
      const db = b - GIF_PALETTE[p][2];
      const d = dr * dr + dg * dg + db * db;
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    index[i] = best;
  }
  return index;
}

export async function encodeAnimatedWebp(
  frames: RenderedFrame[],
  width: number,
  height: number,
): Promise<Buffer> {
  const strip = Buffer.concat(frames.map((f) => f.data));
  return sharp(strip, {
    raw: {
      width,
      height: height * frames.length,
      channels: 4,
      pageHeight: height,
    },
  })
    .webp({
      // Lossless is faster than lossy here and keeps text/alpha crisp on any page background.
      lossless: true,
      effort: 0,
      loop: 0,
      delay: frames.map((f) => f.delayMs),
    })
    .toBuffer();
}

export function encodeAnimatedGif(
  frames: RenderedFrame[],
  width: number,
  height: number,
): Buffer {
  const gif = GIFEncoder();
  for (let i = 0; i < frames.length; i++) {
    const index = indexFrame(frames[i].data, width, height);
    gif.writeFrame(index, width, height, {
      palette: i === 0 ? GIF_PALETTE : undefined,
      delay: frames[i].delayMs,
      repeat: 0,
      transparent: true,
      transparentIndex: 0,
      dispose: 2,
    });
  }
  gif.finish();
  return Buffer.from(gif.bytes());
}

export type EncodedWidget = {
  webp: Buffer;
  gif: Buffer;
  frameCount: number;
};

export async function encodeWidget(
  frames: RenderedFrame[],
  width: number,
  height: number,
): Promise<EncodedWidget> {
  const [webp, gif] = await Promise.all([
    encodeAnimatedWebp(frames, width, height),
    Promise.resolve(encodeAnimatedGif(frames, width, height)),
  ]);
  return { webp, gif, frameCount: frames.length };
}
