/**
 * Draws the falling ribbon of oil on a 2D canvas.
 * from: bottle mouth, dir: unit vector the oil leaves in, to: her crown. All in wrapper pixels.
 */
const bez = (a, b, c, d, t) => { const m = 1 - t; return m * m * m * a + 3 * m * m * t * b + 3 * m * t * t * c + t * t * t * d; };

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c) => `rgb(${c.map(Math.round).join(" ")})`;

// Cross-section of the ribbon, rim to core. Oil is darkest where you look through its edge and glows in the middle.
const STOPS = [[0, [112, 54, 8]], [0.16, [158, 84, 12]], [0.38, [206, 128, 20]], [0.62, [235, 165, 38]], [0.82, [250, 193, 66]], [1, [255, 212, 98]]];
const colourAt = (t) => {
  const i = Math.max(1, STOPS.findIndex(([s]) => s >= t - 1e-9));
  const [s0, c0] = STOPS[i - 1];
  const [s1, c1] = STOPS[i];
  return mix(c0, c1, (t - s0) / (s1 - s0));
};
// [share of the width, sideways shift, colour]: many thin steps, so the shading reads as smooth
const LAYERS = Array.from({ length: 18 }, (_, i) => { const t = i / 17; return [1 - t * 0.86, 0.1 * t * t, rgb(colourAt(t))]; });

