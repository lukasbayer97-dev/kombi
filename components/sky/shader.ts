export const MAX_SHEETS = 4;

export const VERTEX = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

/**
 * Paints up to four sheets. Colors blend in OKLab, so they stay clean halfway.
 * Grain moves each pixel a little up or down the sky before it picks a color,
 * which stipples the transitions the way pigment does on paper.
 */
export const FRAGMENT = `#version 300 es
precision highp float;
const int SHEETS = ${MAX_SHEETS};
uniform vec2 size;       // canvas, CSS pixels
uniform float density;   // device pixels per CSS pixel
uniform float time;
uniform vec4 rect[SHEETS];   // left, top, width, height
uniform vec4 look[SHEETS];   // strength, soft edge, hour, fold
uniform vec4 colors[SHEETS * 5]; // OKLab, height in the sky
uniform float wave;       // 0 below the window, 1 fills it
uniform vec3 waveColors[5]; // OKLab, from the crest down
out vec4 result;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec3 toRgb(vec3 lab) {
  vec3 lms = vec3(
    lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z,
    lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z,
    lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z);
  lms = lms * lms * lms;
  vec3 rgb = clamp(vec3(
    4.0767416621 * lms.x - 3.3077115913 * lms.y + 0.2309699292 * lms.z,
    -1.2684380046 * lms.x + 2.6097574011 * lms.y - 0.3413193965 * lms.z,
    -0.0041960863 * lms.x - 0.7034186147 * lms.y + 1.7076147010 * lms.z), 0.0, 1.0);
  return mix(12.92 * rgb, 1.055 * pow(rgb, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, rgb));
}

void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y * density - gl_FragCoord.y) / density;
  float speck = noise(at * 1.1) - 0.5;
  float fiber = noise(at * vec2(0.42, 0.55) + 40.0) - 0.5;
  float grain = speck * 0.65 + fiber * 0.55;
  vec4 painted = vec4(0);

  for (int s = 0; s < SHEETS; s++) {
    if (look[s].x < 0.002 || rect[s].z < 1.0 || rect[s].w < 1.0) continue;
    vec2 p = (at - rect[s].xy) / rect[s].zw;
    vec2 inside = min(at - rect[s].xy, rect[s].xy + rect[s].zw - at);
    float soft = look[s].y;
    vec2 edge = smoothstep(0.0, 1.0, inside / soft);
    float cover = edge.x * edge.y;
    if (cover <= 0.0) continue;
    // A soft edge breaks up into grain instead of fading evenly.
    cover = clamp(cover + grain * smoothstep(1.0, 40.0, soft) * 0.5 * (1.0 - cover) * smoothstep(0.0, 0.25, cover), 0.0, 1.0);

    // Slow, wide drifts of air.
    float seed = float(s) * 7.3;
    vec2 wide = at / vec2(420.0, 260.0);
    float air = noise(wide + vec2(time * 0.05, seed)) + 0.5 * noise(wide * 2.1 - vec2(time * 0.07, seed)) - 0.75;
    float height = clamp(p.y * 0.86 + 0.02 + look[s].z * 0.24 - 0.06 + air * 0.13 + grain * 0.15, 0.0, 1.0);

    vec3 lab = colors[s * 5].xyz;
    for (int c = 1; c < 5; c++) {
      float from = colors[s * 5 + c - 1].w, to = colors[s * 5 + c].w;
      lab = mix(lab, colors[s * 5 + c].xyz, smoothstep(from, to, height));
    }
    lab.x += grain * 0.05;
    float bend = p.x * 2.0 - 1.0;
    float shade = look[s].w * (0.05 * (1.0 - bend * bend) * (1.0 - p.x) - 0.13 * pow(abs(bend), 5.0) * (bend > 0.0 ? 1.0 : 0.55));
    lab.x += shade;
    // A shadow would turn pale colors gray, so they gain a little color there.
    lab.yz *= 1.0 - min(shade, 0.0) * 3.0 * (1.0 - smoothstep(0.05, 0.12, length(lab.yz)));

    float alpha = cover * look[s].x;
    painted = vec4(toRgb(lab) * alpha, alpha) + painted * (1.0 - alpha);
  }

  if (wave > 0.0) {
    const float MIST = 0.26, DEPTH = 0.8;
    vec2 p = at / size;
    // Wider and lower on a phone, where the same hill would be a spike.
    float wide = smoothstep(0.4, 1.4, size.x / size.y);
    float across = (p.x - 0.5) / mix(0.32, 0.23, wide);
    float hill = exp(-0.5 * across * across) * mix(1.1, 2.0, wide) * wave * (1.0 - wave);
    float below = p.y - (1.0 + MIST - wave * (1.0 + MIST + DEPTH) - hill);
    float deep = clamp(below / DEPTH, 0.0, 1.0);
    deep = clamp(deep + grain * 0.12 * smoothstep(0.0, 0.1, deep) * (1.0 - smoothstep(0.6, 1.0, deep)), 0.0, 1.0) * 4.0;
    vec3 lab = waveColors[0];
    for (int c = 1; c < 5; c++) lab = mix(lab, waveColors[c], smoothstep(float(c) - 1.0, float(c), deep));
    float cover = smoothstep(-MIST, 0.06, below);
    cover = clamp(cover + grain * 0.4 * cover * (1.0 - cover), 0.0, 1.0);
    painted = vec4(toRgb(lab) * cover, cover) + painted * (1.0 - cover);
  }
  result = painted;
}`;
