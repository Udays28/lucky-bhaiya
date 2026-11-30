/** Rounded trig, so the server and every browser print identical SVG coordinates. */
export const sin = (x: number) => Math.round(Math.sin(x) * 1e4) / 1e4;
export const cos = (x: number) => Math.round(Math.cos(x) * 1e4) / 1e4;
