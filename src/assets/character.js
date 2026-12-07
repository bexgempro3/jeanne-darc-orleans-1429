import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { clamp, easeIn, easeInOut, easeOut, lerp, mulberry32, PALETTE, smoothstep } from "../palette.js";
import { makeOutlinedMesh, makeToonMaterial } from "../toon.js";
import { BRIDGE_Y, groundY } from "../env/loire.js";

/**
 * Articulated Medieval Hero Builder (nested pelvis -> torso -> shoulder(abduct->flex) -> forearm -> hand).
 */
export function createJeanne(tex) {
  const root = new THREE.Group();
  root.name = "JeanneDArc";

  const steelMat = makeToonMaterial(tex, { map: tex.steelMap, color: PALETTE.steel });
  const blueMat = makeToonMaterial(tex, { color: PALETTE.frenchBlue });
  const skinMat = makeToonMaterial(tex, { color: PALETTE.skin });
  const hairMat = makeToonMaterial(tex, { color: PALETTE.hairDark });
  const goldMat = makeToonMaterial(tex, { color: PALETTE.gold });
  const oakMat = makeToonMaterial(tex, { map: tex.oakMap, color: 0xffffff });
  const bannerMat = makeToonMaterial(tex, {
    map: tex.frenchBannerMap,
    side: THREE.DoubleSide,
  });

  // Leg dimensions: pelvis at y = 0.88 above boot sole
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.88, 0);
  root.add(pelvis);

  const hipSkirt = makeOutlinedMesh(new THREE.CylinderGeometry(0.18, 0.27, 0.34, 12), blueMat, { outline: 0.015 });
  hipSkirt.position.y = -0.06;
  pelvis.add(hipSkirt);

  // Legs
  const makeLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.11, -0.04, 0);
    const thigh = makeOutlinedMesh(new THREE.CylinderGeometry(0.075, 0.062, 0.42, 10), steelMat, { outline: 0.014 });
    thigh.position.y = -0.21;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    const shin = makeOutlinedMesh(new THREE.CylinderGeometry(0.06, 0.048, 0.38, 10), steelMat, { outline: 0.014 });
    shin.position.y = -0.19;
    knee.add(shin);

    const boot = makeOutlinedMesh(new RoundedBoxGeometry(0.11, 0.09, 0.21, 2, 0.025), steelMat, { outline: 0.012 });
    boot.position.set(0, -0.39, 0.04);
    knee.add(boot);

    pelvis.add(hip);
    return { hip, knee };
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // Torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.08, 0);
  pelvis.add(torso);

  const cuirass = makeOutlinedMesh(new RoundedBoxGeometry(0.36, 0.46, 0.23, 2, 0.06), steelMat, { outline: 0.018 });
  cuirass.position.y = 0.24;
  torso.add(cuirass);

  // Surcoat tabard over chest & waist
  const surcoat = makeOutlinedMesh(new RoundedBoxGeometry(0.32, 0.42, 0.25, 2, 0.04), blueMat, { outline: 0.015 });
  surcoat.position.y = 0.16;
  torso.add(surcoat);

  // Belt & Sword scabbard at left hip
  const belt = makeOutlinedMesh(new THREE.CylinderGeometry(0.195, 0.195, 0.06, 14), goldMat, { outline: 0.01 });
  belt.position.y = 0.02;
  torso.add(belt);
  const scabbard = makeOutlinedMesh(new THREE.CylinderGeometry(0.022, 0.014, 0.78, 8), steelMat, { outline: 0.01 });
  scabbard.position.set(-0.22, -0.18, -0.05);
  scabbard.rotation.set(0.35, 0, 0.18);
  torso.add(scabbard);

  // Head & Pageboy Hair
  const neck = new THREE.Group();
  neck.position.set(0, 0.49, 0);
  torso.add(neck);

  const head = makeOutlinedMesh(new THREE.SphereGeometry(0.125, 16, 14), skinMat, { outline: 0.015 });
  head.position.y = 0.14;
  neck.add(head);

  // Subtle ink eyes & brows on front face (+Z)
  const inkMat = new THREE.MeshBasicMaterial({ color: PALETTE.ink });
  for (const ex of [-0.042, 0.042]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), inkMat);
    eye.position.set(ex, 0.145, 0.118);
    neck.add(eye);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.01), inkMat);
    brow.position.set(ex, 0.172, 0.118);
    brow.rotation.z = ex < 0 ? 0.12 : -0.12;
    neck.add(brow);
  }

  // Steel gorget collar around base of neck
  const gorget = makeOutlinedMesh(new THREE.CylinderGeometry(0.09, 0.14, 0.08, 12), steelMat, { outline: 0.012 });
  gorget.position.y = 0.02;
  neck.add(gorget);

  // Pageboy dark bob hair cap (tilted back slightly so eyes & face stay clear)
  const hairCap = makeOutlinedMesh(new THREE.SphereGeometry(0.136, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.60), hairMat, { outline: 0.014 });
  hairCap.position.set(0, 0.168, -0.015);
  hairCap.rotation.x = -0.34;
  neck.add(hairCap);
  const hairBack = makeOutlinedMesh(new THREE.CylinderGeometry(0.13, 0.145, 0.16, 12, 1, false, Math.PI * 0.25, Math.PI * 1.5), hairMat, { outline: 0.014 });
  hairBack.position.set(0, 0.07, -0.015);
  neck.add(hairBack);

  // Embedded Crossbow Bolt in shoulder (visible S4 hit -> S5)
  const embeddedBolt = new THREE.Group();
  const boltShaft = makeOutlinedMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.46, 6), oakMat, { outline: 0.008 });
  boltShaft.rotation.x = Math.PI * 0.5;
  embeddedBolt.add(boltShaft);
  const boltFletch = makeOutlinedMesh(new THREE.BoxGeometry(0.07, 0.01, 0.09), makeToonMaterial(tex, { color: PALETTE.englishRed }), { outline: 0.006 });
  boltFletch.position.z = 0.19;
  embeddedBolt.add(boltFletch);
  embeddedBolt.position.set(0.16, 0.43, 0.12);
  embeddedBolt.rotation.set(-0.35, -0.25, 0);
  embeddedBolt.visible = false;
  torso.add(embeddedBolt);

  // Arms (abduction Z then flexion X so raised arms stay natural)
  const makeArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.23, 0.43, 0);
    shoulder.rotation.order = "ZXY";

    const pauldron = makeOutlinedMesh(new THREE.SphereGeometry(0.095, 10, 10), steelMat, { outline: 0.013 });
    shoulder.add(pauldron);

    const upperArm = makeOutlinedMesh(new THREE.CylinderGeometry(0.056, 0.048, 0.28, 10), steelMat, { outline: 0.012 });
    upperArm.position.y = -0.14;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    shoulder.add(elbow);

    const forearm = makeOutlinedMesh(new THREE.CylinderGeometry(0.048, 0.04, 0.26, 10), steelMat, { outline: 0.012 });
    forearm.position.y = -0.13;
    elbow.add(forearm);

    const hand = new THREE.Group();
    hand.position.set(0, -0.27, 0);
    const gauntlet = makeOutlinedMesh(new THREE.SphereGeometry(0.048, 8, 8), steelMat, { outline: 0.01 });
    hand.add(gauntlet);
    elbow.add(hand);

    torso.add(shoulder);
    return { shoulder, elbow, hand };
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Tall Fleur-de-Lis Banner attached directly inside Right Hand Mount
  const bannerGroup = new THREE.Group();
  const pole = makeOutlinedMesh(new THREE.CylinderGeometry(0.022, 0.026, 2.75, 8), oakMat, { outline: 0.01 });
  pole.position.y = 0.72;
  bannerGroup.add(pole);

  const spearTip = makeOutlinedMesh(new THREE.ConeGeometry(0.045, 0.22, 6), goldMat, { outline: 0.008 });
  spearTip.position.y = 2.18;
  bannerGroup.add(spearTip);

  const flagGeo = new THREE.PlaneGeometry(1.15, 1.45, 10, 8);
  flagGeo.translate(0.58, 0, 0);
  const flagBase = new Float32Array(flagGeo.attributes.position.array);
  const flagMesh = new THREE.Mesh(flagGeo, bannerMat);
  flagMesh.position.set(0.02, 1.32, 0);
  flagMesh.castShadow = true;
  bannerGroup.add(flagMesh);

  armR.hand.add(bannerGroup);

  function update(t) {
    // Animate banner cloth deterministically
    const attr = flagGeo.attributes.position;
    for (let i = 0; i < attr.count; i++) {
      const bx = flagBase[i * 3];
      const by = flagBase[i * 3 + 1];
      const u = bx / 1.15;
      attr.setZ(i, Math.sin(u * 4.8 - t * 7.0) * 0.16 * u);
      attr.setY(i, by - u * u * 0.08);
    }
    attr.needsUpdate = true;
    flagGeo.computeVertexNormals();

    // Default breathing & stance
    const breath = Math.sin(t * 2.4) * 0.018;
    let x = 0, z = 44, yaw = Math.PI, customY = null;
    let walkPhase = 0, walkAmp = 0;
    let torsoPitch = 0, fallLean = 0;
    let armRAbd = 0.25, armRFlex = -0.55, elbowR = -0.6;
    let armLAbd = -0.18, armLFlex = -0.2, elbowL = -0.4;
    let bannerTilt = 0.2;
    let showBolt = false;
    let visible = true;

    if (t < 13.45) {
      // S1: Standing on southern rise overlooking Loire
      x = -4.2; z = 46.5; yaw = Math.PI;
      armRFlex = -0.85; elbowR = -0.35;
    } else if (t < 29.20) {
      // S2: Hero 3/4 portrait facing camera then turns toward Les Tourelles for ultimatum shot
      x = 2.5; z = 43.4;
      const turn = smoothstep(16.6, 17.85, t);
      yaw = lerp(0.55, Math.PI - 0.12, turn);
      const raise = smoothstep(13.8, 16.5, t);
      armRFlex = lerp(-0.85, -1.42, raise);
      elbowR = lerp(-0.55, -0.22, raise);
      armLFlex = lerp(-0.25, -0.78, smoothstep(17.4, 18.2, t));
      bannerTilt = lerp(0.10, 0.06, raise);
    } else if (t < 44.50) {
      // S3: Advancing onto bridge / south bank
      const u = smoothstep(30.0, 44.0, t);
      x = lerp(-1.2, 0.4, u);
      z = lerp(-16.5, -2.5, u);
      yaw = 0.05; // facing south (+Z) toward Les Tourelles
      walkPhase = t * 5.8;
      walkAmp = 0.48;
      armRFlex = -0.95; elbowR = -0.45;
      armLFlex = Math.sin(walkPhase) * 0.35;
    } else if (t < 59.10) {
      // S4: In ditch (44.5..49.8), raises ladder at z=35.8, climbs along ladder (-0.48 rad) to top, struck at 55.6s
      if (t < 49.8) {
        const u = smoothstep(45.0, 49.8, t);
        x = lerp(-1.8, -0.3, u);
        z = lerp(38.6, 36.0, u);
        yaw = Math.PI;
        walkPhase = t * 6.5;
        walkAmp = 0.55;
        armRFlex = -0.95;
      } else if (t < 52.0) {
        x = -0.3; z = 36.0; yaw = Math.PI;
        const push = smoothstep(49.8, 51.4, t);
        armLFlex = lerp(-0.3, -1.65, push);
        armRFlex = lerp(-0.85, -1.5, push);
        torsoPitch = -0.18 * push;
      } else if (t < 55.6) {
        const c = smoothstep(52.0, 55.6, t);
        const distUp = c * 2.95;
        x = -0.3;
        z = 35.6 - distUp * Math.sin(0.48) + 0.32;
        customY = 0.48 + distUp * Math.cos(0.48);
        yaw = Math.PI;
        walkPhase = t * 8.0;
        walkAmp = 0.65;
        torsoPitch = 0.14;
        armLFlex = -1.75 + Math.sin(walkPhase) * 0.25;
        armRFlex = -1.45 - Math.sin(walkPhase) * 0.15;
        elbowL = -0.7; elbowR = -0.5;
      } else {
        // Struck at t = 55.6s!
        const hit = easeOut(smoothstep(55.6, 56.6, t));
        const slip = easeIn(smoothstep(56.4, 59.0, t));
        const distUp = 2.95 * (1 - slip);
        x = -0.3;
        z = 35.6 - distUp * Math.sin(0.48) + 0.35 + slip * 0.6;
        customY = 0.48 + distUp * Math.cos(0.48);
        yaw = Math.PI;
        torsoPitch = lerp(0.14, -0.48, hit);
        armRFlex = lerp(-1.45, -0.4, hit);
        armLFlex = lerp(-1.75, -0.6, hit);
        showBolt = true;
      }
    } else if (t < 71.40) {
      // S5: Pulled back & kneeling in ditch/staging edge
      const pull = smoothstep(59.1, 62.5, t);
      x = lerp(-0.3, 2.2, pull);
      z = lerp(36.2, 41.5, pull);
      yaw = Math.PI + 0.55;
      fallLean = lerp(0.45, 0.15, pull);
      torsoPitch = 0.22;
      armRFlex = -0.45;
      armLFlex = -0.55;
      showBolt = t < 66.0;
      bannerTilt = 0.95; // banner lowered during despair beat
    } else if (t < 86.70) {
      // S6: Re-emerges! Banner rises high at 77.2s, charges forward at 80.4s
      const rise = easeOut(smoothstep(76.2, 78.8, t));
      const charge = smoothstep(79.5, 86.5, t);
      x = lerp(1.2, -0.6, charge);
      z = lerp(40.5, 29.0, charge);
      yaw = Math.PI;
      walkPhase = charge > 0.01 && charge < 0.99 ? t * 7.8 : 0;
      walkAmp = charge > 0.01 ? 0.62 : 0;
      armRFlex = lerp(-0.55, -2.05, rise);
      elbowR = lerp(-0.6, -0.12, rise);
      armLFlex = -0.6 + Math.sin(walkPhase) * 0.4;
      bannerTilt = lerp(0.85, 0.05, rise);
    } else if (t < 102.20) {
      // S7: Commanding from boulevard rim overseeing bridge collapse
      x = -4.2; z = 24.5; yaw = Math.PI;
      armRFlex = -1.75; elbowR = -0.18;
      bannerTilt = 0.12;
    } else {
      // S8: Standing victorious atop Les Tourelles terrace
      x = -1.4; z = 7.5; yaw = 0.2;
      armRFlex = -1.55; elbowR = -0.22;
      bannerTilt = 0.1;
    }

    root.visible = visible;
    const baseGround = customY !== null ? customY : groundY(x, z, t >= 39.5 ? 1 : 0);
    const bob = Math.abs(Math.sin(walkPhase)) * 0.06 * (walkAmp > 0 && customY === null ? 1 : 0);
    root.position.set(x, baseGround + bob - fallLean * 0.28, z);
    root.rotation.set(0, yaw, 0);

    pelvis.rotation.x = fallLean;
    torso.rotation.x = torsoPitch + breath;
    legL.hip.rotation.x = Math.sin(walkPhase) * walkAmp;
    legR.hip.rotation.x = -Math.sin(walkPhase) * walkAmp;
    legL.knee.rotation.x = Math.max(0, -Math.sin(walkPhase) * walkAmp * 0.9) + fallLean * 0.6;
    legR.knee.rotation.x = Math.max(0, Math.sin(walkPhase) * walkAmp * 0.9) + fallLean * 0.6;

    armR.shoulder.rotation.set(armRFlex, 0, armRAbd);
    armR.elbow.rotation.x = elbowR;
    armL.shoulder.rotation.set(armLFlex, 0, armLAbd);
    armL.elbow.rotation.x = elbowL;
    bannerGroup.rotation.x = bannerTilt;
    embeddedBolt.visible = showBolt;
  }

  return { group: root, update };
}

