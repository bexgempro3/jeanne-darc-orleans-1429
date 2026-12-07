/**
 * Shared color tokens, time-of-day atmospheric lighting presets,
 * deterministic PRNG (mulberry32), and easing helpers.
 */

export const PALETTE = {
  ink: 0x14161d,
  inkHex: "#14161D",
  limestone: 0x8f8573,
  limestoneDark: 0x675f52,
  slateRoof: 0x2e3545,
  oak: 0x59402c,
  oakLight: 0x7c5b3e,
  oakCharred: 0x261d17,
  steel: 0xcfd6df,
  steelDark: 0x5d6776,
  brass: 0x8c7343,
  gold: 0xe4b23c,
  frenchBlue: 0x1e4b8f,
  bannerWhite: 0xf4efe4,
  englishRed: 0x9e2a2b,
  fireCore: 0xffd166,
  fireFlame: 0xff8c24,
  waterDeep: 0x223b4f,
  waterHighlight: 0x6c8ca3,
  earth: 0x5d503d,
  grass: 0x4c5838,
  skin: 0xd9b396,
  hairDark: 0x291e19,
  captionText: "#F7F1E3",
  captionBg: "rgba(18, 20, 26, 0.90)",
  captionBorder: "#D4A84B",
};

export const SKY_PHASES = [
  { t: 0, zenith: 0x2a364b, horizon: 0x97a8bc, fog: 0x7f8fa3, sunColor: 0xffe4bc, sunIntensity: 2.1, hemiSky: 0x9eb8d6, hemiGround: 0x3b352d, fogDensity: 0.0085 },
  { t: 28, zenith: 0x384b66, horizon: 0xaab4bf, fog: 0x959ea8, sunColor: 0xfff0d4, sunIntensity: 2.4, hemiSky: 0xb7cadc, hemiGround: 0x463d33, fogDensity: 0.0068 },
  { t: 48, zenith: 0x4b5362, horizon: 0xb49577, fog: 0x9a826b, sunColor: 0xffd49e, sunIntensity: 2.3, hemiSky: 0xb5a694, hemiGround: 0x3e3329, fogDensity: 0.0076 },
  { t: 65, zenith: 0x2d3246, horizon: 0xb86d42, fog: 0x855540, sunColor: 0xff9b54, sunIntensity: 1.85, hemiSky: 0x9b6d5c, hemiGround: 0x2b221e, fogDensity: 0.0092 },
  { t: 88, zenith: 0x20273f, horizon: 0xd97938, fog: 0x8e5234, sunColor: 0xff8f3d, sunIntensity: 2.35, hemiSky: 0x9a654a, hemiGround: 0x241c18, fogDensity: 0.0082 },
  { t: 103, zenith: 0x162038, horizon: 0x465a80, fog: 0x2b3954, sunColor: 0x9ebcff, sunIntensity: 1.45, hemiSky: 0x5c75a6, hemiGround: 0x181c26, fogDensity: 0.0072 },
  { t: 111, zenith: 0x284370, horizon: 0xe8bc7a, fog: 0xb39a78, sunColor: 0xffe2a8, sunIntensity: 2.45, hemiSky: 0xbcd0e8, hemiGround: 0x473d31, fogDensity: 0.0058 },
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / Math.max(1e-6, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
export const easeInOut = (t) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeIn = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * x;
};

export function sampleSkyPhase(t, out) {
  let i = 0;
  while (i < SKY_PHASES.length - 2 && t > SKY_PHASES[i + 1].t) i++;
  const a = SKY_PHASES[i];
  const b = SKY_PHASES[Math.min(SKY_PHASES.length - 1, i + 1)];
  const u = a === b ? 0 : smoothstep(a.t, b.t, t);
  out.zenith.setHex(a.zenith).lerp(out._tmp.setHex(b.zenith), u);
  out.horizon.setHex(a.horizon).lerp(out._tmp.setHex(b.horizon), u);
  out.fog.setHex(a.fog).lerp(out._tmp.setHex(b.fog), u);
  out.sunColor.setHex(a.sunColor).lerp(out._tmp.setHex(b.sunColor), u);
  out.hemiSky.setHex(a.hemiSky).lerp(out._tmp.setHex(b.hemiSky), u);
  out.hemiGround.setHex(a.hemiGround).lerp(out._tmp.setHex(b.hemiGround), u);
  out.sunIntensity = lerp(a.sunIntensity, b.sunIntensity, u);
  out.fogDensity = lerp(a.fogDensity, b.fogDensity, u);
  return out;
}
