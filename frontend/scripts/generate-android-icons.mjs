// Genera los iconos del launcher de Android (DAENERYS) con el logo oficial
// de la tienda (frontend/public/images/logo.png, el mismo archivo que se
// sube a store_settings.logo_url en Supabase).
//
// - Adaptive icons (API 26+): foreground + background en mipmap-*/
//   ic_launcher_foreground.png / ic_launcher_background.png a 108dp.
// - Iconos legacy: ic_launcher.png (cuadrado) e ic_launcher_round.png
//   (círculo con esquinas transparentes) al tamaño clásico de 48dp.
//
// Uso: node frontend/scripts/generate-android-icons.mjs
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const RES = join(ROOT, 'android', 'app', 'src', 'main', 'res');
const LOGO = join(ROOT, 'frontend', 'public', 'images', 'logo.png');
const BG = '#080A10'; // mismo fondo de la app (capacitor.config.json)

// Escala respecto a mdpi (xhdpi = 2, etc.)
const DENSITIES = [
  ['ldpi', 0.75],
  ['mdpi', 1],
  ['hdpi', 1.5],
  ['xhdpi', 2],
  ['xxhdpi', 3],
  ['xxxhdpi', 4]
];

const meta = await sharp(LOGO).metadata();
const logoAspect = meta.width / meta.height;

// Compone un lienzo cuadrado de `size` px con fondo BG y el logo
// contain-fit ocupando `logoWidthFrac` del ancho, centrado.
async function compose(size, logoWidthFrac, { round = false } = {}) {
  const logoW = Math.round(size * logoWidthFrac);
  const logoH = Math.round(logoW / logoAspect);
  const logoBuf = await sharp(LOGO)
    .resize(logoW, logoH, { fit: 'fill' })
    .png()
    .toBuffer();
  const left = Math.round((size - logoW) / 2);
  const top = Math.round((size - logoH) / 2);

  if (!round) {
    return sharp({
      create: { width: size, height: size, channels: 4, background: BG }
    })
      .composite([{ input: logoBuf, left, top }])
      .png()
      .toBuffer();
  }

  // Versión circular: SVG con círculo de fondo + logo; fuera del círculo
  // queda transparente (requerido por android:roundIcon).
  const b64 = logoBuf.toString('base64');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
    `width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="${BG}"/>` +
    `<image xlink:href="data:image/png;base64,${b64}" x="${left}" y="${top}" ` +
    `width="${logoW}" height="${logoH}"/>` +
    `</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

for (const [density, scale] of DENSITIES) {
  const dir = join(RES, `mipmap-${density}`);
  mkdirSync(dir, { recursive: true });

  // Adaptive icon: lienzo de 108dp. El logo al 70% del ancho queda dentro
  // de la zona segura (~66%) incluso en las esquinas de la máscara.
  const adaptive = Math.round(108 * scale);
  writeFileSync(
    join(dir, 'ic_launcher_foreground.png'),
    await compose(adaptive, 0.7)
  );
  writeFileSync(
    join(dir, 'ic_launcher_background.png'),
    await sharp({
      create: { width: adaptive, height: adaptive, channels: 4, background: BG }
    })
      .png()
      .toBuffer()
  );

  // Iconos legacy (API < 26): 48dp, logo más grande porque no hay máscara.
  const legacy = Math.round(48 * scale);
  writeFileSync(join(dir, 'ic_launcher.png'), await compose(legacy, 0.86));
  writeFileSync(
    join(dir, 'ic_launcher_round.png'),
    await compose(legacy, 0.86, { round: true })
  );

  console.log(`${density}: foreground/background ${adaptive}px, launcher ${legacy}px`);
}

// Iconos PWA (manifest.webmanifest / apple-touch-icon): mismos que se ven
// al instalar la tienda como app. El maskable usa el logo más pequeño
// para respetar la zona segura de Android.
const PWA = join(ROOT, 'frontend', 'public', 'images');
writeFileSync(join(PWA, 'icon-192.png'), await compose(192, 0.8));
writeFileSync(join(PWA, 'icon-512.png'), await compose(512, 0.8));
writeFileSync(join(PWA, 'icon-maskable-512.png'), await compose(512, 0.6));
writeFileSync(join(PWA, 'apple-touch-icon.png'), await compose(180, 0.8));
console.log('Iconos PWA actualizados.');

console.log('Iconos de Android generados con el logo oficial de la tienda.');