/**
 * Hero antagonist William Glasdale on parapet / collapsing drawbridge in S2 & S7.
 */
export function createGlasdale(tex) {
  const root = new THREE.Group();
  root.name = "WilliamGlasdale";

  const darkSteel = makeToonMaterial(tex, { map: tex.steelMap, color: 0x626b78 });
  const redCloak = makeToonMaterial(tex, { color: PALETTE.englishRed });
  const goldMat = makeToonMaterial(tex, { color: PALETTE.gold });

  const body = makeOutlinedMesh(new RoundedBoxGeometry(0.46, 0.66, 0.3, 2, 0.07), darkSteel, { outline: 0.018 });
  body.position.y = 1.15;
  root.add(body);

  const cloak = makeOutlinedMesh(new THREE.CylinderGeometry(0.18, 0.36, 0.88, 10, 1, false, Math.PI * 0.2, Math.PI * 1.6), redCloak, { outline: 0.016 });
  cloak.position.set(0, 1.0, 0.04);
  root.add(cloak);

  const helm = makeOutlinedMesh(new THREE.SphereGeometry(0.16, 12, 12), darkSteel, { outline: 0.015 });
  helm.position.y = 1.66;
  root.add(helm);

  const plume = makeOutlinedMesh(new THREE.ConeGeometry(0.06, 0.32, 7), redCloak, { outline: 0.01 });
  plume.position.set(0, 1.88, 0.05);
  plume.rotation.x = 0.4;
  root.add(plume);

  const legL = makeOutlinedMesh(new THREE.CylinderGeometry(0.09, 0.065, 0.82, 8), darkSteel, { outline: 0.014 });
  legL.position.set(-0.13, 0.42, 0);
  const legR = legL.clone();
  legR.position.x = 0.13;
  root.add(legL, legR);

  const armR = makeOutlinedMesh(new THREE.CylinderGeometry(0.06, 0.05, 0.56, 8), darkSteel, { outline: 0.012 });
  armR.position.set(0.28, 1.24, 0.08);
  armR.rotation.x = -0.6;
  const sword = makeOutlinedMesh(new THREE.BoxGeometry(0.04, 0.95, 0.08), goldMat, { outline: 0.008 });
  sword.position.set(0.28, 1.56, -0.18);
  sword.rotation.x = -0.9;
  root.add(armR, sword);

  function update(t) {
    if (t < 29.5) {
      // S2 mocking gesture on boulevard palisade
      root.visible = true;
      root.position.set(0.2, BRIDGE_Y, 31.8);
      root.rotation.set(0, 0, 0);
      armR.rotation.x = -0.7 + Math.sin(t * 7.0) * 0.25;
    } else if (t >= 87.0 && t < 101.8) {
      // S7 retreating across collapsing drawbridge!
      root.visible = true;
      const run = smoothstep(91.5, 96.4, t);
      const fall = easeIn(smoothstep(96.6, 98.8, t));
      const z = lerp(19.0, 15.2, run);
      const y = lerp(BRIDGE_Y, -0.6, fall);
      root.position.set(0.3, y, z);
      root.rotation.set(fall * 1.45, Math.PI + fall * 0.6, fall * 0.7);
      armR.rotation.x = -1.4 - Math.sin(t * 14) * 0.5;
    } else {
      root.visible = false;
    }
  }

  return { group: root, update };
}

