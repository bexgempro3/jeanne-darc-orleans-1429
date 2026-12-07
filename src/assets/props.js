import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { clamp, easeOut, lerp, mulberry32, PALETTE, smoothstep } from "../palette.js";
import { makeOutlinedMesh, makeToonMaterial } from "../toon.js";
import { BRIDGE_Y, groundY } from "../env/loire.js";

export function createSiegeProps(tex) {
  const group = new THREE.Group();
  group.name = "SiegeProps";

  const oakMat = makeToonMaterial(tex, { map: tex.oakMap, color: 0xffffff });
  const darkOakMat = makeToonMaterial(tex, { map: tex.oakCharredMap, color: 0x6f533a });
  const bronzeMat = makeToonMaterial(tex, { color: PALETTE.brass });
  const whiteMat = makeToonMaterial(tex, { color: PALETTE.bannerWhite });
  const redMat = makeToonMaterial(tex, { color: PALETTE.englishRed });
  const flameOuterMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.85, 0.62, 0.12) });
  const flameCoreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.45) });
  const smokeMat = makeToonMaterial(tex, { color: 0x7b7168, transparent: true, opacity: 0.42 });

  // 1. S2 Ultimatum Arrow with Rolled Parchment Letter
  const letterArrow = new THREE.Group();
  const lShaft = makeOutlinedMesh(new THREE.CylinderGeometry(0.018, 0.018, 1.05, 8), oakMat, { outline: 0.008 });
  lShaft.rotation.x = Math.PI * 0.5;
  letterArrow.add(lShaft);
  const lTip = makeOutlinedMesh(new THREE.ConeGeometry(0.036, 0.14, 6), makeToonMaterial(tex, { color: PALETTE.steel }), { outline: 0.008 });
  lTip.rotation.x = -Math.PI * 0.5;
  lTip.position.z = -0.56;
  letterArrow.add(lTip);
  const parchment = makeOutlinedMesh(new THREE.CylinderGeometry(0.042, 0.042, 0.24, 10), whiteMat, { outline: 0.01 });
  parchment.rotation.x = Math.PI * 0.5;
  parchment.position.z = -0.15;
  letterArrow.add(parchment);
  const fletch = makeOutlinedMesh(new THREE.BoxGeometry(0.11, 0.01, 0.16), whiteMat, { outline: 0.006 });
  fletch.position.z = 0.42;
  letterArrow.add(fletch);
  group.add(letterArrow);

  // 2. Scaling Ladders resting in ditch (z = 35.6) leaning cleanly onto boulevard rim (z = 32.8)
  function buildLadder() {
    const lad = new THREE.Group();
    const railGeo = new THREE.CylinderGeometry(0.055, 0.055, 5.6, 8);
    railGeo.translate(0, 2.8, 0);
    for (const lx of [-0.36, 0.36]) {
      const r = makeOutlinedMesh(railGeo, oakMat, { outline: 0.012 });
      r.position.x = lx;
      lad.add(r);
    }
    const rungGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.76, 6);
    rungGeo.rotateZ(Math.PI * 0.5);
    for (let k = 0; k < 11; k++) {
      const rung = makeOutlinedMesh(rungGeo, oakMat, { outline: 0.008 });
      rung.position.y = 0.45 + k * 0.48;
      lad.add(rung);
    }
    return lad;
  }
  const ladders = [buildLadder(), buildLadder(), buildLadder()];
  const ladderConfigs = [
    { x: -0.3, z: 35.6, startT: 49.8 },
    { x: -3.8, z: 35.6, startT: 47.0 },
    { x: 3.4, z: 35.6, startT: 48.2 },
  ];
  ladders.forEach((l, i) => {
    l.position.set(ladderConfigs[i].x, 0.45, ladderConfigs[i].z);
    group.add(l);
  });

  // 3. Island Bombard Cannon at (-26, 1.45, -11)
  const bombard = new THREE.Group();
  const carriage = makeOutlinedMesh(new RoundedBoxGeometry(1.5, 0.65, 2.8, 2, 0.08), oakMat, { outline: 0.018 });
  carriage.position.y = 0.35;
  bombard.add(carriage);
  const barrel = makeOutlinedMesh(new THREE.CylinderGeometry(0.32, 0.42, 2.5, 16), bronzeMat, { outline: 0.018 });
  barrel.rotation.x = Math.PI * 0.5 - 0.14;
  barrel.position.set(0, 0.85, 0.15);
  bombard.add(barrel);
  bombard.position.set(-26, groundY(-26, -11, 1), -11);
  bombard.rotation.y = Math.atan2(26, 14); // aimed toward Les Tourelles
  group.add(bombard);

  const muzzleFlash = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), flameCoreMat);
  muzzleFlash.position.set(-24.8, 2.75, -9.8);
  group.add(muzzleFlash);

  // 4. Instanced Crossbow Bolt Volley Pool (S4-S6)
  const arrowCount = 72;
  const arrowGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.9, 5);
  arrowGeo.rotateX(Math.PI * 0.5);
  const arrowInst = new THREE.InstancedMesh(arrowGeo, redMat, arrowCount);
  group.add(arrowInst);

  const rngArrow = mulberry32(14299);
  const arrowData = Array.from({ length: arrowCount }, (_, i) => ({
    sx: -12 + rngArrow() * 24,
    sy: BRIDGE_Y + 2.0 + (i % 3) * 3.5,
    sz: 31.8 - (i % 2) * 26.0,
    ex: -10 + rngArrow() * 20,
    ez: 34.5 + rngArrow() * 11.0,
    t0: 44.2 + (i % 18) * 0.72 + rngArrow() * 0.2,
    dur: 0.55 + rngArrow() * 0.35,
  }));

  // 5. Blazing Fire-Barge (S7 Signature Set-Piece)
  const fireBarge = new THREE.Group();
  fireBarge.name = "FireBarge";

  const hull = makeOutlinedMesh(new RoundedBoxGeometry(2.6, 0.95, 6.4, 2, 0.25), darkOakMat, { outline: 0.022 });
  hull.position.y = 0.25;
  fireBarge.add(hull);
  for (const side of [-1.22, 1.22]) {
    const gunwale = makeOutlinedMesh(new RoundedBoxGeometry(0.2, 0.45, 6.2, 2, 0.05), darkOakMat, { outline: 0.015 });
    gunwale.position.set(side, 0.78, 0);
    fireBarge.add(gunwale);
  }
  const barrelPitchGeo = new THREE.CylinderGeometry(0.45, 0.42, 1.05, 10);
  const bargeFlames = [];
  for (const bz of [-1.6, -0.5, 0.6, 1.7]) {
    const bp = makeOutlinedMesh(barrelPitchGeo, darkOakMat, { outline: 0.014 });
    bp.position.set((bz % 1) * 0.4, 0.95, bz);
    fireBarge.add(bp);

    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.5, 8), flameOuterMat);
    outer.position.set(0, 2.1, bz);
    fireBarge.add(outer);

    const core = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.65, 7), flameCoreMat);
    core.position.set(0, 1.75, bz);
    fireBarge.add(core);
    bargeFlames.push({ outer, core, phase: bz * 2.1 });
  }
  group.add(fireBarge);

  // 6. Deterministic Smoke Plumes & Floating Embers
  const smokeCount = 28;
  const smokeGeo = new THREE.DodecahedronGeometry(1.4, 1);
  const smokeInst = new THREE.InstancedMesh(smokeGeo, smokeMat, smokeCount);
  group.add(smokeInst);

  const emberCount = 48;
  const emberGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
  const emberInst = new THREE.InstancedMesh(emberGeo, flameCoreMat, emberCount);
  group.add(emberInst);

  const rngFx = mulberry32(9988);
  const smokeSeeds = Array.from({ length: smokeCount }, () => ({
    bx: 2.0 + rngFx() * 20.0,
    bz: 8 + rngFx() * 24,
    speed: 0.55 + rngFx() * 0.7,
    phase: rngFx() * 10,
    sc: 0.5 + rngFx() * 0.65,
  }));
  const emberSeeds = Array.from({ length: emberCount }, () => ({
    bx: -8 + rngFx() * 16,
    bz: 10 + rngFx() * 22,
    speed: 1.8 + rngFx() * 2.2,
    phase: rngFx() * 10,
  }));

  const dummy = new THREE.Object3D();
  const firePosOut = new THREE.Vector3(-4, 0.6, 15.5);

  function update(t) {
    // S2 Ultimatum arrow parabola (17.8s -> 19.6s)
    if (t >= 17.5 && t <= 29.2) {
      letterArrow.visible = true;
      const flight = smoothstep(17.9, 19.65, t);
      const sx = 1.9, sy = 3.8, sz = 42.6;
      const ex = 0.0, ey = BRIDGE_Y + 1.4, ez = 32.55;
      const x = lerp(sx, ex, flight);
      const z = lerp(sz, ez, flight);
      const y = lerp(sy, ey, flight) + Math.sin(flight * Math.PI) * 3.8;
      letterArrow.position.set(x, y, z);
      const pitch = flight < 1.0 ? lerp(0.55, -0.35, flight) : -0.18;
      const quiver = flight >= 1.0 ? Math.sin((t - 19.65) * 42) * Math.exp(-(t - 19.65) * 3.5) * 0.18 : 0;
      letterArrow.rotation.set(pitch + quiver, 0.18, 0);
    } else {
      letterArrow.visible = false;
    }

    // Ladders tilting up against boulevard palisade (rests flat in ditch -> -0.48 rad onto parapet)
    for (let i = 0; i < ladders.length; i++) {
      const cfg = ladderConfigs[i];
      const raise = easeOut(smoothstep(cfg.startT, cfg.startT + 1.6, t));
      ladders[i].visible = t >= 45.0 && t < 102.0;
      ladders[i].rotation.x = lerp(-1.42, -0.48, raise);
    }

    // Bombard muzzle flash at S3 (33.5s) and S6 (76.0s)
    const f1 = Math.exp(-Math.pow((t - 33.5) / 0.16, 2));
    const f2 = Math.exp(-Math.pow((t - 76.0) / 0.16, 2));
    const fAmp = Math.max(f1, f2);
    muzzleFlash.visible = fAmp > 0.05;
    muzzleFlash.scale.setScalar(0.4 + fAmp * 1.9);

    // Arrow volley pool
    const volleyActive = t >= 44.2 && t <= 61.5;
    arrowInst.visible = volleyActive;
    if (volleyActive) {
      for (let i = 0; i < arrowCount; i++) {
        const a = arrowData[i];
        const cycleDur = 3.6;
        const localT = ((t - a.t0) % cycleDur + cycleDur) % cycleDur;
        const u = clamp(localT / a.dur, 0, 1);
        if (t < a.t0 || u >= 1.0) {
          dummy.scale.setScalar(0.001);
        } else {
          const px = lerp(a.sx, a.ex, u);
          const pz = lerp(a.sz, a.ez, u);
          const py = lerp(a.sy, 1.4, u) + Math.sin(u * Math.PI) * 3.2;
          dummy.position.set(px, py, pz);
          dummy.rotation.set(lerp(-0.4, 0.75, u), 0, 0);
          dummy.scale.setScalar(1.0);
        }
        dummy.updateMatrix();
        arrowInst.setMatrixAt(i, dummy.matrix);
      }
      arrowInst.instanceMatrix.needsUpdate = true;
    }

    // Fire-Barge drifting along river channel under drawbridge (z = 15.5)
    const bargeVisible = t >= 83.0 && t <= 105.0;
    fireBarge.visible = bargeVisible;
    let fireIntensity = 0;
    if (bargeVisible) {
      const glide = easeOut(smoothstep(86.2, 91.5, t));
      const bx = lerp(-21.0, 0.0, glide);
      const bz = 15.5 + Math.sin(t * 1.1) * 0.35;
      fireBarge.position.set(bx, 0.02 + Math.sin(t * 2.5) * 0.04, bz);
      fireBarge.rotation.set(Math.sin(t * 2.1) * 0.03, Math.PI * 0.5 + Math.sin(t * 0.9) * 0.04, Math.cos(t * 1.8) * 0.03);
      firePosOut.set(bx, 0.8, bz);
      fireIntensity = smoothstep(85.0, 88.5, t) * (1.0 - smoothstep(100.5, 104.5, t)) * 1.35;

      for (const fl of bargeFlames) {
        const pulse = 0.85 + 0.35 * Math.sin(t * 14.0 + fl.phase);
        const swell = 0.8 + 0.45 * smoothstep(88.5, 96.2, t);
        fl.outer.scale.set(swell, pulse * swell, swell);
        fl.core.scale.set(swell * 0.9, pulse * swell * 1.05, swell * 0.9);
      }
    }

    // Smoke plumes rising during battle (32..106s)
    const battleSmoke = smoothstep(32.0, 36.0, t) * (1.0 - smoothstep(103.0, 109.0, t));
    smokeInst.visible = battleSmoke > 0.02;
    if (smokeInst.visible) {
      for (let i = 0; i < smokeCount; i++) {
        const s = smokeSeeds[i];
        const age = ((t * s.speed * 0.25 + s.phase) % 1.0);
        const sx = s.bx + age * 10.5;
        const sy = 5.6 + age * 12.0;
        const sz = s.bz + Math.sin(t * 0.6 + s.phase) * 1.1;
        const size = s.sc * Math.sin(age * Math.PI) * battleSmoke * 1.05;
        dummy.position.set(sx, sy, sz);
        dummy.rotation.set(t * 0.3 + s.phase, t * 0.4, 0);
        dummy.scale.setScalar(Math.max(0.001, size));
        dummy.updateMatrix();
        smokeInst.setMatrixAt(i, dummy.matrix);
      }
      smokeInst.instanceMatrix.needsUpdate = true;
    }

    // Rising embers from S5 dusk through S8 early night (62..108s)
    const emberVis = smoothstep(62.0, 70.0, t) * (1.0 - smoothstep(104.0, 109.0, t));
    emberInst.visible = emberVis > 0.02;
    if (emberInst.visible) {
      for (let i = 0; i < emberCount; i++) {
        const em = emberSeeds[i];
        const age = ((t * em.speed * 0.22 + em.phase) % 1.0);
        dummy.position.set(
          em.bx + Math.sin(t * 2.1 + em.phase) * 1.8 + age * 4.5,
          0.8 + age * 15.0,
          em.bz + Math.cos(t * 1.7 + em.phase) * 1.2
        );
        dummy.rotation.set(t * 3, t * 2, 0);
        dummy.scale.setScalar(Math.max(0.001, (1 - age) * emberVis * (0.7 + (i % 3) * 0.3)));
        dummy.updateMatrix();
        emberInst.setMatrixAt(i, dummy.matrix);
      }
      emberInst.instanceMatrix.needsUpdate = true;
    }

    return { firePos: firePosOut, fireIntensity };
  }

  return { group, update };
}
