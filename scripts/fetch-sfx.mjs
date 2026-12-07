#!/usr/bin/env node
/**
 * Download verified CC0 Freesound clips into assets/sfx/ via scripts/sfx.mjs.
 */
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";

const CLIPS = [
  { out: "assets/sfx/river_amb.wav", url: "https://cdn.freesound.org/previews/352/352962_4428706-hq.mp3", trim: "0:20" },
  { out: "assets/sfx/fire_crackle.wav", url: "https://cdn.freesound.org/previews/558/558967_9250976-hq.mp3", trim: "0:12" },
  { out: "assets/sfx/wind_gust.wav", url: "https://cdn.freesound.org/previews/146/146932_1274078-hq.mp3", trim: "0:7" },
  { out: "assets/sfx/wood_impact.wav", url: "https://cdn.freesound.org/previews/269/269717_3094998-hq.mp3", trim: "0:1.4" },
  { out: "assets/sfx/wood_explode.wav", url: "https://cdn.freesound.org/previews/452/452596_612689-hq.mp3", trim: "0:1.8" },
  { out: "assets/sfx/water_splash.wav", url: "https://cdn.freesound.org/previews/243/243519_1146698-hq.mp3", trim: "0:3.2" },
  { out: "assets/sfx/distant_boom.wav", url: "https://cdn.freesound.org/previews/142/142598_2332249-hq.mp3", trim: "0:3.5" },
];

for (const c of CLIPS) {
  if (fs.existsSync(c.out)) continue;
  fs.mkdirSync(path.dirname(c.out), { recursive: true });
  try {
    execFileSync("node", ["scripts/sfx.mjs", "get", "--url", c.url, "--trim", c.trim, "--out", c.out], {
      stdio: "inherit",
    });
  } catch (err) {
    console.warn(`[warn] CC0 fetch skipped for ${c.out}: ${err.message}`);
  }
}