/**
 * Instanced battalions of French & English soldiers with kettle-hat helmets,
 * armored limbs, split booted legs, shields, and spears grounded to terrain/bridge.
 */
export function createBattalions(tex) {
  const group = new THREE.Group();
  group.name = "SoldierBattalions";

  const frCount = 34;
  const enCount = 22;

  const prep = (g) => g.toNonIndexed();
  const bodyCore = prep(new THREE.CylinderGeometry(0.18, 0.23, 0.74, 10)).translate(0, 1.06, 0);
  const pauldronL = prep(new THREE.SphereGeometry(0.09, 8, 6)).translate(-0.22, 1.35, 0);
  const pauldronR = prep(new THREE.SphereGeometry(0.09, 8, 6)).translate(0.22, 1.35, 0);
  const armL = prep(new THREE.CylinderGeometry(0.055, 0.045, 0.48, 7)).translate(-0.24, 1.10, 0.06);
  const armR = prep(new THREE.CylinderGeometry(0.055, 0.045, 0.48, 7)).translate(0.24, 1.10, 0.06);
  const torsoGeo = mergeGeometries([bodyCore, pauldronL, pauldronR, armL, armR]);

  const dome = prep(new THREE.SphereGeometry(0.145, 10, 8)).translate(0, 1.58, 0);
  const brim = prep(new THREE.CylinderGeometry(0.16, 0.25, 0.06, 12)).translate(0, 1.63, 0);
  const crest = prep(new THREE.ConeGeometry(0.135, 0.14, 10)).translate(0, 1.72, 0);
  const headGeo = mergeGeometries([dome, brim, crest]);

  const legL = prep(new THREE.CylinderGeometry(0.065, 0.05, 0.68, 7)).translate(-0.10, 0.36, 0);
  const legR = prep(new THREE.CylinderGeometry(0.065, 0.05, 0.68, 7)).translate(0.10, 0.36, 0);
  const bootL = prep(new THREE.BoxGeometry(0.10, 0.08, 0.19)).translate(-0.10, 0.04, 0.04);
  const bootR = prep(new THREE.BoxGeometry(0.10, 0.08, 0.19)).translate(0.10, 0.04, 0.04);
  const legsGeo = mergeGeometries([legL, legR, bootL, bootR]);

  const shieldGeo = new RoundedBoxGeometry(0.44, 0.66, 0.06, 2, 0.02);
  shieldGeo.translate(-0.27, 1.06, 0.18);

  const spearShaft = prep(new THREE.CylinderGeometry(0.02, 0.024, 2.35, 6)).translate(0.27, 1.45, 0.14);
  const spearTip = prep(new THREE.ConeGeometry(0.045, 0.22, 5)).translate(0.27, 2.72, 0.14);
  const spearGeo = mergeGeometries([spearShaft, spearTip]);

  const frBodyMat = makeToonMaterial(tex, { color: PALETTE.frenchBlue });
  const enBodyMat = makeToonMaterial(tex, { color: PALETTE.englishRed });
  const steelMat = makeToonMaterial(tex, { map: tex.steelMap, color: PALETTE.steel });
  const shieldMat = makeToonMaterial(tex, { map: tex.oakMap, color: 0xffffff });
  const spearMat = makeToonMaterial(tex, { map: tex.oakMap, color: 0x9b8468 });

  const frBody = new THREE.InstancedMesh(torsoGeo, frBodyMat, frCount);
  const frHead = new THREE.InstancedMesh(headGeo, steelMat, frCount);
  const frLegs = new THREE.InstancedMesh(legsGeo, steelMat, frCount);
  const frShield = new THREE.InstancedMesh(shieldGeo, shieldMat, frCount);
  const frSpear = new THREE.InstancedMesh(spearGeo, spearMat, frCount);
  frBody.castShadow = frHead.castShadow = frLegs.castShadow = true;

  const enBody = new THREE.InstancedMesh(torsoGeo, enBodyMat, enCount);
  const enHead = new THREE.InstancedMesh(headGeo, steelMat, enCount);
  const enLegs = new THREE.InstancedMesh(legsGeo, steelMat, enCount);
  const enSpear = new THREE.InstancedMesh(spearGeo, spearMat, enCount);
  enBody.castShadow = enHead.castShadow = enLegs.castShadow = true;

  group.add(frBody, frHead, frLegs, frShield, frSpear, enBody, enHead, enLegs, enSpear);

  const rng = mulberry32(7755);
  const frSeeds = Array.from({ length: frCount }, (_, i) => ({
    laneX: -2.4 + (i % 6) * 0.95 + (rng() - 0.5) * 0.35,
    rankZ: Math.floor(i / 6) * 2.2 + rng() * 0.6,
    phase: rng() * Math.PI * 2,
    speed: 0.9 + rng() * 0.25,
  }));
  const enSeeds = Array.from({ length: enCount }, (_, i) => ({
    x: -13.0 + (i % 11) * 2.6 + (rng() - 0.5) * 0.4,
    z: i < 11 ? 31.4 : 21.5 + (i % 5) * 1.4,
    phase: rng() * Math.PI * 2,
    faller: i >= 14, // 8 defenders on the drawbridge in S7!
  }));

  const dummy = new THREE.Object3D();

  function update(t) {
    // Update French battalion positions by shot phase
    for (let i = 0; i < frCount; i++) {
      const s = frSeeds[i];
      let x = s.laneX;
      let z = 46 + s.rankZ;
      let yaw = Math.PI;
      let bob = 0;

      if (t < 29.2) {
        // Keep French staging ranks to the left (-X) and behind Jeanne so S2 hero portrait stays completely unobstructed
        x = -5.5 + s.laneX * 1.4;
        z = 44.5 + s.rankZ * 1.4;
        bob = Math.abs(Math.sin(t * 2 + s.phase)) * 0.02;
      } else if (t < 44.5) {
        // S3 crossing Loire bridge once planks drop
        const march = smoothstep(32.0, 44.2, t);
        x = clamp(s.laneX * 0.95, -2.6, 2.6);
        z = lerp(-26.0 - s.rankZ * 1.4, -3.5 - s.rankZ * 0.8, march);
        yaw = 0;
        bob = Math.abs(Math.sin(t * 6.5 + s.phase)) * 0.05;
      } else if (t < 59.1) {
        // S4 storming ditch in front of boulevard
        const rush = smoothstep(44.5, 51.0, t);
        x = s.laneX * 3.1;
        z = lerp(43.0 + s.rankZ, 35.0 + (s.rankZ % 3.5), rush);
        yaw = Math.PI;
        bob = Math.abs(Math.sin(t * 7.2 + s.phase)) * 0.05;
      } else if (t < 71.4) {
        // S5 pulling back in doubt
        const retreat = smoothstep(60.0, 69.0, t);
        x = s.laneX * 3.1;
        z = lerp(35.5 + (s.rankZ % 3.5), 44.0 + s.rankZ, retreat);
        yaw = retreat < 0.8 ? 0 : Math.PI;
        bob = Math.abs(Math.sin(t * 4.5 + s.phase)) * 0.03;
      } else if (t < 86.7) {
        // S6 surging back over ditch onto boulevard
        const surge = smoothstep(79.5, 86.5, t);
        x = s.laneX * 2.5;
        z = lerp(43.0 + s.rankZ * 0.9, 27.5 + (s.rankZ % 4.0), surge);
        yaw = Math.PI;
        bob = Math.abs(Math.sin(t * 8.2 + s.phase)) * 0.06;
      } else if (t < 102.2) {
        // S7 pressing onto boulevard rim watching bridge fall
        x = s.laneX * 2.2;
        z = 21.8 + (s.rankZ % 5.0);
        yaw = Math.PI;
      } else {
        // S8 holding Les Tourelles & bridge in victory
        x = s.laneX * 1.3;
        z = 7.0 - (s.rankZ % 8.0);
        yaw = 0;
      }

      const gy = groundY(x, z, t >= 39.5 ? 1 : 0);
      dummy.position.set(x, gy + bob, z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      frBody.setMatrixAt(i, dummy.matrix);
      frHead.setMatrixAt(i, dummy.matrix);
      frLegs.setMatrixAt(i, dummy.matrix);
      frShield.setMatrixAt(i, dummy.matrix);
      frSpear.setMatrixAt(i, dummy.matrix);
    }
    frBody.instanceMatrix.needsUpdate = true;
    frHead.instanceMatrix.needsUpdate = true;
    frLegs.instanceMatrix.needsUpdate = true;
    frShield.instanceMatrix.needsUpdate = true;
    frSpear.instanceMatrix.needsUpdate = true;

    // Update English defenders
    for (let i = 0; i < enCount; i++) {
      const e = enSeeds[i];
      let x = e.x;
      let z = e.z;
      let y = groundY(x, z, 1);
      let rx = 0, ry = 0, rz = 0;
      let sc = 1;

      if (t >= 80.5 && t < 102.2) {
        // S6-S7 panic retreat toward drawbridge & main tower
        const panic = smoothstep(82.0, 95.5, t);
        if (e.faller) {
          x = lerp(e.x * 0.25, ((i % 4) - 1.5) * 1.2, panic);
          z = lerp(24.0, 14.5 + (i % 3) * 1.4, panic);
          const fall = easeIn(smoothstep(96.6 + (i % 3) * 0.15, 98.8 + (i % 3) * 0.15, t));
          y = lerp(BRIDGE_Y, -0.8, fall);
          rx = fall * 1.5;
          rz = fall * ((i % 2 === 0 ? 1 : -1) * 0.9);
          ry = Math.PI;
        } else {
          // Funnel retreating defenders onto drawbridge corridor (|x| <= 2.2) before spreading on Les Tourelles pier
          const midZ = lerp(e.z, 6.5 + (i % 4), panic);
          const onBridge = midZ > 10.5 && midZ < 20.5;
          const targetX = onBridge ? clamp(e.x * 0.16, -2.1, 2.1) : (i % 5 - 2) * 1.1;
          x = lerp(e.x, targetX, onBridge ? Math.min(1.0, panic * 1.6) : panic * 0.7);
          z = midZ;
          ry = Math.PI;
          y = groundY(x, z, 1);
        }
      } else if (t >= 102.2) {
        // S8 English garrison defeated / withdrawing far north
        if (e.faller) {
          sc = 0.001;
        } else {
          x = (i - 10) * 3.8;
          z = -56 - smoothstep(105.5, 118.0, t) * 28;
          y = groundY(x, z, 1);
          ry = Math.PI;
        }
      }

      dummy.position.set(x, y, z);
      dummy.rotation.set(rx, ry, rz);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      enBody.setMatrixAt(i, dummy.matrix);
      enHead.setMatrixAt(i, dummy.matrix);
      enLegs.setMatrixAt(i, dummy.matrix);
      enSpear.setMatrixAt(i, dummy.matrix);
    }
    enBody.instanceMatrix.needsUpdate = true;
    enHead.instanceMatrix.needsUpdate = true;
    enLegs.instanceMatrix.needsUpdate = true;
    enSpear.instanceMatrix.needsUpdate = true;
  }

  return { group, update };
}