export function createStream(canvas) {
  const ctx = canvas.getContext("2d");
  let g = null;

  function layout({ from, dir, to, size }) {
    const pad = 46 * size;
    const reach = Math.max(Math.abs(to.x - from.x) * 0.85, 26 * size);
    const c1 = { x: from.x + dir.x * reach, y: from.y + dir.y * reach };
    const c2 = { x: to.x, y: from.y + (to.y - from.y) * 0.4 };
    const left = Math.min(from.x, to.x, c1.x) - pad;
    const top = from.y - pad;
    const w = Math.max(from.x, to.x) + pad - left;
    const h = to.y + 26 * size - top;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.ceil(w * dpr);
    canvas.height = Math.ceil(h * dpr);
    Object.assign(canvas.style, { left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${h}px` });
    ctx.setTransform(dpr, 0, 0, dpr, -left * dpr, -top * dpr);
    g = { from, c1, c2, to, size, left, top, w, h };
  }

  /** Fills a band that follows the ribbon. share and shift are parts of its half-width, fixed or per point. */
  function band(pts, share, shift, colour, alpha = 1) {
    const at = (v, i) => (typeof v === "function" ? v(i / (pts.length - 1), i) : v);
    ctx.beginPath();
    pts.forEach(([x, y, nx, ny, w], i) => { const k = w * (at(shift, i) + at(share, i)); ctx[i ? "lineTo" : "moveTo"](x + nx * k, y + ny * k); });
    for (let i = pts.length - 1; i >= 0; i--) { const [x, y, nx, ny, w] = pts[i]; const k = w * (at(shift, i) - at(share, i)); ctx.lineTo(x + nx * k, y + ny * k); }
    ctx.closePath();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  /** The last drops: a round belly with a short tail, stretching as they fall. */
  function drip(p, r) {
    if (p <= 0 || p >= 1) return;
    const { from, c1, c2, to } = g;
    const swell = Math.min(1, p / 0.35); // first gathers at the neck, then lets go
    const t = p < 0.35 ? 0 : ((p - 0.35) / 0.65) ** 1.8;
    const x = bez(from.x, c1.x, c2.x, to.x, t);
    const y = bez(from.y, c1.y, c2.y, to.y, t) + r * 0.6;
    const rr = r * (0.45 + 0.55 * swell);
    const long = rr * (1.5 + 2.4 * t);
    for (let i = 0; i < 9; i++) {
      const k = 1 - i * 0.1;
      const cx = x - rr * 0.028 * i;
      ctx.beginPath();
      ctx.moveTo(cx, y - long * k);
      ctx.bezierCurveTo(cx + rr * 0.3 * k, y - rr * k, cx + rr * k, y - rr * 0.5 * k, cx + rr * k, y);
      ctx.arc(cx, y, rr * k, 0, Math.PI);
      ctx.bezierCurveTo(cx - rr * k, y - rr * 0.5 * k, cx - rr * 0.3 * k, y - rr * k, cx, y - long * k);
      ctx.fillStyle = rgb(colourAt(i / 8));
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(x - rr * 0.38, y - rr * 0.15, rr * 0.14, rr * 0.34, 0.25, 0, Math.PI * 2);
    ctx.fillStyle = "rgb(255 249 226 / .85)";
    ctx.fill();
  }

  /** head / tail: 0..1 along the fall. thin: 1 = full flow, 0 = a thread. drips: 0..1 progress of each last drop. */
  function draw({ head, tail, thin, drips, clock }) {
    if (!g) return;
    ctx.clearRect(g.left, g.top, g.w, g.h);
    drips.forEach((p, i) => drip(p, (6.4 - i * 0.9) * g.size));
    if (head - tail < 0.004) return;
    const { from, c1, c2, to, size } = g;
    const n = 70;
    const landed = head > 0.995;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = tail + ((head - tail) * i) / n;
      const x = bez(from.x, c1.x, c2.x, to.x, t);
      const y = bez(from.y, c1.y, c2.y, to.y, t);
      const nx = bez(from.x, c1.x, c2.x, to.x, t + 0.004) - x;
      const ny = bez(from.y, c1.y, c2.y, to.y, t + 0.004) - y;
      const len = Math.hypot(nx, ny) || 1;
      // stretches thinner as it speeds up, with slow swells travelling down
      let w = (13.5 - 5.8 * t ** 0.7) * (0.5 + 0.5 * Math.min(1, t * 14)) * (1 + 0.075 * Math.sin(t * 15 - clock * 7) + 0.04 * Math.sin(t * 34 - clock * 11));
      w *= 0.24 + 0.76 * thin;
      const toTip = ((head - t) / Math.max(head, 0.001)) * 26;
      if (!landed && toTip < 2.4) w *= Math.sqrt(Math.max(0, 1 - (1 - toTip / 2.4) ** 2)) * (1 + 0.16 * Math.min(1, toTip)); // rounded falling drop
      if (tail > 0.004) w *= Math.min(1, (t - tail) * 9 + 0.04); // the end of the pour trails off to a point
      if (landed && t > 0.955) w *= 1 + ((t - 0.955) / 0.045) ** 2 * 1.15; // spreads where it meets the hair
      const sway = Math.sin(t * 6 - clock * 2.6) * 1.5 * t * (1 - t) * 4 * size;
      pts.push([x + (-ny / len) * sway, y + (nx / len) * sway, -ny / len, nx / len, w * size]);
    }
    for (const [share, shift, colour] of LAYERS) band(pts, share, shift, colour);
    // inside the oil: a darker fold on one side, a warm glow on the other, both drifting with the flow
    band(pts, (t) => 0.1 + 0.05 * Math.sin(t * 19 - clock * 5), (t) => -0.42 + 0.1 * Math.sin(t * 11 - clock * 4), "#8f4b0b", 0.32);
    band(pts, (t) => 0.13 + 0.05 * Math.sin(t * 13 - clock * 5.5), (t) => -0.7 + 0.05 * Math.sin(t * 9 - clock * 3), "#ffc35a", 0.4);
    // window-light reflection: a soft band with a crisp core that swells and thins out
    const core = (t) => 0.5 + 0.5 * Math.sin(t * 16 - clock * 6 + Math.sin(t * 7));
    band(pts, (t) => 0.1 + 0.1 * core(t), 0.42, "#ffe9a8", 0.35);
    band(pts, (t) => 0.05 + 0.075 * core(t), 0.44, "#fff3cf", 0.55);
    band(pts, (t) => 0.055 * core(t) ** 2, 0.45, "#fffdf3", 0.95);
    if (landed) { // melt the last few pixels into the hair
      const fade = ctx.createLinearGradient(0, to.y - 5 * size, 0, to.y + 3 * size);
      fade.addColorStop(0, "rgba(0,0,0,0)");
      fade.addColorStop(1, "rgba(0,0,0,1)");
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = fade;
      ctx.fillRect(g.left, to.y - 5 * size, g.w, 40 * size);
      ctx.globalCompositeOperation = "source-over";
    }
  }
  return { layout, draw };
}
