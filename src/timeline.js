import * as THREE from "three";
import { clamp, easeInOut, easeOut, lerp, smoothstep } from "./palette.js";
import { groundY } from "./env/loire.js";

export const DUR = 120.0;

/**
 * Sound & action event markers aligned to subtitles.vtt timestamps.
 * Every type here is matched by audio/mix.py.
 */
export const EV = [
  { t: 0.0, type: "cut_s1", v: 0.5 },
  { t: 1.2, type: "banner_snap", v: 0.7, pan: -0.25 },
  { t: 13.45, type: "cut_s2", v: 0.5 },
  { t: 17.9, type: "bow_twang", v: 0.85, pan: -0.15 },
  { t: 18.3, type: "arrow_whoosh", v: 0.8, pan: 0.0 },
  { t: 19.65, type: "wood_hit", v: 0.9, pan: 0.2 },
  { t: 29.2, type: "cut_s3", v: 0.55 },
  { t: 33.5, type: "bombard_boom", v: 0.95, pan: -0.45 },
  { t: 36.6, type: "plank_drop", v: 0.78, pan: -0.1 },
  { t: 37.65, type: "plank_drop", v: 0.82, pan: 0.1 },
  { t: 38.7, type: "plank_drop", v: 0.85, pan: -0.05 },
  { t: 39.75, type: "plank_drop", v: 0.88, pan: 0.12 },
  { t: 41.5, type: "march_step", v: 0.72, pan: 0.0 },
  { t: 44.5, type: "cut_s4", v: 0.6 },
  { t: 45.3, type: "volley_arrows", v: 0.82, pan: -0.25 },
  { t: 47.1, type: "volley_arrows", v: 0.85, pan: 0.25 },
  { t: 47.6, type: "ladder_slam", v: 0.85, pan: -0.3 },
  { t: 49.0, type: "volley_arrows", v: 0.78, pan: -0.15 },
  { t: 50.4, type: "ladder_slam", v: 0.95, pan: 0.0 },
  { t: 52.5, type: "volley_arrows", v: 0.85, pan: 0.2 },
  { t: 55.6, type: "armor_pierce", v: 1.0, pan: 0.0 },
  { t: 59.1, type: "cut_s5", v: 0.5 },
  { t: 61.2, type: "silence_drop", v: 0.4, pan: 0.0 },
  { t: 62.2, type: "heartbeat_low", v: 0.7, pan: 0.0 },
  { t: 71.4, type: "cut_s6", v: 0.6 },
  { t: 76.0, type: "bombard_boom", v: 0.9, pan: -0.4 },
  { t: 77.2, type: "banner_unfurl", v: 0.92, pan: 0.0 },
  { t: 80.4, type: "charge_surge", v: 0.95, pan: 0.0 },
  { t: 83.8, type: "shield_clash", v: 0.85, pan: 0.15 },
  { t: 86.7, type: "cut_s7", v: 0.65 },
  { t: 88.5, type: "fire_roar", v: 0.92, pan: -0.2 },
  { t: 95.8, type: "timber_crack", v: 0.95, pan: 0.0 },
  { t: 96.8, type: "bridge_collapse", v: 1.0, pan: 0.0 },
  { t: 98.5, type: "heavy_splash", v: 1.0, pan: 0.08 },
  { t: 102.2, type: "cut_s8", v: 0.55 },
  { t: 103.0, type: "banner_wind", v: 0.82, pan: 0.1 },
  { t: 107.0, type: "retreat_distant", v: 0.65, pan: -0.2 },
  { t: 115.2, type: "end_bell", v: 0.78, pan: 0.0 },
];

const _pos = new THREE.Vector3();
const _look = new THREE.Vector3();

function setLerpVec(out, ax, ay, az, bx, by, bz, u) {
  return out.set(lerp(ax, bx, u), lerp(ay, by, u), lerp(az, bz, u));
}

