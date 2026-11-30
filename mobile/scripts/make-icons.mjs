// Makes the source images that `capacitor-assets generate` turns into Android icons and splash screens.
// Input: assets/logo-source.jpg (the full Uthaya logo, 1290 × 1290, white background)
import sharp from 'sharp';

const SRC = 'assets/logo-source.jpg';
const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };

// The round cow emblem inside the full logo (without the text underneath)
const emblem = await sharp(SRC).extract({ left: 315, top: 160, width: 730, height: 668 }).png().toBuffer();

/** A white square of `size` with the emblem in the middle, filling `fill` (0–1) of it. */
async function centered(size, fill, image = emblem) {
  const inner = Math.round(size * fill);
  const logo = await sharp(image).resize(inner, inner, { fit: 'contain', background: WHITE }).toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: WHITE } })
    .composite([{ input: logo, gravity: 'center' }])
    .png();
}

// Old-style launcher icon (square / round)
await (await centered(1024, 0.86)).toFile('assets/icon-only.png');
// Adaptive icon (Android 8+): phones cut it into circles, squircles…, so keep the logo inside the safe middle area
await (await centered(1024, 0.62)).toFile('assets/icon-foreground.png');
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: WHITE } }).png().toFile('assets/icon-background.png');
// Splash screen: the full logo with the name
const full = await sharp(SRC).png().toBuffer();
await (await centered(2732, 0.45, full)).toFile('assets/splash.png');
await (await centered(2732, 0.45, full)).toFile('assets/splash-dark.png');

console.log('Icon source images written to assets/');
