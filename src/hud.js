import { clamp, PALETTE, smoothstep } from "./palette.js";

function parseVttTime(str) {
  const m = str.trim().match(/^(\d+):(\d+):(\d+(?:[.,]\d+)?)$/);
  if (!m) return 0;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3].replace(",", "."));
}

export function parseVtt(raw) {
  const blocks = raw.replace(/\r/g, "").split(/\n\n+/);
  const cues = [];
  for (const b of blocks) {
    const lines = b.split("\n").map((l) => l.trim()).filter(Boolean);
    const ti = lines.findIndex((l) => l.includes("-->"));
    if (ti === -1) continue;
    const [a, c] = lines[ti].split("-->");
    const start = parseVttTime(a);
    const end = parseVttTime(c.trim().split(/\s+/)[0]);
    const text = lines.slice(ti + 1).join("\n");
    if (text) cues.push({ start, end, text });
  }
  return cues;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function createHud(canvas, vttCues) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  const stamps = [
    { start: 13.6, end: 17.6, text: "5 MEI 1429 · SURAT ULTIMATUM" },
    { start: 29.4, end: 33.4, text: "7 MEI 1429 · SERANGAN SUBUH" },
    { start: 105.5, end: 110.2, text: "8 MEI 1429 · ORLÉANS TERBEBAS" },
  ];

  function drawTitleBanner(alpha, title, sub, xCenter, yCenter) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    const boxW = 540;
    const boxH = 92;
    const x = xCenter - boxW * 0.5;
    const y = yCenter - boxH * 0.5;

    ctx.fillStyle = "rgba(18, 20, 26, 0.88)";
    drawRoundedRect(ctx, x, y, boxW, boxH, 10);
    ctx.fill();

    ctx.strokeStyle = PALETTE.captionBorder;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, x + 5, y + 5, boxW - 10, boxH - 10, 7);
    ctx.stroke();

    ctx.fillStyle = PALETTE.captionBorder;
    ctx.font = '700 28px "Cinzel", Georgia, serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, xCenter, yCenter - 14);

    ctx.fillStyle = PALETTE.captionText;
    ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(sub, xCenter, yCenter + 19);
    ctx.restore();
  }

  function render(t) {
    ctx.clearRect(0, 0, W, H);

    // Opening ink fade-in & closing ink fade-out (< 0.4s so blackdetect=d=0.5 stays clean)
    const fadeIn = 1.0 - smoothstep(0.0, 0.38, t);
    const fadeOut = smoothstep(119.62, 120.0, t);
    const blackAlpha = Math.max(fadeIn, fadeOut);
    if (blackAlpha > 0.005) {
      ctx.save();
      ctx.fillStyle = `rgba(20, 22, 29, ${clamp(blackAlpha, 0, 1)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // Opening historical title card tucked cleanly in upper-left misty sky (0.5s .. 4.9s)
    const openIn = smoothstep(0.5, 1.15, t);
    const openOut = 1.0 - smoothstep(4.3, 5.0, t);
    drawTitleBanner(openIn * openOut, "ORLÉANS · 7 MEI 1429", "Jatuhnya Benteng Les Tourelles", 316, 86);

    // Closing historical card (115.0s .. 119.2s)
    const closeIn = smoothstep(115.0, 115.7, t);
    const closeOut = 1.0 - smoothstep(118.6, 119.3, t);
    drawTitleBanner(closeIn * closeOut, "7–8 MEI 1429 · ORLÉANS", "Titik Balik Perang Seratus Tahun", W * 0.5, H * 0.44);

    // Subtle top-left date stamp
    for (const s of stamps) {
      if (t >= s.start && t <= s.end) {
        const a = smoothstep(s.start, s.start + 0.4, t) * (1.0 - smoothstep(s.end - 0.5, s.end, t));
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = '700 15px "Cinzel", Georgia, serif';
        const tw = ctx.measureText(s.text).width;
        const padX = 16;
        const bw = tw + padX * 2;
        ctx.fillStyle = "rgba(18, 20, 26, 0.85)";
        drawRoundedRect(ctx, 44, 34, bw, 34, 6);
        ctx.fill();
        ctx.strokeStyle = PALETTE.captionBorder;
        ctx.lineWidth = 1.2;
        drawRoundedRect(ctx, 44, 34, bw, 34, 6);
        ctx.stroke();
        ctx.fillStyle = PALETTE.captionBorder;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(s.text, 44 + padX, 51);
        ctx.restore();
      }
    }

    // TikTok-safe Landscape Subtitles (bottom margin >= 58px)
    const cue = vttCues.find((c) => t >= c.start && t <= c.end);
    if (cue) {
      const fade =
        smoothstep(cue.start, cue.start + 0.12, t) *
        (1.0 - smoothstep(cue.end - 0.14, cue.end, t));
      if (fade > 0.01) {
        const lines = cue.text.split("\n");
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.font = '600 25px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        const lineH = 33;
        let maxW = 0;
        for (const l of lines) maxW = Math.max(maxW, ctx.measureText(l).width);
        const boxW = Math.min(W - 128, maxW + 44);
        const boxH = lines.length * lineH + 20;
        const bx = (W - boxW) * 0.5;
        const by = H - 58 - boxH;

        ctx.fillStyle = PALETTE.captionBg;
        drawRoundedRect(ctx, bx, by, boxW, boxH, 10);
        ctx.fill();

        ctx.strokeStyle = "rgba(212, 168, 75, 0.55)";
        ctx.lineWidth = 1.2;
        drawRoundedRect(ctx, bx, by, boxW, boxH, 10);
        ctx.stroke();

        ctx.fillStyle = PALETTE.captionText;
        for (let i = 0; i < lines.length; i++) {
          const ly = by + 10 + lineH * (i + 0.5);
          ctx.fillText(lines[i], W * 0.5, ly);
        }
        ctx.restore();
      }
    }
  }

  return { render };
}
