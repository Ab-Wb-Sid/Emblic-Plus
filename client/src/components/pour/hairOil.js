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
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
float thick(vec2 p){ return texture2D(map, p).g; }
void main(){
  vec3 base = texture2D(photo, uv).rgb;
  vec3 m = texture2D(map, uv).rgb;
  float age = oil - m.r * ${OIL_SECONDS.toFixed(1)};
  float here = smoothstep(0., .12, age);

  // soaking in: thin oil goes first and thick strands last, a little unevenly from hair to hair
  float turn = clamp(m.g * .5 + (noise(vec2(uv.y * 9., uv.x * 150.)) - .2) * .7 + m.r * .1, 0., 1.);
  float gone = smoothstep(turn * .42, turn * .42 + .58, soak);
  here *= 1. - gone;

  // slow swells of thicker oil sliding down each strand
  float swell = noise(vec2(uv.y * 15. - clock * .5, uv.x * 34.));
  float depth = m.g * here * (.72 + .5 * swell);

  // surface slope, from the strand's thickness at two widths: rounder than a single difference
  vec2 e = px * 1.3, w = px * 2.6;
  vec2 n = vec2(thick(uv + vec2(e.x, 0.)) - thick(uv - vec2(e.x, 0.)), thick(uv + vec2(0., e.y)) - thick(uv - vec2(0., e.y))) * .5
         + vec2(thick(uv + vec2(w.x, 0.)) - thick(uv - vec2(w.x, 0.)), thick(uv + vec2(0., w.y)) - thick(uv - vec2(0., w.y))) * .4;

  // hair seen through the oil is bent a little by that slope
  vec2 through = uv - n * px * 4. * here;
  vec3 hair = texture2D(photo, through).rgb;
  float L = lum(hair), mean = 0.;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * .7854;
    mean += lum(texture2D(photo, through + vec2(cos(a), sin(a)) * px * (3. + 3. * mod(float(i), 2.))).rgb);
  }
  mean *= .125;
  float fibre = clamp(.5 + (L - mean) * 6.5, 0., 1.); // this hair against its neighbours
  float gloss = smoothstep(.05, .34, min(mean, .34));           // where the photo's own light falls

  // light going through oil loses blue first, then green: thin is pale honey, thick is deep amber
  vec3 pass = exp(-vec3(.10, .46, 1.75) * depth * 1.1);
  float lit = .10 + .38 * fibre + .50 * gloss - n.x * .22;
  vec3 body = vec3(.96, .73, .38) * pass * clamp(lit, .04, 1.1) + hair * pass * .8;

  // highlights: a thin bright line on the side facing the light, and a broad soft one from the hair's own shine
  float edge = smoothstep(.10, .34, -n.x) * smoothstep(.78, .42, -n.x);
  float broken = smoothstep(.34, .72, noise(vec2(uv.y * 24. - clock * .8, uv.x * 110.)));
  float shine = edge * smoothstep(.18, .6, m.g) * (.25 + .75 * broken) * (.35 + .65 * gloss);
  body += vec3(1., .95, .80) * shine * .55;
  body += vec3(1., .88, .60) * gloss * fibre * fibre * m.g * .28;
  float rim = smoothstep(.12, .5, n.x);
  body *= 1. - rim * .38;

  // the leading drop is fuller and catches more light
  body += vec3(.95, .62, .2) * m.g * smoothstep(.34, 0., abs(age - .16)) * .34 * (1. - gone);

  // wet hair around the strands: darker between hairs, glossier on them, arriving a little later
  float wet = m.b * smoothstep(.1, 2.2, age);
  float shineBase = clamp(lum(base) * 2.1, 0., 1.);
  // the hair looks wettest as the oil sinks in, then keeps only a light shine
  wet *= mix(1. + .25 * sin(min(soak * 2., 1.) * 3.1416), .22, smoothstep(.35, 1., soak));
  vec3 sheen = mix(base, base * vec3(1.05, .88, .62) + vec3(.74, .55, .27) * shineBase * sqrt(shineBase), wet * .9);

  float film = m.g * here;
  float cover = smoothstep(.06, .78, film + (fibre - .5) * .4 * smoothstep(.02, .2, film)) * .9;
  cover *= 1. - smoothstep(.34, .5, mean); // not on the wall showing between the hairs
  gl_FragColor = vec4(mix(sheen, body, cover), 1.);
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
    /** oil: seconds of flow, clock: drives the ripples, soak: 0..1 absorbed. */
    draw(oil, clock, soak) {
      if (dead) return;
      gl.uniform1f(U.oil, oil);
      gl.uniform1f(U.clock, clock);
      gl.uniform1f(U.soak, soak);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    // StrictMode remounts onto the same canvas, so only let go of the context once the canvas has left the page
    destroy() { setTimeout(() => { if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext(); }); }
  };
}
