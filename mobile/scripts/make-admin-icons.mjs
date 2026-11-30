// Admin app icons: the shop app's icons (made by `npm run icons`) with a red "ADMIN" label.
// Writes android/app/src/admin/res/mipmap-*/ (these replace the shop icons in the admin app only).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const MAIN = 'android/app/src/main/res';
const ADMIN = 'android/app/src/admin/res';
const DENSITIES = ['ldpi', 'mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'];

/** Red rounded label with white "ADMIN", sized for an icon of `size` px. */
function label(size, widthPart, heightPart) {
  const w = Math.round(size * widthPart);
  const h = Math.round(size * heightPart);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <rect x="0" y="0" width="${w}" height="${h}" rx="${h * 0.3}" fill="#dc2626" stroke="#ffffff" stroke-width="${Math.max(1, h * 0.06)}"/>
    <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="Arial, Helvetica, sans-serif"
          font-weight="700" font-size="${h * 0.62}" fill="#ffffff" letter-spacing="${h * 0.03}">ADMIN</text>
  </svg>`;
  return { input: Buffer.from(svg), w, h };
}

// [file, label width, label height, label centre Y] as parts of the icon size
const files = [
  ['ic_launcher', 0.62, 0.2, 0.8], // square / legacy icon
  ['ic_launcher_round', 0.56, 0.18, 0.78], // round legacy icon
  ['ic_launcher_foreground', 0.58, 0.19, 0.8], // adaptive icon (Android 8+), drawn inside the safe zone
];

for (const d of DENSITIES) {
  fs.mkdirSync(path.join(ADMIN, `mipmap-${d}`), { recursive: true });
  for (const [name, wp, hp, cy] of files) {
    const src = path.join(MAIN, `mipmap-${d}`, `${name}.png`);
    const { width: size } = await sharp(src).metadata();
    const l = label(size, wp, hp);
    await sharp(src)
      .composite([{ input: l.input, left: Math.round((size - l.w) / 2), top: Math.round(size * cy - l.h / 2) }])
      .png()
      .toFile(path.join(ADMIN, `mipmap-${d}`, `${name}.png`));
  }
}
console.log('Admin icons written to', ADMIN);
