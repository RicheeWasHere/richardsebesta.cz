/** CSS cubic-bezier(x1,y1,x2,y2) — x is time, y is progress (may overshoot). */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return sampleY(1);
    let t = x;
    for (let i = 0; i < 8; i++) {
      const current = sampleX(t) - x;
      const dx = sampleDX(t);
      if (Math.abs(dx) < 1e-6) break;
      t -= current / dx;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
      if (Math.abs(current) < 1e-6) break;
    }
    return sampleY(t);
  };

  function sampleX(t: number) {
    return ((1 - t) ** 3) * 0 + 3 * ((1 - t) ** 2) * t * x1 + 3 * (1 - t) * (t ** 2) * x2 + t ** 3;
  }
  function sampleY(t: number) {
    return ((1 - t) ** 3) * 0 + 3 * ((1 - t) ** 2) * t * y1 + 3 * (1 - t) * (t ** 2) * y2 + t ** 3;
  }
  function sampleDX(t: number) {
    const mt = 1 - t;
    return 3 * mt * mt * x1 + 6 * mt * t * (x2 - x1) + 3 * t * t * (1 - x2);
  }
}

/** Same curve as the HTML widget / framer-motion backOut. */
export const rollEase = cubicBezier(0.175, 0.885, 0.32, 1.275);

/** CSS `ease` for the 400ms colour transition on .num. */
export const colorEase = cubicBezier(0.25, 0.1, 0.25, 1);
