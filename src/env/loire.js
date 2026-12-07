import * as THREE from "three";
import { mulberry32, PALETTE, smoothstep } from "../palette.js";
import { makeOutlinedMesh, makeToonMaterial } from "../toon.js";

export const WATER_Y = 0.0;
export const BRIDGE_Y = 4.6;

/**
 * Single parametric surface height function used by all props, characters,
 * camp tents, and camera clearance clamps so nothing floats or sinks.
 */
export function groundY(x, z, plankReady = 1) {
  // Stone Loire bridge & Les Tourelles deck corridor
  if (Math.abs(x) <= 3.4) {
    if (z >= -44 && z <= -12) return BRIDGE_Y;
    if (z > -12 && z < -4 && plankReady > 0.5) return BRIDGE_Y + 0.04;
    if (z >= 11 && z <= 20) return BRIDGE_Y;
  }
  // Les Tourelles stone pier platform
  if (Math.abs(x) <= 8.5 && z >= -4 && z <= 11) {
    return BRIDGE_Y;
  }
  // Boulevard earthen fort plateau
  if (Math.abs(x) <= 18 && z >= 19.5 && z <= 33.0) {
    return BRIDGE_Y;
  }
  // Boulevard sloped flanks
  if (Math.abs(x) > 18 && Math.abs(x) <= 24 && z >= 20 && z <= 33) {
    const t = smoothstep(24, 18, Math.abs(x));
    return 1.2 + t * (BRIDGE_Y - 1.2);
  }
  // Defensive ditch (fosse) on south side of boulevard
  if (z > 33.0 && z <= 40.0) {
    const u = smoothstep(33.0, 35.5, z);
    const v = smoothstep(38.0, 40.5, z);
    const edgeDrop = Math.abs(x) <= 20 ? BRIDGE_Y : 1.6;
    return edgeDrop * (1 - u) + 0.38 * u * (1 - v) + 1.65 * v;
  }
  // Southern staging bank
  if (z > 40.0) {
    return 1.65 + smoothstep(40.0, 66.0, z) * 1.35 + Math.sin(x * 0.07) * 0.18;
  }
  // North bank (Orleans city side)
  if (z <= -41.0) {
    return 2.6 + smoothstep(-42.0, -56.0, z) * 0.6;
  }
  // Artillery island (Ile aux Toiles)
  const dx = x + 26;
  const dz = z + 11;
  const dist = Math.hypot(dx, dz);
  if (dist < 11.5) {
    return -0.6 + smoothstep(11.5, 6.5, dist) * 2.05;
  }
  return -2.2;
}

