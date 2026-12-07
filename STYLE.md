# Style: Illuminated Woodcut Cel-Shaded 3D

## 1. Medium & Render Pipeline
- **Medium:** Three.js WebGL2 (`MeshToonMaterial` + procedural canvas grain + inverted-hull ink outlines) paired with a deterministic 2D `<canvas>` typography & caption overlay.
- **Render Passes:** WebGL2 HDR MSAA `WebGLRenderTarget` (`HalfFloatType`, `samples: 4`) -> `EffectComposer`: `RenderPass` -> `GTAOPass` (contact occlusion in stone arches, timbers, and armor joints) -> selective `UnrealBloomPass` (`threshold: 1.05`, `strength: 0.24`, `radius: 0.45`) -> `OutputPass` (`ACESFilmicToneMapping`, `SRGBColorSpace`), composited beneath the 2D HUD canvas.
- **Resolution & Frame Rate:** `1280x720` (16:9 landscape) @ `24 fps`.
- **Visual Craft Standard:** Graphic medieval chronicle depth—every surface carries procedural ashlar masonry, wood grain, hammered steel, or woven linen variation combined with clean 4-band quantized cel shading and distance-stabilized ink silhouettes so frames read like a living illuminated woodcut rather than bare primitives.

## 2. Color System
| Role | Hex | Usage & Coverage |
| :--- | :--- | :--- |
| Primary Background / Sky | `#2A364B` -> `#D97938` -> `#1A2742` | Atmospheric sky dome shifting from misty dawn slate through ochre siege smoke to fiery dusk amber and twilight cobalt |
| Shadow / Dark Anchor | `#14161D` | Deep ink silhouette outlines, recessed castle embrasures, shadow troughs, and HUD caption backing |
| Midtone / Structure | `#8F8573` / `#59402C` | Weathered river limestone masonry, earthen ramparts, and heavy oak siege timbers |
| Hero Subject | `#CFD6DF` / `#1E4B8F` / `#F4EFE4` | Polished articulated steel plate, ultramarine heraldic surcoat, and crisp linen standard with high figure-ground separation |
| Focal Accent / Light | `#9E2A2B` / `#FF8C24` / `#E4B23C` | Crimson garrison pennants, glowing pitch embers, fire plumes, and gilded emblem accents |
| Typography / Caption | `#F7F1E3` on `#12141AE6` | Warm parchment captions set inside a high-contrast dark ink strip with `#D4A84B` 1px rule |

## 3. Surface, Material & Form Language
- **Geometry / Line Grammar:** Crisp chamfered and beveled architecture (`RoundedBoxGeometry`, `ExtrudeGeometry`, `LatheGeometry`), tapered limbs and heraldic poles, paired with back-face inverted-hull outlines (`1.6–2.6px` perceptual weight, clamped across distance) and zero interior joint-seam clutter.
- **Surface Finish & Texture:** Seeded `512x512`–`1024x1024` offscreen `<canvas>` maps generated once at init: 4-step `NearestFilter` toon gradient `DataTexture`, stone ashlar block mortar + subtle crosshatch bump, weathered oak planks, woven cloth threads, and hammered steel speckling.
- **Scale & Detail Density:** Metric scale (`1 unit = 1m`). Macro architectural massing (towers, bridge spans, river valley) anchors mid-scale props (crenellations, ladders, timber trusses, heraldry) and restrained micro accents (rivets, arrow fletching, ember motes, ripples).

## 4. Lighting, Value & Atmosphere
- **Key / Fill / Rim Setup:** High-contrast directional sunlight/dusk key casting `2048x2048` `PCFSoftShadowMap` shadows (`bias: -0.0004`, `normalBias: 0.025`), balanced by cool sky/water hemisphere fill and warm fire/rim bounce lights so silhouettes separate cleanly from smoky backgrounds.
- **Depth & Atmosphere:** Layered `FogExp2` matched to sky horizon luminance, stylized Fresnel cel-shaded water ripples, and rising backlit smoke/ember planes for foreground-midground-background separation.
- **Post-FX Restraint:** `GTAOPass` grounds structural seams without muddy black crush; `UnrealBloomPass` triggers only above HDR `1.05` (flames, embers, intense rim edges); zero heavy animated film-grain noise overlays.

## 5. Camera & Composition Grammar
- **Lens / Framing Set:** Focal lengths ranging `26mm` (sweeping river/fortress scale), `38–45mm` (natural tactical staging), and `70–90mm` (hero close-ups and dramatic impact inserts).
- **Motion Feel:** Motivated physical camera trajectories (crane descents, lateral bridge tracks, low-angle ditch pushes, continuous river-to-arch arcs) with smooth `cubic-bezier` / critically damped inertia and `>= 30°` framing transitions across cuts.

## 6. Typography & Subtitles
- **Fonts (Self-Hosted):** Display serif (`Cinzel` / `Cormorant Garamond` weight 700) for title cards and date stamps; clean geometric sans (`Plus Jakarta Sans` weight 600) for subtitles, loaded from `assets/fonts/` before `window.READY = true`.
- **Title & Caption Layout:** Landscape TikTok-safe margins (`>= 56px` bottom safe zone, `>= 64px` left/right padding). Subtitles centered in lower safe band inside a compact dark-ink pill (`max 2 lines`, `26px`, subtle gold hairline border); never overlap primary character faces or focal action.

## 7. Acoustic Aesthetic
- **Spatial Character:** Open river-valley outdoor acoustics (`room(size=0.45..0.60, damp=0.55)`) contrasted with tight wooden-rampart impacts and a dry, intimate `vo` narration foreground.
- **Sonic Palette:** Hybrid layering of genuine CC0 river/fire/wood/wind recordings with physically modeled Python DSP (`plucked()` bowstrings, `swept_bp()` arrow whooshes, `modal()` oak/steel plate impacts, `brown()` bombard booms), smoothed via look-ahead `duck(amount=0.50)` under narration and one deliberate pre-turn silence drop.
