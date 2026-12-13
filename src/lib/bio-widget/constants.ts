export const N = 4;
export const MAX_STEPS = 10;
export const OFF_DIAG_EPS = 0.015;

export const WIDTH = 720;
export const HEIGHT = 240;

/** CSS-pixel layout matching public/bio-widget.html, then scaled to WIDTH×HEIGHT. */
export const FONT_SIZE = 14;
export const LABEL_SIZE = 14;
export const SUB_SIZE = 12;
export const FLOW_SIZE = 13;
export const CELL_W = 52;
export const CELL_H = 32;
export const CELL_GAP_X = 16;
export const ROW_GAP = 8;
export const MATRIX_PAD_X = 16;
export const MATRIX_PAD_Y = 8;
export const MATRIX_BORDER = 2;
export const BLOCK_GAP = 8;
export const STAGE_GAP = 28;
export const FLOW_MIN_WIDTH = 9.5 * 16; // 9.5rem at 16px root
export const FLOW_GAP = 8;
export const ARROW_PAD_LEFT = 2.1 * 16; // 2.1rem
export const ROLL_Y = 15;

export const ROLL_MS = 500;
export const COLOR_MS = 400;
export const INITIAL_HOLD_MS = 1400;
export const QR_HOLD_MS = 320;
export const RQ_HOLD_MS = 420;
export const FINAL_HOLD_MS = 3800;

/** ~20 fps during motion; GIF delay units are 10ms. */
export const FRAME_MS = 50;

export const COLORS = {
  white: { r: 244, g: 244, b: 245 }, // #f4f4f5
  dim: { r: 161, g: 161, b: 170 }, // #a1a1aa
  muted: { r: 82, g: 82, b: 91 }, // #52525b
  red: { r: 239, g: 68, b: 68 }, // #ef4444
  green: { r: 74, g: 222, b: 128 }, // #4ade80
  zinc: { r: 113, g: 113, b: 122 }, // #71717a
} as const;

export type Tone = keyof typeof COLORS;

export const FONT_FAMILY = 'WidgetMono';
export const FONT_FILE = 'LiberationMono-Regular.ttf';
