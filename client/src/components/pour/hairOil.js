/**
 * Paints oil running down the hair photo, in a small WebGL shader.
 * /images/oil-map.webp was traced along the hair in /images/hair.webp, so the two files belong together:
 *   red   = when the oil arrives at this pixel (0..1 of OIL_SECONDS)
 *   green = how much oil sits there (strand body)
 *   blue  = soft wet sheen around the strands
 */
export const OIL_SECONDS = 10;
export const PHOTO = { src: "/images/hair.webp", map: "/images/oil-map.webp", w: 1333, h: 876, crownX: 597 / 1333, crownY: 40 / 876 };

const VERT = "attribute vec2 p;varying vec2 uv;uniform vec4 crop;void main(){vec2 s=p*.5+.5;uv=crop.xy+vec2(s.x,1.-s.y)*crop.zw;gl_Position=vec4(p,0.,1.);}";
const FRAG = `
precision highp float;
varying vec2 uv;
uniform sampler2D photo, map;
uniform float oil, clock, soak;
uniform vec2 px;
float lum(vec3 c){ return dot(c, vec3(.3,.59,.11)); }
void main(){
  vec3 base = texture2D(photo, uv).rgb;
  vec3 m = texture2D(map, uv).rgb;
  float age = oil - m.r * ${OIL_SECONDS.toFixed(1)};
  float body = m.g * smoothstep(0., .1, age);

  // how bright this fibre is next to its neighbours: keeps single hairs readable through the oil
  float L = lum(base), mean = 0.;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * .7854;
    mean += lum(texture2D(photo, uv + vec2(cos(a), sin(a)) * px * (3. + 3. * mod(float(i), 2.))).rgb);
  }
  mean *= .125;
  float fibre = clamp(.5 + (L - mean) * 7., 0., 1.);
  float gloss = clamp(L * 2.6, 0., 1.);

  // the strand's thickness gives it a lit and a shaded side
  float gx = texture2D(map, uv + vec2(px.x, 0.)).g - texture2D(map, uv - vec2(px.x, 0.)).g;
  float light = clamp(.5 - gx * .9, 0., 1.);
  float flow = .5 + .5 * sin(m.r * 60. - clock * 2.6 + uv.x * 55.);

  float tone = clamp(.12 + fibre * .5 + gloss * .45 + (light - .5) * .35, 0., 1.);
  vec3 gold = mix(vec3(.20,.085,.015), vec3(.72,.38,.045), smoothstep(0., .5, tone));
  gold = mix(gold, vec3(1.,.74,.28), smoothstep(.5, .95, tone));
  float glint = smoothstep(.55, .95, fibre) * smoothstep(.35, .8, m.g) * smoothstep(.4, .7, light) * mix(flow, .4, soak);
  gold += vec3(1.,.86,.5) * glint * .55;
  float bead = m.g * smoothstep(.3, .0, abs(age - .13)) * (1. - soak);
  gold += vec3(.9,.55,.12) * bead * .45;

  // wet sheen: warmer, glossier hair around the strands, arriving a little later
  float wet = m.b * smoothstep(.1, 1.8, age);
  vec3 sheen = base * mix(vec3(1.), vec3(2.2,1.55,.85), wet) + vec3(.05,.024,.003) * wet;

  // thin places break up along the fibres instead of ending in a hard edge
  float cover = smoothstep(.12, .7, body + (fibre - .5) * .55 * step(.02, body)) * mix(.92, .74, soak);
  gl_FragColor = vec4(mix(sheen, gold, cover), 1.);
}`;

const load = (src) => new Promise((ok, no) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = no;
  i.src = src;
});

/** Cover-crop of the photo for a w×h box, keeping her crown on a sensible spot. Returns 0..1 photo coordinates. */
export function cropFor(w, h) {
  const scale = Math.max(w / PHOTO.w, h / PHOTO.h);
  const cw = w / scale / PHOTO.w;
  const ch = h / scale / PHOTO.h;
  const anchor = w < 760 ? 0.5 : PHOTO.crownX; // centred on phones, as shot on wide screens
  const x = Math.min(1 - cw, Math.max(0, PHOTO.crownX - cw * anchor));
  return { x, y: 0, w: cw, h: ch, crown: { x: ((PHOTO.crownX - x) / cw) * w, y: (PHOTO.crownY / ch) * h } };
}

/** Returns a painter, or null when WebGL isn't available (the plain photo underneath stays visible). */
export async function createHairOil(canvas, isGone) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const [photo, map] = await Promise.all([load(PHOTO.src), load(PHOTO.map)]);
  if (isGone()) return null; // unmounted while loading: leave the context to the next mount

  const prog = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);

  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  [photo, map].forEach((img, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  });
  const u = (n) => gl.getUniformLocation(prog, n);
  gl.uniform1i(u("photo"), 0);
  gl.uniform1i(u("map"), 1);
  gl.uniform2f(u("px"), 1.4 / PHOTO.w, 1.4 / PHOTO.h);
  const U = { crop: u("crop"), oil: u("oil"), clock: u("clock"), soak: u("soak") };

  let dead = false;
  canvas.addEventListener("webglcontextlost", () => { dead = true; canvas.style.visibility = "hidden"; }, { once: true });

  return {
    resize(w, h) {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5); // the photo has no more detail than this
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const c = cropFor(w, h);
      gl.uniform4f(U.crop, c.x, c.y, c.w, c.h);
    },
    draw(oil, soak, clock) {
      if (dead) return;
      gl.uniform1f(U.oil, oil);
      gl.uniform1f(U.soak, soak);
      gl.uniform1f(U.clock, clock);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    // StrictMode remounts onto the same canvas, so only let go of the context once the canvas has left the page
    destroy() { setTimeout(() => { if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext(); }); }
  };
}
