/**
 * Draws the falling ribbon of oil on a 2D canvas.
 * from: bottle mouth, dir: unit vector the oil leaves in, to: her crown. All in wrapper pixels.
 */
const bez = (a, b, c, d, t) => { const m = 1 - t; return m * m * m * a + 3 * m * m * t * b + 3 * m * t * t * c + t * t * t * d; };

// from the dark rim to the bright core: [share of the width, sideways shift, colour]
const LAYERS = [
  [1, 0, "#8a4a0a"], [0.88, 0, "#b8690f"], [0.76, 0.01, "#d98a14"], [0.62, 0.03, "#eda521"],
  [0.44, 0.06, "#f8b92f"], [0.26, 0.1, "#ffcb48"]
];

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

  /** head / tail: 0..1 along the fall. thin: 1 = full flow, 0 = a thread. */
  function draw(head, tail, thin, clock) {
    if (!g) return;
    ctx.clearRect(g.left, g.top, g.w, g.h);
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
    for (const [share, shift, colour] of LAYERS) {
      ctx.beginPath();
      pts.forEach(([x, y, nx, ny, w], i) => { const k = w * (shift + share); ctx[i ? "lineTo" : "moveTo"](x + nx * k, y + ny * k); });
      for (let i = pts.length - 1; i >= 0; i--) { const [x, y, nx, ny, w] = pts[i]; const k = w * (shift - share); ctx.lineTo(x + nx * k, y + ny * k); }
      ctx.closePath();
      ctx.fillStyle = colour;
      ctx.fill();
    }
    // specular line, broken up by the swells
    ctx.lineCap = "round";
    ctx.strokeStyle = "#fff3bd";
    for (let i = 2; i < pts.length - 3; i++) {
      const [x, y, nx, ny, w] = pts[i];
      const [x2, y2, nx2, ny2, w2] = pts[i + 1];
      const a = 0.45 + 0.45 * Math.sin(i * 0.33 - clock * 6);
      ctx.globalAlpha = Math.max(0.12, a);
      ctx.lineWidth = Math.max(0.6, w * 0.17);
      ctx.beginPath();
      ctx.moveTo(x + nx * w * 0.42, y + ny * w * 0.42);
      ctx.lineTo(x2 + nx2 * w2 * 0.42, y2 + ny2 * w2 * 0.42);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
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
