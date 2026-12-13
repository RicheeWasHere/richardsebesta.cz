/**
 * Local sample renderer: npx tsx src/lib/bio-widget/cli.ts [outdir]
 */
import fs from 'node:fs';
import path from 'node:path';
import { encodeWidget } from './encode';
import { renderFrames, renderStillPng } from './render';
import { buildTimeline } from './timeline';

async function main() {
  const outDir = path.resolve(process.argv[2] || 'artifacts');
  fs.mkdirSync(outDir, { recursive: true });

  for (const name of ['a', 'b']) {
    const t0 = Date.now();
    const frames = buildTimeline();
    const rendered = renderFrames(frames);
    const encoded = await encodeWidget(rendered.frames, rendered.width, rendered.height);
    const webp = encoded.webp;
    const gif = encoded.gif;
    const still = renderStillPng(frames[frames.length - 1]);
    const ms = Date.now() - t0;

    fs.writeFileSync(path.join(outDir, `bio-widget-${name}.webp`), webp);
    fs.writeFileSync(path.join(outDir, `bio-widget-${name}.gif`), gif);
    fs.writeFileSync(path.join(outDir, `bio-widget-${name}-still.png`), still);

    console.log(
      `${name}: ${frames.length} frames, webp ${(webp.length / 1024).toFixed(1)}KB, gif ${(gif.length / 1024).toFixed(1)}KB, ${ms}ms`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
