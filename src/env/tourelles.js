import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { easeIn, easeOut, PALETTE, smoothstep } from "../palette.js";
import { makeOutlinedMesh, makeToonMaterial } from "../toon.js";
import { BRIDGE_Y } from "./loire.js";

function createStoneArchGeometry(width, height, depth, archRadius) {
  const shape = new THREE.Shape();
  const hw = width * 0.5;
  shape.moveTo(-hw, 0);
  shape.lineTo(-hw, height);
  shape.lineTo(hw, height);
  shape.lineTo(hw, 0);
  shape.lineTo(archRadius, 0);
  shape.absarc(0, 0, archRadius, 0, Math.PI, false);
  shape.lineTo(-hw, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 18,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

export function createLesTourelles(tex) {
  const group = new THREE.Group();
  group.name = "LesTourelles";

  const ashlarMat = makeToonMaterial(tex, {
    map: tex.ashlarMap,
    bumpMap: tex.ashlarBump,
    bumpScale: 0.06,
    color: 0xb8ab93,
  });
  const darkStoneMat = makeToonMaterial(tex, {
    map: tex.ashlarMap,
    bumpMap: tex.ashlarBump,
    bumpScale: 0.05,
    color: 0x8e8270,
  });
  const slateMat = makeToonMaterial(tex, {
    map: tex.slateMap,
    color: 0xffffff,
  });
  const oakMat = makeToonMaterial(tex, {
    map: tex.oakMap,
    bumpMap: tex.oakBump,
    bumpScale: 0.04,
    color: 0xffffff,
  });
  const drawbridgeOakMat = makeToonMaterial(tex, {
    map: tex.oakCharredMap,
    bumpMap: tex.oakCharredBump,
    bumpScale: 0.05,
    color: 0x9b7c5d,
    emissive: new THREE.Color(0xff5a12),
    emissiveIntensity: 0.0,
  });
  const earthMat = makeToonMaterial(tex, { map: tex.earthMap, color: 0x7e6f56 });
  const ironMat = makeToonMaterial(tex, { color: PALETTE.steelDark });
  const inkSlotMat = new THREE.MeshBasicMaterial({ color: PALETTE.ink });
  const torchFlameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.05, 0.25) });

  // 1. Stone Loire Bridge (North z = -44 .. -12)
  const bridgeStoneGroup = new THREE.Group();
  const deckGeo = new RoundedBoxGeometry(6.8, 0.7, 32.0, 2, 0.08);
  const northDeck = makeOutlinedMesh(deckGeo, ashlarMat, { outline: 0.02 });
  northDeck.position.set(0, BRIDGE_Y - 0.35, -28.0);
  bridgeStoneGroup.add(northDeck);

  // Bridge stone piers & arches
  const pierGeo = new RoundedBoxGeometry(7.6, 8.2, 3.0, 2, 0.12);
  for (const pz of [-38, -26, -13.5]) {
    const pier = makeOutlinedMesh(pierGeo, darkStoneMat, { outline: 0.022 });
    pier.position.set(0, 0.5, pz);
    bridgeStoneGroup.add(pier);
    // Pointed upstream cutwater (-X)
    const cutwater = makeOutlinedMesh(new THREE.CylinderGeometry(1.4, 1.8, 7.6, 4), darkStoneMat, { outline: 0.02 });
    cutwater.rotation.y = Math.PI * 0.25;
    cutwater.position.set(-4.1, 0.3, pz);
    bridgeStoneGroup.add(cutwater);
  }
  const archGeo = createStoneArchGeometry(9.2, 4.6, 6.4, 3.6);
  archGeo.rotateY(Math.PI * 0.5);
  for (const az of [-32, -19.8]) {
    const arch = makeOutlinedMesh(archGeo, ashlarMat, { outline: 0.02 });
    arch.position.set(0, 0.0, az);
    bridgeStoneGroup.add(arch);
  }
  // Low stone parapets along north bridge
  const paraGeo = new THREE.BoxGeometry(0.42, 0.95, 31.8);
  for (const px of [-3.15, 3.15]) {
    const p = makeOutlinedMesh(paraGeo, ashlarMat, { outline: 0.016 });
    p.position.set(px, BRIDGE_Y + 0.48, -28.0);
    bridgeStoneGroup.add(p);
  }
  group.add(bridgeStoneGroup);

  // 2. Broken Arch Gap & Citizen Improvised Wooden Planks (z = -12 .. -4)
  const gapPlanksGroup = new THREE.Group();
  const plankItems = [];
  const plankGeo = new RoundedBoxGeometry(5.6, 0.24, 1.45, 2, 0.03);
  for (let i = 0; i < 6; i++) {
    const p = makeOutlinedMesh(plankGeo, oakMat, { outline: 0.016 });
    const targetZ = -11.4 + i * 1.48;
    p.position.set(0, BRIDGE_Y + 0.14, targetZ);
    gapPlanksGroup.add(p);
    plankItems.push({ mesh: p, targetZ, idx: i });
  }
  // Two longitudinal heavy support stringers slid across gap
  const stringerGeo = new RoundedBoxGeometry(0.38, 0.42, 8.9, 2, 0.04);
  const stringers = [];
  for (const sx of [-2.0, 2.0]) {
    const st = makeOutlinedMesh(stringerGeo, oakMat, { outline: 0.016 });
    st.position.set(sx, BRIDGE_Y - 0.1, -8.0);
    gapPlanksGroup.add(st);
    stringers.push(st);
  }
  group.add(gapPlanksGroup);

  // 3. Les Tourelles Stone Pier & Twin Towers (z = -4 .. +11)
  const fortGroup = new THREE.Group();
  const pierFound = makeOutlinedMesh(new RoundedBoxGeometry(17.2, 8.6, 15.2, 2, 0.18), darkStoneMat, { outline: 0.024 });
  pierFound.position.set(0, 0.3, 3.5);
  fortGroup.add(pierFound);

  // Twin cylindrical towers at x = -4.6 and +4.6, z = 3.5
  const towerShaftGeo = new THREE.CylinderGeometry(3.15, 3.45, 13.4, 24);
  const hoardingGeo = new THREE.CylinderGeometry(3.55, 3.15, 1.4, 24);
  const roofGeo = new THREE.ConeGeometry(3.85, 6.2, 24);
  const merlonGeo = new RoundedBoxGeometry(1.15, 1.15, 0.55, 2, 0.05);
  const slitGeo = new THREE.BoxGeometry(0.24, 1.3, 0.15);

  for (const tx of [-4.6, 4.6]) {
    const tower = new THREE.Group();
    tower.position.set(tx, BRIDGE_Y, 3.5);

    const shaft = makeOutlinedMesh(towerShaftGeo, ashlarMat, { outline: 0.025 });
    shaft.position.y = 6.7;
    tower.add(shaft);

    // Arrow slits facing north & south (offset slightly outward to avoid Z-fighting)
    for (const sy of [4.2, 8.4, 11.4]) {
      for (const ang of [0, Math.PI, Math.sign(tx) * Math.PI * 0.45]) {
        const slit = new THREE.Mesh(slitGeo, inkSlotMat);
        const r = 3.35 - (sy / 13.4) * 0.25;
        slit.position.set(Math.sin(ang) * r, sy, Math.cos(ang) * r);
        slit.rotation.y = ang;
        tower.add(slit);
      }
    }

    const hoarding = makeOutlinedMesh(hoardingGeo, oakMat, { outline: 0.02 });
    hoarding.position.y = 13.7;
    tower.add(hoarding);

    // Crenellations around top ring
    for (let m = 0; m < 10; m++) {
      const a = (m / 10) * Math.PI * 2;
      const merlon = makeOutlinedMesh(merlonGeo, ashlarMat, { outline: 0.015 });
      merlon.position.set(Math.sin(a) * 3.25, 14.8, Math.cos(a) * 3.25);
      merlon.rotation.y = a;
      tower.add(merlon);
    }

    const roof = makeOutlinedMesh(roofGeo, slateMat, { outline: 0.024 });
    roof.position.y = 17.5;
    tower.add(roof);

    const finial = makeOutlinedMesh(new THREE.CylinderGeometry(0.05, 0.14, 1.8, 8), makeToonMaterial(tex, { color: PALETTE.gold }), { outline: 0.01 });
    finial.position.y = 21.4;
    tower.add(finial);

    fortGroup.add(tower);
  }

  // Central Gatehouse Arch & Upper Battlement
  const gateLower = makeOutlinedMesh(createStoneArchGeometry(7.2, 5.4, 6.2, 2.0), ashlarMat, { outline: 0.024 });
  gateLower.position.set(0, BRIDGE_Y, 3.5);
  fortGroup.add(gateLower);

  const gateUpper = makeOutlinedMesh(new RoundedBoxGeometry(7.2, 5.2, 6.0, 2, 0.12), ashlarMat, { outline: 0.024 });
  gateUpper.position.set(0, BRIDGE_Y + 8.0, 3.5);
  fortGroup.add(gateUpper);

  for (let mx = -2.4; mx <= 2.4; mx += 1.6) {
    for (const mz of [0.8, 6.2]) {
      const m = makeOutlinedMesh(merlonGeo, ashlarMat, { outline: 0.016 });
      m.position.set(mx, BRIDGE_Y + 11.1, mz);
      fortGroup.add(m);
    }
  }

  // Iron Portcullis hanging inside arch
  const portcullis = new THREE.Group();
  for (let gx = -1.5; gx <= 1.5; gx += 0.6) {
    const bar = makeOutlinedMesh(new THREE.CylinderGeometry(0.055, 0.055, 2.8, 6), ironMat, { outline: 0.01 });
    bar.position.set(gx, 0, 0);
    portcullis.add(bar);
  }
  for (const gy of [-0.9, 0.0, 0.9]) {
    const cross = makeOutlinedMesh(new THREE.BoxGeometry(3.4, 0.12, 0.14), ironMat, { outline: 0.01 });
    cross.position.set(0, gy, 0);
    portcullis.add(cross);
  }
  portcullis.position.set(0, BRIDGE_Y + 3.45, 5.9);
  fortGroup.add(portcullis);

  // Warm torch sconces on southern face of Les Tourelles
  const torchFlames = [];
  for (const sx of [-2.4, 2.4]) {
    const bracket = makeOutlinedMesh(new THREE.CylinderGeometry(0.08, 0.05, 0.75, 6), ironMat, { outline: 0.01 });
    bracket.rotation.x = 0.45;
    bracket.position.set(sx, BRIDGE_Y + 3.2, 6.9);
    fortGroup.add(bracket);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 7), torchFlameMat);
    flame.position.set(sx, BRIDGE_Y + 3.7, 7.12);
    fortGroup.add(flame);
    torchFlames.push(flame);
  }

  // Rooftop Banner on East Tower (English Red -> French White in S8)
  const towerFlagMat = makeToonMaterial(tex, {
    map: tex.englishBannerMap,
    side: THREE.DoubleSide,
  });
  const towerFlagGeo = new THREE.PlaneGeometry(3.6, 2.2, 12, 6);
  towerFlagGeo.translate(1.8, 0, 0);
  const towerFlagBaseX = new Float32Array(towerFlagGeo.attributes.position.array);
  const towerFlagMesh = new THREE.Mesh(towerFlagGeo, towerFlagMat);
  towerFlagMesh.position.set(4.6, BRIDGE_Y + 21.3, 3.5);
  fortGroup.add(towerFlagMesh);

  group.add(fortGroup);

  // 4. Destructible Timber Drawbridge (z = +11.0 .. +20.0)
  const drawbridgeGroup = new THREE.Group();
  const northPivot = new THREE.Group();
  northPivot.position.set(0, BRIDGE_Y, 11.0);
  const southPivot = new THREE.Group();
  southPivot.position.set(0, BRIDGE_Y, 20.0);

  const halfDeckGeo = new RoundedBoxGeometry(5.6, 0.36, 4.45, 2, 0.04);
  const beamGeo = new RoundedBoxGeometry(0.42, 0.52, 4.5, 2, 0.04);
  const railGeo = new RoundedBoxGeometry(0.22, 0.85, 4.4, 2, 0.03);

  const nDeck = makeOutlinedMesh(halfDeckGeo, drawbridgeOakMat, { outline: 0.018 });
  nDeck.position.set(0, -0.18, 2.24);
  northPivot.add(nDeck);
  for (const bx of [-2.1, 0, 2.1]) {
    const b = makeOutlinedMesh(beamGeo, drawbridgeOakMat, { outline: 0.016 });
    b.position.set(bx, -0.55, 2.25);
    northPivot.add(b);
  }
  for (const rx of [-2.68, 2.68]) {
    const r = makeOutlinedMesh(railGeo, drawbridgeOakMat, { outline: 0.015 });
    r.position.set(rx, 0.42, 2.25);
    northPivot.add(r);
  }

  const sDeck = makeOutlinedMesh(halfDeckGeo, drawbridgeOakMat, { outline: 0.018 });
  sDeck.position.set(0, -0.18, -2.24);
  southPivot.add(sDeck);
  for (const bx of [-2.1, 0, 2.1]) {
    const b = makeOutlinedMesh(beamGeo, drawbridgeOakMat, { outline: 0.016 });
    b.position.set(bx, -0.55, -2.25);
    southPivot.add(b);
  }
  for (const rx of [-2.68, 2.68]) {
    const r = makeOutlinedMesh(railGeo, drawbridgeOakMat, { outline: 0.015 });
    r.position.set(rx, 0.42, -2.25);
    southPivot.add(r);
  }

  drawbridgeGroup.add(northPivot, southPivot);
  group.add(drawbridgeGroup);

  // 5. Southern Boulevard Fort & Palisade Rampart (z = +19.5 .. +33.0)
  const blvdGroup = new THREE.Group();
  const mound = makeOutlinedMesh(new RoundedBoxGeometry(36.0, 5.4, 13.5, 2, 0.45), earthMat, { outline: 0.022 });
  mound.position.set(0, 1.9, 26.2);
  blvdGroup.add(mound);

  // Timber palisade wall along southern rim (z = +32.4, with angled flank wings)
  const postGeo = new THREE.CylinderGeometry(0.24, 0.28, 3.2, 8);
  const postMat = oakMat;
  const palisadeCount = 46;
  const palisadeInst = new THREE.InstancedMesh(postGeo, postMat, palisadeCount);
  palisadeInst.castShadow = true;
  palisadeInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < palisadeCount; i++) {
    const px = -16.2 + (i / (palisadeCount - 1)) * 32.4;
    dummy.position.set(px, BRIDGE_Y + 1.1 + ((i % 3) - 1) * 0.08, 32.5);
    dummy.rotation.set(0.06, (i % 5) * 0.3, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    palisadeInst.setMatrixAt(i, dummy.matrix);
  }
  palisadeInst.instanceMatrix.needsUpdate = true;
  blvdGroup.add(palisadeInst);

  // Angled defensive stakes jutting over outer ditch (z = 33.4), leaving a narrow breach around x = -0.3
  const stakeGeo = new THREE.ConeGeometry(0.11, 2.2, 6);
  const stakeCount = 36;
  const stakeInst = new THREE.InstancedMesh(stakeGeo, postMat, stakeCount);
  for (let i = 0; i < stakeCount; i++) {
    const sx = -15.5 + (i / (stakeCount - 1)) * 31.0;
    const breach = Math.abs(sx + 0.3) < 0.9 || Math.abs(sx + 3.8) < 0.7 || Math.abs(sx - 3.4) < 0.7;
    dummy.position.set(sx, BRIDGE_Y - 0.15, 33.4);
    dummy.rotation.set(0.95, 0, ((i % 3) - 1) * 0.08);
    dummy.scale.setScalar(breach ? 0.001 : 1);
    dummy.updateMatrix();
    stakeInst.setMatrixAt(i, dummy.matrix);
  }
  stakeInst.instanceMatrix.needsUpdate = true;
  blvdGroup.add(stakeInst);

  // Wooden firing step inside boulevard
  const stepWall = makeOutlinedMesh(new RoundedBoxGeometry(33.0, 1.1, 2.2, 2, 0.06), oakMat, { outline: 0.018 });
  stepWall.position.set(0, BRIDGE_Y + 0.55, 30.8);
  blvdGroup.add(stepWall);

  group.add(blvdGroup);

  function update(t) {
    // Improvised bridge planks slide & slam in S3 (35.5 .. 40.2s)
    const stSlide = smoothstep(35.2, 37.0, t);
    for (const st of stringers) {
      st.position.z = -17.0 * (1 - stSlide) + -8.0 * stSlide;
      st.visible = t >= 34.5;
    }
    for (const pl of plankItems) {
      const startT = 36.6 + pl.idx * 0.52;
      const p = easeOut(smoothstep(startT, startT + 0.65, t));
      pl.mesh.visible = t >= startT - 0.1;
      pl.mesh.position.z = -13.2 * (1 - p) + pl.targetZ * p;
      pl.mesh.position.y = BRIDGE_Y + 0.14 + Math.sin(p * Math.PI) * 0.55;
      pl.mesh.rotation.x = (1 - p) * -0.45;
    }

    // Torch flames flicker
    for (let i = 0; i < torchFlames.length; i++) {
      const fl = torchFlames[i];
      const f = 1.0 + 0.22 * Math.sin(t * 15.0 + i * 2.3);
      fl.scale.set(1, f, 1);
    }

    // Drawbridge charring & collapse in S7 (90..102s) — keep charred wood grain visible
    const charAmt = smoothstep(89.5, 96.0, t);
    drawbridgeOakMat.color.setHex(0xa88665).lerp(new THREE.Color(0x3a281d), charAmt);
    drawbridgeOakMat.emissiveIntensity = smoothstep(91.5, 96.2, t) * 0.22 * (1.0 - smoothstep(98.2, 101.5, t));

    const preCrack = smoothstep(96.0, 96.8, t);
    const collapse = easeIn(smoothstep(96.8, 98.7, t));
    const shake = preCrack * (1 - collapse) * Math.sin(t * 48) * 0.06;

    northPivot.rotation.x = preCrack * 0.08 + collapse * 1.28 + shake;
    northPivot.position.y = BRIDGE_Y - collapse * 2.2;
    southPivot.rotation.x = -(preCrack * 0.09 + collapse * 1.24 + shake);
    southPivot.position.y = BRIDGE_Y - collapse * 2.1;

    // Rooftop banner ripples & swaps to French White in S8 (102.2s+)
    const useFrench = t >= 102.0;
    const targetMap = useFrench ? tex.frenchBannerMap : tex.englishBannerMap;
    if (towerFlagMat.map !== targetMap) {
      towerFlagMat.map = targetMap;
      towerFlagMat.needsUpdate = true;
    }
    const rise = useFrench ? easeOut(smoothstep(102.2, 104.2, t)) : 1.0;
    towerFlagMesh.position.y = BRIDGE_Y + 18.8 + rise * 2.5;
    const attr = towerFlagGeo.attributes.position;
    for (let i = 0; i < attr.count; i++) {
      const bx = towerFlagBaseX[i * 3];
      const by = towerFlagBaseX[i * 3 + 1];
      const u = bx / 3.6;
      const wave = Math.sin(u * 5.2 - t * 6.5) * 0.28 * u;
      attr.setZ(i, wave);
      attr.setY(i, by - u * u * 0.14);
    }
    attr.needsUpdate = true;
    towerFlagGeo.computeVertexNormals();
  }

  return { group, update };
}