export function updateCamera(camera, t) {
  let fov = 40;

  if (t < 13.45) {
    // S1: Sweeping crane over foggy Loire river framing Les Tourelles in lower-right for title card clearance
    const u = easeInOut(t / 13.45);
    setLerpVec(_pos, -23.0, 17.5, -28.0, -11.5, 8.2, -14.5, u);
    setLerpVec(_look, -3.5, 11.5, 3.5, 0.2, 8.6, 3.0, u);
    fov = lerp(46, 42, u);
  } else if (t < 17.9) {
    // S2a: Clean hero 3/4 portrait of Jeanne holding her white-gold banner with Les Tourelles behind
    const u = easeInOut((t - 13.45) / 4.45);
    setLerpVec(_pos, 5.1, 3.4, 46.2, 4.6, 3.4, 45.8, u);
    setLerpVec(_look, 1.4, 3.6, 37.5, 1.5, 3.7, 38.5, u);
    fov = 36;
  } else if (t < 21.3) {
    // S2b: Wide elevated arc over the ditch showing ultimatum arrow flying to top of palisade
    const u = easeOut((t - 17.9) / 3.4);
    setLerpVec(_pos, 5.4, 6.2, 41.5, 4.8, 8.8, 34.2, u);
    setLerpVec(_look, 1.0, 5.4, 37.0, 0.0, 6.0, 32.3, u);
    fov = lerp(42, 38, u);
  } else if (t < 29.2) {
    // S2c: Inside rampart view of Glasdale mocking beside the quivering ultimatum arrow (zero palisade occlusion)
    const u = easeInOut((t - 21.3) / 7.9);
    setLerpVec(_pos, -3.4, 6.6, 29.5, -2.4, 6.5, 29.9, u);
    setLerpVec(_look, 0.2, 6.0, 32.0, 0.1, 6.0, 32.2, u);
    fov = 32;
  } else if (t < 44.5) {
    // S3: Low-angle lateral track along stone bridge as citizen planks slam down
    const u = easeInOut((t - 29.2) / 15.3);
    setLerpVec(_pos, 13.0, 6.8, -19.5, 10.5, 6.5, -5.0, u);
    setLerpVec(_look, -1.5, 4.9, -11.0, 0.0, 5.2, -7.0, u);
    fov = 38;
  } else if (t < 52.5) {
    // S4a: Diagonal ditch assault under crossbow volleys & rising ladders
    const u = easeInOut((t - 44.5) / 8.0);
    setLerpVec(_pos, -10.5, 4.4, 40.5, -5.6, 4.2, 37.5, u);
    setLerpVec(_look, -0.3, 4.2, 34.0, -0.3, 4.1, 34.2, u);
    fov = 38;
  } else if (t < 59.1) {
    // S4b: Tight hero shot on ladder tracking Jeanne's climb & recoil when bolt hits at 55.6s
    const u = easeInOut((t - 52.5) / 6.6);
    const slipCam = smoothstep(55.8, 59.0, t);
    setLerpVec(_pos, -4.4, 5.0, 36.6, -3.6, lerp(4.8, 3.3, slipCam), 36.4, u);
    setLerpVec(_look, -0.3, 4.35, 34.4, -0.3, lerp(4.15, 2.35, slipCam), 34.8, u);
    fov = lerp(35, 34, u);
  } else if (t < 71.4) {
    // S5: Somber pull-back as Jeanne is helped back & French troops waver
    const u = easeInOut((t - 59.1) / 12.3);
    setLerpVec(_pos, 4.8, 3.6, 39.5, 10.5, 5.6, 46.8, u);
    setLerpVec(_look, 1.5, 3.0, 40.2, 1.2, 3.2, 39.0, u);
    fov = lerp(32, 37, u);
  } else if (t < 86.7) {
    // S6: Hero low-angle push-in rising cleanly above palisade crest as troops storm boulevard
    const u = easeInOut((t - 71.4) / 15.3);
    setLerpVec(_pos, -5.6, 3.5, 36.4, -7.2, 9.2, 35.8, u);
    setLerpVec(_look, 0.8, 4.4, 39.2, 0.0, 5.4, 27.5, u);
    fov = lerp(36, 42, u);
  } else if (t < 102.2) {
    // S7 SIGNATURE SHOT: Continuous crane arc strictly over open river channel (z <= 17.8, zero mound clip)
    const u = (t - 86.7) / 15.5;
    const crane = easeInOut(smoothstep(0.18, 0.68, u));
    const x = lerp(-19.5, -11.6, easeInOut(u));
    const y = lerp(3.4, 9.6, crane);
    const z = lerp(17.2, 17.6, easeInOut(u));
    _pos.set(x, y, z);
    setLerpVec(_look, -6.5, 1.8, 15.5, 0.2, 3.8, 15.2, crane);
    fov = lerp(43, 39, crane);
  } else if (t < 105.5) {
    // S8a: Looking up at white French banner rising atop Les Tourelles in night embers
    const u = easeOut((t - 102.2) / 3.3);
    setLerpVec(_pos, -11.5, 14.5, 18.0, -9.8, 17.5, 15.5, u);
    _look.set(4.6, 24.5, 3.5);
    fov = 36;
  } else {
    // S8b: Wide golden-dawn pull-back overlooking liberated Orléans & retreating camps
    const u = easeInOut((t - 105.5) / 14.5);
    setLerpVec(_pos, -17.0, 17.0, 26.0, -27.5, 22.5, 43.0, u);
    setLerpVec(_look, 0.0, 8.0, -8.0, -2.0, 5.5, -34.0, u);
    fov = lerp(40, 44, u);
  }

  // Subtle handheld battle tremor on heavy impact cues (55.6s bolt hit, 96.8s bridge collapse)
  const shakeBolt = Math.exp(-Math.pow((t - 55.65) / 0.22, 2)) * 0.11;
  const shakeCollapse = Math.exp(-Math.pow((t - 96.9) / 0.45, 2)) * 0.18;
  const shakeBombard = Math.exp(-Math.pow((t - 33.55) / 0.25, 2)) * 0.09;
  const amp = shakeBolt + shakeCollapse + shakeBombard;
  if (amp > 0.002) {
    _pos.x += Math.sin(t * 53.0) * amp;
    _pos.y += Math.cos(t * 47.0) * amp * 0.8;
  }

  // Parametric clearance clamp above terrain & out of towers
  const minClear = groundY(_pos.x, _pos.z, t >= 39.5 ? 1 : 0) + 0.85;
  if (_pos.y < minClear) _pos.y = minClear;

  // Keep camera strictly outside twin tower cylinders (center ±4.6, 3.5, radius 3.6 + 1.2)
  for (const tx of [-4.6, 4.6]) {
    const dx = _pos.x - tx;
    const dz = _pos.z - 3.5;
    const d = Math.hypot(dx, dz);
    if (d < 4.9 && _pos.y < 24.0) {
      const s = 4.9 / Math.max(0.01, d);
      _pos.x = tx + dx * s;
      _pos.z = 3.5 + dz * s;
    }
  }

  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.position.copy(_pos);
  camera.lookAt(_look);
}
