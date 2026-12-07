import * as THREE from "three";
import { mulberry32, PALETTE } from "./palette.js";

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function addWoodcutHatch(ctx, w, h, rng, alpha = 0.08, step = 7) {
  ctx.save();
  ctx.strokeStyle = `rgba(20, 22, 29, ${alpha})`;
  ctx.lineWidth = 1;
  for (let i = -h; i < w + h; i += step) {
    if (rng() < 0.22) continue;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i - h * 0.45 + (rng() - 0.5) * 6, h);
    ctx.stroke();
  }
  ctx.restore();
}

export function createToonGradient() {
  const data = new Uint8Array([
    68, 68, 76, 255,
    132, 132, 138, 255,
    202, 202, 205, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function makeAshlarTextures() {
  const size = 512;
  const col = makeCanvas(size, size);
  const bump = makeCanvas(size, size);
  const cctx = col.getContext("2d");
  const bctx = bump.getContext("2d");
  const rng = mulberry32(1429);

  cctx.fillStyle = "#484137";
  cctx.fillRect(0, 0, size, size);
  bctx.fillStyle = "#222";
  bctx.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4 + (r % 2);
    const offset = (r % 2) * (size / (cols * 2));
    const bw = size / cols;
    for (let k = -1; k <= cols; k++) {
      const x = k * bw + offset;
      const y = r * rowH;
      const shade = 132 + Math.floor((rng() - 0.5) * 28);
      const warm = Math.floor(rng() * 14);
      cctx.fillStyle = `rgb(${shade + warm}, ${shade + 4}, ${shade - 12})`;
      cctx.fillRect(x + 3, y + 3, bw - 6, rowH - 6);

      const bh = 165 + Math.floor((rng() - 0.5) * 50);
      bctx.fillStyle = `rgb(${bh}, ${bh}, ${bh})`;
      bctx.fillRect(x + 3, y + 3, bw - 6, rowH - 6);

      // Subtle weathered specks
      for (let d = 0; d < 18; d++) {
        const sx = x + 6 + rng() * (bw - 12);
        const sy = y + 6 + rng() * (rowH - 12);
        cctx.fillStyle = rng() > 0.5 ? "rgba(25,24,22,0.14)" : "rgba(235,226,205,0.12)";
        cctx.fillRect(sx, sy, 2 + rng() * 5, 2 + rng() * 3);
      }
    }
  }
  addWoodcutHatch(cctx, size, size, rng, 0.09, 8);

  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

function makeOakTextures(charred = false) {
  const size = 512;
  const col = makeCanvas(size, size);
  const bump = makeCanvas(size, size);
  const cctx = col.getContext("2d");
  const bctx = bump.getContext("2d");
  const rng = mulberry32(charred ? 7711 : 3309);

  cctx.fillStyle = charred ? "#231a14" : "#5d432e";
  cctx.fillRect(0, 0, size, size);
  bctx.fillStyle = "#707070";
  bctx.fillRect(0, 0, size, size);

  const planks = 6;
  const ph = size / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * ph;
    const delta = Math.floor((rng() - 0.5) * 18);
    cctx.fillStyle = charred
      ? `rgb(${38 + delta}, ${28 + delta}, ${22 + delta})`
      : `rgb(${102 + delta}, ${74 + delta}, ${51 + delta})`;
    cctx.fillRect(0, y + 2, size, ph - 4);
    bctx.fillStyle = `rgb(${155 + delta}, ${155 + delta}, ${155 + delta})`;
    bctx.fillRect(0, y + 2, size, ph - 4);

    // Grain lines
    for (let g = 0; g < 22; g++) {
      const gy = y + 4 + rng() * (ph - 8);
      cctx.fillStyle = charred ? "rgba(10,8,6,0.35)" : "rgba(42,27,16,0.24)";
      cctx.fillRect(0, gy, size, 1 + rng() * 1.5);
    }

    // Iron studs at plank ends
    for (const sx of [16, size - 20]) {
      cctx.fillStyle = "#181a20";
      cctx.beginPath();
      cctx.arc(sx, y + ph * 0.5, 4, 0, Math.PI * 2);
      cctx.fill();
    }
  }
  addWoodcutHatch(cctx, size, size, rng, 0.08, 9);

  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

function makeSlateTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext("2d");
  const rng = mulberry32(991);
  ctx.fillStyle = "#2b3242";
  ctx.fillRect(0, 0, size, size);
  const rows = 8;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 6;
    const cw = size / cols;
    const off = (r % 2) * (cw * 0.5);
    for (let k = -1; k <= cols; k++) {
      const shade = 40 + Math.floor(rng() * 18);
      ctx.fillStyle = `rgb(${shade}, ${shade + 8}, ${shade + 22})`;
      ctx.fillRect(k * cw + off + 1, r * rh + 1, cw - 2, rh - 2);
    }
  }
  addWoodcutHatch(ctx, size, size, rng, 0.1, 6);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

function drawFleurDeLis(ctx, cx, cy, s, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.strokeStyle = PALETTE.inkHex;
  ctx.lineWidth = 2.2;

  // Center petal
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.bezierCurveTo(11, -18, 9, 4, 3, 12);
  ctx.lineTo(-3, 12);
  ctx.bezierCurveTo(-9, 4, -11, -18, 0, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Side petals
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 3, 10);
    ctx.bezierCurveTo(dir * 18, -14, dir * 32, -8, dir * 24, 6);
    ctx.bezierCurveTo(dir * 19, 13, dir * 10, 11, dir * 5, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Band & base
  ctx.fillRect(-13, 11, 26, 5);
  ctx.strokeRect(-13, 11, 26, 5);
  ctx.beginPath();
  ctx.moveTo(-6, 16);
  ctx.lineTo(6, 16);
  ctx.lineTo(10, 26);
  ctx.lineTo(0, 22);
  ctx.lineTo(-10, 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function makeFrenchBannerTexture() {
  const w = 512, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext("2d");
  const rng = mulberry32(1428);

  ctx.fillStyle = "#F4EFE4";
  ctx.fillRect(0, 0, w, h);

  // Woven linen threads
  ctx.strokeStyle = "rgba(130, 115, 92, 0.14)";
  ctx.lineWidth = 1;
  for (let i = 0; i < w; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(w, i);
    ctx.stroke();
  }

  // Gold border trim
  ctx.strokeStyle = "#E4B23C";
  ctx.lineWidth = 14;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = "#14161D";
  ctx.lineWidth = 3;
  ctx.strokeRect(11, 11, w - 22, h - 22);

  // Heraldic trio of gold fleur-de-lis
  drawFleurDeLis(ctx, w * 0.36, h * 0.34, 1.5, "#E4B23C");
  drawFleurDeLis(ctx, w * 0.64, h * 0.34, 1.5, "#E4B23C");
  drawFleurDeLis(ctx, w * 0.50, h * 0.68, 1.65, "#E4B23C");

  // Sunburst rays subtly inked
  ctx.strokeStyle = "rgba(228, 178, 60, 0.28)";
  ctx.lineWidth = 3;
  for (let a = 0; a < 12; a++) {
    const ang = (a / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + Math.cos(ang) * 90, h * 0.5 + Math.sin(ang) * 90);
    ctx.lineTo(w * 0.5 + Math.cos(ang) * 165, h * 0.5 + Math.sin(ang) * 165);
    ctx.stroke();
  }

  addWoodcutHatch(ctx, w, h, rng, 0.05, 10);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeEnglishBannerTexture() {
  const w = 256, h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext("2d");
  const rng = mulberry32(415);

  ctx.fillStyle = "#9E2A2B";
  ctx.fillRect(0, 0, w, h);

  // St. George style pale cross & dark ink border
  ctx.fillStyle = "#E8DEC8";
  ctx.fillRect(w * 0.41, 0, w * 0.18, h);
  ctx.fillRect(0, h * 0.41, w, h * 0.18);

  ctx.strokeStyle = "#14161D";
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  addWoodcutHatch(ctx, w, h, rng, 0.08, 8);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeEarthTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext("2d");
  const rng = mulberry32(507);
  ctx.fillStyle = "#5c4f3b";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 600; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 2 + rng() * 7;
    ctx.fillStyle = rng() > 0.45 ? "rgba(69,80,48,0.34)" : "rgba(45,36,26,0.28)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  addWoodcutHatch(ctx, size, size, rng, 0.07, 8);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeSteelTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext("2d");
  const rng = mulberry32(819);
  ctx.fillStyle = "#cfd6df";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.18)" : "rgba(40,48,60,0.12)";
    ctx.fillRect(rng() * size, rng() * size, 8 + rng() * 28, 1.5);
  }
  addWoodcutHatch(ctx, size, size, rng, 0.05, 7);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createTextures() {
  const toonRamp = createToonGradient();
  const ashlar = makeAshlarTextures();
  const oak = makeOakTextures(false);
  const oakCharred = makeOakTextures(true);
  const slateMap = makeSlateTexture();
  const frenchBannerMap = makeFrenchBannerTexture();
  const englishBannerMap = makeEnglishBannerTexture();
  const earthMap = makeEarthTexture();
  const steelMap = makeSteelTexture();

  return {
    toonRamp,
    ashlarMap: ashlar.map,
    ashlarBump: ashlar.bumpMap,
    oakMap: oak.map,
    oakBump: oak.bumpMap,
    oakCharredMap: oakCharred.map,
    oakCharredBump: oakCharred.bumpMap,
    slateMap,
    frenchBannerMap,
    englishBannerMap,
    earthMap,
    steelMap,
  };
}
