// Generates the app's neon cockpit icon set from inline SVG via sharp.
// Run: node scripts/gen-icons.mjs
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "assets", "images");

// Signature momentum curve (cyan -> amber) used across all marks.
function glyph(stroke = 40, withDot = true) {
  return `
    <path d="M150 740 C 330 740, 430 520, 540 470 C 660 415, 740 360, 874 312"
      fill="none" stroke="url(#stroke)" stroke-width="${stroke}"
      stroke-linecap="round" />
    ${withDot ? `<circle cx="874" cy="312" r="${stroke * 0.95}" fill="#22d3ee" />` : ""}
  `;
}

const defs = `
  <defs>
    <linearGradient id="navy" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#04060f"/>
      <stop offset="1" stop-color="#050818"/>
    </linearGradient>
    <radialGradient id="cyanGlow" cx="0.18" cy="0.16" r="0.6">
      <stop offset="0" stop-color="#06b6d4" stop-opacity="0.45"/>
      <stop offset="0.6" stop-color="#06b6d4" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="amberGlow" cx="0.86" cy="0.88" r="0.6">
      <stop offset="0" stop-color="#fbbf24" stop-opacity="0.32"/>
      <stop offset="0.6" stop-color="#fbbf24" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="stroke" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="#06b6d4"/>
      <stop offset="1" stop-color="#fbbf24"/>
    </linearGradient>
  </defs>
`;

const fullIcon = `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  ${defs}
  <rect width="1024" height="1024" rx="0" fill="url(#navy)"/>
  <rect width="1024" height="1024" fill="url(#cyanGlow)"/>
  <rect width="1024" height="1024" fill="url(#amberGlow)"/>
  ${glyph(46)}
</svg>`;

// Centered glyph on transparent bg, scaled into the safe zone (Android adaptive
// + splash). Group scaled ~0.62 around center.
const glyphOnly = (scale) => `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  ${defs}
  <g transform="translate(512 512) scale(${scale}) translate(-512 -512)">
    ${glyph(46)}
  </g>
</svg>`;

const monochrome = `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <g transform="translate(512 512) scale(0.62) translate(-512 -512)">
    <path d="M150 740 C 330 740, 430 520, 540 470 C 660 415, 740 360, 874 312"
      fill="none" stroke="#ffffff" stroke-width="46" stroke-linecap="round"/>
    <circle cx="874" cy="312" r="44" fill="#ffffff"/>
  </g>
</svg>`;

const navyBg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  ${defs}
  <rect width="1024" height="1024" fill="url(#navy)"/>
  <rect width="1024" height="1024" fill="url(#cyanGlow)"/>
  <rect width="1024" height="1024" fill="url(#amberGlow)"/>
</svg>`;

const png = (svg) => sharp(Buffer.from(svg)).png();

await png(fullIcon).toFile(join(out, "icon.png"));
await png(glyphOnly(0.62)).toFile(join(out, "adaptive-icon.png"));
await png(glyphOnly(0.62)).toFile(join(out, "android-icon-foreground.png"));
await png(navyBg).toFile(join(out, "android-icon-background.png"));
await png(monochrome).toFile(join(out, "android-icon-monochrome.png"));
await png(glyphOnly(0.5)).toFile(join(out, "splash-icon.png"));
await png(fullIcon).resize(48, 48).toFile(join(out, "favicon.png"));

console.log("Generated neon icon set in", out);
