/**
 * Generates centred PWA icons from one vector composition — same pattern as
 * zoom.nekkha.com/scripts/generate-pwa-icons.js. Run with
 * `node scripts/generate-pwa-icons.js`. Brand: dark tile + yellow circle +
 * "LEAD" text (leads.nekkha.com theme --bg/--acc).
 */
const sharp = require("sharp");
const fs = require("fs/promises");
const path = require("path");

const DEFAULT_PUBLIC_DIR = path.join(__dirname, "..", "public");

const BG = "#0b0e13";
const ACC = "#f0b90b";

const ICON_TARGETS = [
  { relativePath: "icons/icon-192.png", size: 192, safePadPct: 0 },
  { relativePath: "icons/icon-512.png", size: 512, safePadPct: 0 },
  { relativePath: "icons/icon-maskable-192.png", size: 192, safePadPct: 20 },
  { relativePath: "icons/icon-maskable-512.png", size: 512, safePadPct: 20 },
  { relativePath: "apple-touch-icon.png", size: 180, safePadPct: 0 },
];

function appIconSvg(size, safePadPct) {
  const pad = Math.round(size * (safePadPct / 100));
  const center = size / 2;
  const radius = (size - pad * 2) / 2;
  const fontSize = Math.round(radius * 0.42);
  return [
    `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">`,
    `<rect width="${size}" height="${size}" fill="${BG}"/>`,
    `<circle cx="${center}" cy="${center}" r="${radius}" fill="${ACC}"/>`,
    `<text x="${center}" y="${center + fontSize * 0.36}" font-family="Arial, Helvetica, sans-serif" font-size="${fontSize}" font-weight="800" letter-spacing="${Math.round(fontSize * 0.02)}" fill="${BG}" text-anchor="middle">LEAD</text>`,
    `</svg>`,
  ].join("");
}

async function generatePwaIcons(publicDir = DEFAULT_PUBLIC_DIR) {
  for (const target of ICON_TARGETS) {
    const outputPath = path.join(publicDir, target.relativePath);
    const svg = appIconSvg(target.size, target.safePadPct);
    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    await sharp(Buffer.from(svg)).png().toFile(outputPath);
    console.log("wrote", target.relativePath);
  }
}

if (require.main === module) {
  generatePwaIcons().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { ICON_TARGETS, generatePwaIcons };
