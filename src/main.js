import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

import { PALETTE, sampleSkyPhase } from "./palette.js";
import { createTextures } from "./textures.js";
import { createLoireEnvironment } from "./env/loire.js";
import { createLesTourelles } from "./env/tourelles.js";
import { createBattalions, createGlasdale, createJeanne } from "./assets/character.js";
import { createSiegeProps } from "./assets/props.js";
import { createHud, parseVtt } from "./hud.js";
import { DUR, EV, updateCamera } from "./timeline.js";

const W = 1280;
const H = 720;

const glCanvas = document.getElementById("gl");
const hudCanvas = document.getElementById("hud");
glCanvas.width = hudCanvas.width = W;
glCanvas.height = hudCanvas.height = H;

const renderer = new THREE.WebGLRenderer({
  canvas: glCanvas,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x7f8fa3, 0.0085);

const camera = new THREE.PerspectiveCamera(40, W / H, 0.25, 260);

// Key Sun + Hemisphere Fill + Fire-Barge Point Light
const sunLight = new THREE.DirectionalLight(0xffe4bc, 2.1);
sunLight.position.set(36, 48, 32);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.025;
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 140;
sunLight.shadow.camera.left = -45;
sunLight.shadow.camera.right = 45;
sunLight.shadow.camera.top = 45;
sunLight.shadow.camera.bottom = -45;
sunLight.target.position.set(0, 4, 14);
scene.add(sunLight, sunLight.target);

const hemiLight = new THREE.HemisphereLight(0x9eb8d6, 0x3b352d, 1.25);
scene.add(hemiLight);

const fillLight = new THREE.DirectionalLight(0xaac4e8, 0.72);
fillLight.position.set(-40, 28, -36);
scene.add(fillLight);

const fireLight = new THREE.PointLight(0xffaa44, 0.0, 26, 1.5);
scene.add(fireLight);

// Atomic WebGL HUD overlay scene (avoids dual-canvas compositor stale-buffer artifacts)
const hudTexture = new THREE.CanvasTexture(hudCanvas);
hudTexture.colorSpace = THREE.SRGBColorSpace;
hudTexture.minFilter = THREE.LinearFilter;
hudTexture.magFilter = THREE.LinearFilter;
const hudScene = new THREE.Scene();
const hudCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const hudQuad = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.MeshBasicMaterial({
    map: hudTexture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
);
hudScene.add(hudQuad);

// Build procedural textures & scene modules
const textures = createTextures();
const loire = createLoireEnvironment(textures);
const tourelles = createLesTourelles(textures);
const jeanne = createJeanne(textures);
const glasdale = createGlasdale(textures);
const battalions = createBattalions(textures);
const props = createSiegeProps(textures);

scene.add(
  loire.group,
  tourelles.group,
  jeanne.group,
  glasdale.group,
  battalions.group,
  props.group
);

// Post-processing pipeline (HDR MSAA -> GTAO -> Selective Bloom -> OutputPass)
const msaaTarget = new THREE.WebGLRenderTarget(W, H, {
  type: THREE.HalfFloatType,
  samples: 4,
});
const composer = new EffectComposer(renderer, msaaTarget);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const gtaoPass = new GTAOPass(scene, camera, W, H);
gtaoPass.output = GTAOPass.OUTPUT.Default;
gtaoPass.updateGtaoMaterial({
  radius: 0.65,
  distanceExponent: 1.4,
  thickness: 1.4,
  samples: 8,
});
gtaoPass.blendIntensity = 0.62;
composer.addPass(gtaoPass);

const bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0.24, 0.45, 1.05);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Pre-allocated sky color state
const skyState = {
  zenith: new THREE.Color(),
  horizon: new THREE.Color(),
  fog: new THREE.Color(),
  sunColor: new THREE.Color(),
  hemiSky: new THREE.Color(),
  hemiGround: new THREE.Color(),
  sunIntensity: 2.1,
  fogDensity: 0.0085,
  _tmp: new THREE.Color(),
};

let hud = null;

window.DUR = DUR;
window.EV = EV;

window.render = function render(t) {
  const sec = Math.max(0, Math.min(DUR, Number(t) || 0));

  // 1. Atmospheric lighting & sky phase
  sampleSkyPhase(sec, skyState);
  loire.skyUniforms.uZenith.value.copy(skyState.zenith);
  loire.skyUniforms.uHorizon.value.copy(skyState.horizon);
  loire.skyUniforms.uSunColor.value.copy(skyState.sunColor);
  loire.waterUniforms.uFogColor.value.copy(skyState.fog);
  loire.waterUniforms.uFogDensity.value = skyState.fogDensity;
  scene.fog.color.copy(skyState.fog);
  scene.fog.density = skyState.fogDensity;

  sunLight.color.copy(skyState.sunColor);
  sunLight.intensity = skyState.sunIntensity;
  const sunAng = -2.2 + (sec / DUR) * 1.9;
  sunLight.position.set(Math.cos(sunAng) * 48, 34 + Math.sin(sec * 0.03) * 12, Math.sin(sunAng) * 44);
  loire.skyUniforms.uSunDir.value.copy(sunLight.position).normalize();

  hemiLight.color.copy(skyState.hemiSky);
  hemiLight.groundColor.copy(skyState.hemiGround);

  // 2. Deterministic scene simulation updates
  tourelles.update(sec);
  jeanne.update(sec);
  glasdale.update(sec);
  battalions.update(sec);
  const { firePos, fireIntensity } = props.update(sec);
  loire.update(sec, firePos, fireIntensity);

  // Dynamic fire light under collapsing drawbridge in S7 (kept restrained so charred wood grain stays crisp)
  fireLight.position.set(firePos.x, firePos.y + 1.4, firePos.z);
  fireLight.intensity = fireIntensity * 4.2 * (0.9 + 0.1 * Math.sin(sec * 17.0));

  // 3. Camera & render (with atomic HUD overlay composite)
  updateCamera(camera, sec);
  composer.render();
  if (hud) {
    hud.render(sec);
    hudTexture.needsUpdate = true;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(hudScene, hudCamera);
    renderer.autoClear = true;
  }
};

async function init() {
  await document.fonts.ready;
  let cues = [];
  try {
    const res = await fetch("/audio/subtitles.vtt");
    if (res.ok) cues = parseVtt(await res.text());
  } catch {
    // Allow running without VTT in standalone Look-Dev mode if needed
  }
  hud = createHud(hudCanvas, cues);
  // Pre-warm shaders & render targets at t = 0
  window.render(0);
  window.READY = true;
}

init();