export function createLoireEnvironment(tex) {
  const group = new THREE.Group();
  group.name = "LoireEnvironment";

  // 1. Atmospheric Cel Sky Dome
  const skyUniforms = {
    uZenith: { value: new THREE.Color(0x2a364b) },
    uHorizon: { value: new THREE.Color(0x97a8bc) },
    uSunColor: { value: new THREE.Color(0xffe4bc) },
    uSunDir: { value: new THREE.Vector3(0.6, 0.35, 0.7).normalize() },
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;
      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y * 1.45 + 0.08, 0.0, 1.0);
        // Subtle cel-like gradient bands blended softly
        float band = mix(h, floor(h * 12.0) / 12.0, 0.22);
        vec3 col = mix(uHorizon, uZenith, pow(band, 0.68));
        float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 14.0) * 0.42;
        float disc = smoothstep(0.9965, 0.9985, sunAmt);
        col = mix(col, uSunColor * 1.35, disc * 0.85);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(215, 32, 20), skyMat);
  skyDome.frustumCulled = false;
  group.add(skyDome);

  // 2. Stylized Cel Loire River Shader
  const waterUniforms = {
    uTime: { value: 0 },
    uWaterDeep: { value: new THREE.Color(PALETTE.waterDeep) },
    uWaterHi: { value: new THREE.Color(PALETTE.waterHighlight) },
    uFogColor: { value: new THREE.Color(0x7f8fa3) },
    uFogDensity: { value: 0.0085 },
    uFirePos: { value: new THREE.Vector3(-4, 0.6, 15.5) },
    uFireIntensity: { value: 0.0 },
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      void main() {
        vec3 p = position;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        wp.y += sin(wp.x * 0.35 + uTime * 1.8) * 0.045 + cos(wp.z * 0.45 - uTime * 1.3) * 0.035;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uWaterDeep;
      uniform vec3 uWaterHi;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec3 uFirePos;
      uniform float uFireIntensity;
      varying vec3 vWorldPos;

      void main() {
        vec2 uv = vWorldPos.xz;
        // Downstream river flow bands (+X direction)
        float w1 = sin(uv.x * 0.42 - uTime * 2.1 + sin(uv.y * 0.55) * 1.4);
        float w2 = cos(uv.y * 0.72 + uv.x * 0.25 - uTime * 1.4);
        float ripple = (w1 + w2) * 0.5;
        float band = step(0.32, ripple) * 0.65 + step(0.68, ripple) * 0.35;

        // Pier / bank wake highlights
        float pierMask = smoothstep(5.5, 2.2, abs(vWorldPos.x)) * smoothstep(20.0, -40.0, vWorldPos.z);
        float shoreWake = step(0.45, sin(vWorldPos.z * 2.2 - uTime * 2.5)) * (pierMask * 0.35);

        vec3 col = mix(uWaterDeep, uWaterHi, clamp(band * 0.42 + shoreWake, 0.0, 1.0));

        // Dynamic fire reflection pool on river surface
        float dFire = length(vWorldPos.xz - uFirePos.xz);
        float refWave = 0.7 + 0.3 * sin(uv.x * 1.5 - uTime * 5.0 + uv.y * 2.4);
        float glow = exp(-dFire * 0.14) * uFireIntensity * refWave;
        col += vec3(1.15, 0.52, 0.14) * step(0.16, glow) * clamp(glow * 1.4, 0.0, 1.35);

        // Exponential squared fog matching scene.fog
        float dist = length(cameraPosition - vWorldPos);
        float fogF = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        col = mix(col, uFogColor, clamp(fogF, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(340, 110, 128, 48), waterMat);
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, WATER_Y, -8);
  river.receiveShadow = false;
  group.add(river);

  // 3. Southern Bank, Ditch & Artillery Island Terrain
  const earthTex = tex.earthMap.clone();
  earthTex.repeat.set(16, 10);
  earthTex.needsUpdate = true;
  const earthMat = makeToonMaterial(tex, { map: earthTex, color: 0x8b7e65 });
  const grassMat = makeToonMaterial(tex, { map: earthTex, color: PALETTE.grass });
  const stoneQuayMat = makeToonMaterial(tex, { map: tex.ashlarMap, bumpMap: tex.ashlarBump, color: PALETTE.limestoneDark });

  // Southern staging terrain mesh sculpted directly from groundY
  const southGeo = new THREE.PlaneGeometry(240, 82, 80, 32);
  southGeo.rotateX(-Math.PI / 2);
  const sPos = southGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const z = sPos.getZ(i) + 60; // spans z = +19 .. +101
    sPos.setZ(i, z);
    sPos.setY(i, groundY(x, z, 1) - 0.02);
  }
  southGeo.computeVertexNormals();
  const southGround = new THREE.Mesh(southGeo, earthMat);
  southGround.receiveShadow = true;
  group.add(southGround);

  // Southern ditch water strip (fosse at z = 34..39)
  const ditchWater = new THREE.Mesh(new THREE.PlaneGeometry(60, 7.5), waterMat);
  ditchWater.rotation.x = -Math.PI / 2;
  ditchWater.position.set(0, 0.48, 36.6);
  group.add(ditchWater);

  // Artillery Island (Ile aux Toiles) at (-26, -11)
  const islandGeo = new THREE.CylinderGeometry(7.2, 11.5, 3.4, 24);
  const island = makeOutlinedMesh(islandGeo, grassMat, { outline: 0.02, castShadow: false, receiveShadow: true });
  island.position.set(-26, -0.25, -11);
  group.add(island);

  // 4. North Bank (Orleans Quay & Medieval Skyline Silhouette)
  const northBank = new THREE.Mesh(new THREE.BoxGeometry(260, 5.2, 80), earthMat);
  northBank.position.set(0, 0.0, -81);
  northBank.receiveShadow = true;
  group.add(northBank);

  const quayWall = makeOutlinedMesh(new THREE.BoxGeometry(240, 3.8, 2.2), stoneQuayMat, { outline: 0.02 });
  quayWall.position.set(0, 0.9, -42.1);
  group.add(quayWall);

  // Distant Orleans Cathedral & City Gables
  const cityGroup = new THREE.Group();
  const cityStone = makeToonMaterial(tex, { color: 0x6f685d });
  const cityRoof = makeToonMaterial(tex, { color: PALETTE.slateRoof });
  const windowGlow = makeToonMaterial(tex, { color: 0xffc978, emissive: 0xffa644, emissiveIntensity: 0.65 });
  const rngCity = mulberry32(14290);

  for (let i = 0; i < 26; i++) {
    const bx = -76 + i * 6.1 + (rngCity() - 0.5) * 2.0;
    if (Math.abs(bx) < 6.5) continue; // keep bridge approach open
    const bz = -48 - rngCity() * 14;
    const bw = 4.2 + rngCity() * 3.4;
    const bh = 5.5 + rngCity() * 6.5;
    const bd = 4.5 + rngCity() * 3.5;
    const baseY = 2.6;
    const house = makeOutlinedMesh(new THREE.BoxGeometry(bw, bh, bd), cityStone, { outline: 0.018, castShadow: false });
    house.position.set(bx, baseY + bh * 0.5, bz);
    cityGroup.add(house);

    const roof = makeOutlinedMesh(new THREE.ConeGeometry(bw * 0.78, 3.4 + rngCity() * 1.8, 4), cityRoof, { outline: 0.018, castShadow: false });
    roof.rotation.y = Math.PI * 0.25;
    roof.position.set(bx, baseY + bh + (3.4 + 0.9) * 0.5 - 0.3, bz);
    cityGroup.add(roof);

    if (rngCity() > 0.45) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.9), windowGlow);
      win.position.set(bx + (rngCity() - 0.5) * bw * 0.35, baseY + bh * 0.65, bz + bd * 0.5 + 0.03);
      cityGroup.add(win);
    }
  }

  // Sainte-Croix Cathedral twin spires silhouette in far Orleans background
  for (const sx of [-16, -9]) {
    const tower = makeOutlinedMesh(new THREE.BoxGeometry(4.6, 22, 4.6), cityStone, { outline: 0.02, castShadow: false });
    tower.position.set(sx, 13.5, -68);
    cityGroup.add(tower);
    const spire = makeOutlinedMesh(new THREE.ConeGeometry(2.8, 12, 6), cityRoof, { outline: 0.02, castShadow: false });
    spire.position.set(sx, 30.2, -68);
    cityGroup.add(spire);
  }
  const nave = makeOutlinedMesh(new THREE.BoxGeometry(16, 13, 18), cityStone, { outline: 0.02, castShadow: false });
  nave.position.set(-12.5, 9, -71);
  cityGroup.add(nave);
  group.add(cityGroup);

  // 5. Distant English Siege Camps on Northern/Western Rise (pack down in S8)
  const tentCount = 22;
  const tentGeo = new THREE.ConeGeometry(2.1, 3.3, 6);
  tentGeo.translate(0, 1.65, 0);
  const tentMat = makeToonMaterial(tex, { map: tex.englishBannerMap, color: 0xffffff });
  const campTents = new THREE.InstancedMesh(tentGeo, tentMat, tentCount);
  campTents.castShadow = true;
  const tentData = [];
  const rngCamp = mulberry32(429);
  for (let i = 0; i < tentCount; i++) {
    const side = i < 11 ? -1 : 1;
    const tx = side * (22 + (i % 11) * 4.5 + (rngCamp() - 0.5) * 2.5);
    const tz = -52 - rngCamp() * 20;
    const ty = groundY(tx, tz, 1);
    const sc = 0.85 + rngCamp() * 0.45;
    tentData.push({ x: tx, y: ty, z: tz, sc, rot: rngCamp() * Math.PI * 2, delay: rngCamp() * 2.5 });
  }
  group.add(campTents);

  // 6. Riverside Trees & Bushes along far banks (InstancedMesh)
  const treeCount = 34;
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.35, 3.2, 6);
  trunkGeo.translate(0, 1.6, 0);
  const crownGeo = new THREE.DodecahedronGeometry(1.9, 1);
  crownGeo.translate(0, 4.1, 0);
  const trunkMat = makeToonMaterial(tex, { color: PALETTE.oak });
  const crownMat = makeToonMaterial(tex, { color: 0x3f4e31 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
  trunks.castShadow = true;
  crowns.castShadow = true;

  const rngTree = mulberry32(705);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < treeCount; i++) {
    const tx = (i % 2 === 0 ? -1 : 1) * (25 + rngTree() * 58);
    const tz = 44 + rngTree() * 34;
    const ty = groundY(tx, tz, 1);
    const s = 0.8 + rngTree() * 0.7;
    dummy.position.set(tx, ty - 0.1, tz);
    dummy.rotation.set(0, rngTree() * Math.PI * 2, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    crowns.setMatrixAt(i, dummy.matrix);
  }
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  group.add(trunks, crowns);

  function update(t, firePos, fireIntensity) {
    waterUniforms.uTime.value = t;
    if (firePos) waterUniforms.uFirePos.value.copy(firePos);
    waterUniforms.uFireIntensity.value = fireIntensity;

    // Pack down English tents at dawn of May 8 (t = 105..116)
    for (let i = 0; i < tentCount; i++) {
      const td = tentData[i];
      const pack = smoothstep(105.5 + td.delay, 111.5 + td.delay, t);
      const sy = Math.max(0.05, 1.0 - pack * 0.95);
      const sxz = 1.0 - pack * 0.6;
      dummy.position.set(td.x, td.y - 0.05, td.z);
      dummy.rotation.set(0, td.rot, 0);
      dummy.scale.set(td.sc * sxz, td.sc * sy, td.sc * sxz);
      dummy.updateMatrix();
      campTents.setMatrixAt(i, dummy.matrix);
    }
    campTents.instanceMatrix.needsUpdate = true;
  }

  return { group, skyUniforms, waterUniforms, update };
}
