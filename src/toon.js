import * as THREE from "three";
import { PALETTE } from "./palette.js";

/**
 * Inverted-hull ink outline shader that scales smoothly across camera distance
 * so edges keep a crisp woodcut ink line without ballooning wide shots.
 */
const OUTLINE_CACHE = new Map();

export function getOutlineMaterial(thickness = 0.022, color = PALETTE.ink) {
  const key = `${thickness.toFixed(4)}_${color}`;
  if (OUTLINE_CACHE.has(key)) return OUTLINE_CACHE.get(key);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uThick: { value: thickness },
    },
    vertexShader: /* glsl */ `
      uniform float uThick;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float dist = max(1.0, -mvPos.z);
        float w = uThick * clamp(dist * 0.095, 0.65, 3.6);
        vec3 displaced = position + normalize(normal) * w;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: true,
  });
  OUTLINE_CACHE.set(key, mat);
  return mat;
}

export function makeToonMaterial(tex, opts = {}) {
  return new THREE.MeshToonMaterial({
    color: opts.color ?? 0xffffff,
    gradientMap: tex.toonRamp,
    map: opts.map ?? null,
    bumpMap: opts.bumpMap ?? null,
    bumpScale: opts.bumpScale ?? 0.04,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0.0,
    side: opts.side ?? THREE.FrontSide,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1.0,
  });
}

export function makeOutlinedMesh(geometry, material, {
  outline = 0.022,
  castShadow = true,
  receiveShadow = true,
  name = "",
} = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  if (name) mesh.name = name;

  if (outline > 0) {
    const shell = new THREE.Mesh(geometry, getOutlineMaterial(outline));
    shell.castShadow = false;
    shell.receiveShadow = false;
    shell.renderOrder = -1;
    mesh.add(shell);
  }
  return mesh;
}

export function groundObjectToY(obj, targetY = 0) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (Number.isFinite(box.min.y)) {
    obj.position.y += targetY - box.min.y;
    obj.updateMatrixWorld(true);
  }
  return obj;
}
