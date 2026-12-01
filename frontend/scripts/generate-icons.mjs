// Genera los iconos PNG de la PWA (DAENERYS) sin dependencias externas.
// Uso: node frontend/scripts/generate-icons.mjs
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../public/images');
mkdirSync(OUT, { recursive: true });

// ---------- PNG encoder (RGBA8, filter 0 por fila) ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

// ---------- Rasterizador con antialiasing por supersampling ----------
// shape(x, y) -> cobertura 0..1 para coordenadas normalizadas 0..1
function render(size, shape) {
  const SS = 4;
  const W = size * SS;
  const buf = Buffer.alloc(W * W * 4);
  const bg = [8, 10, 16];       // #080A10
  const gold = [212, 166, 74];  // #D4A64A
  const goldL = [242, 209, 138]; // #F2D18A
  for (let py = 0; py < W; py++) {
    for (let px = 0; px < W; px++) {
      const x = (px + 0.5) / W;
      const y = (py + 0.5) / W;
      const c = shape(x, y);
      const i = (py * W + px) * 4;
      // mezcla oro -> dorado claro según "altura" del brillo
      const shine = Math.max(0, 1 - Math.abs(y - 0.42) * 2.2);
      const r = Math.round(gold[0] + (goldL[0] - gold[0]) * shine * c);
      const g = Math.round(gold[1] + (goldL[1] - gold[1]) * shine * c);
      const b = Math.round(gold[2] + (goldL[2] - gold[2]) * shine * c);
      buf[i] = Math.round(bg[0] + (r - bg[0]) * c);
      buf[i + 1] = Math.round(bg[1] + (g - bg[1]) * c);
      buf[i + 2] = Math.round(bg[2] + (b - bg[2]) * c);
      buf[i + 3] = 255;
    }
  }
  // downsample SSxSS -> size x size
  const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const si = (((y * SS + sy) * W) + (x * SS + sx)) * 4;
          r += buf[si]; g += buf[si + 1]; b += buf[si + 2];
        }
      }
      const n = SS * SS;
      const oi = (y * size + x) * 4;
      out[oi] = r / n; out[oi + 1] = g / n; out[oi + 2] = b / n; out[oi + 3] = 255;
    }
  }
  return out;
}

// Cobertura de una forma: anillo + "D" + corona
function daenerysShape(scale, offsetX, offsetY) {
  // scale: tamaño relativo del motivo dentro del lienzo (maskable usa <1)
  const cx = 0.5 + offsetX, cy = 0.5 + offsetY;
  const R = 0.40 * scale;          // radio del anillo
  return (x, y) => {
    const dx = (x - cx) * 2, dy = (y - cy) * 2; // coords en [-1,1]
    // anillo
    const d = Math.hypot(dx, dy);
    let cov = smooth(d, R - 0.035, R - 0.015) * (1 - smooth(d, R + 0.015, R + 0.035));
    // "D": barra vertical + bowl elíptico
    const lx = (x - cx) / scale + 0.5; // coordenadas del motivo 0..1
    const ly = (y - cy) / scale + 0.5;
    const inBar = lx > 0.335 && lx < 0.42 && ly > 0.30 && ly < 0.70;
    const ex = (lx - 0.565) / 0.20, ey = (ly - 0.50) / 0.20;
    const inBowl = ex * ex + ey * ey < 1 && lx > 0.42;
    const letter = (inBar || inBowl) ? 1 : 0;
    // corona encima de la D
    const crown = pointInPoly(lx, ly, [[0.40, 0.20], [0.60, 0.20], [0.565, 0.13], [0.53, 0.19], [0.50, 0.10], [0.47, 0.19], [0.435, 0.13], [0.40, 0.20]]) ? 1 : 0;
    const motif = Math.max(letter, crown * 0.9);
    // motivo dentro del anillo
    const inner = smooth(d, R - 0.06, R - 0.02);
    return Math.max(cov, motif * inner);
  };
}
function smooth(v, a, b) { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }
function pointInPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const jobs = [
  ['icon-192.png', 192, daenerysShape(1, 0, 0)],
  ['icon-512.png', 512, daenerysShape(1, 0, 0)],
  // maskable: motivo más pequeño y centrado (zona segura ~80%)
  ['icon-maskable-512.png', 512, daenerysShape(0.72, 0, 0)],
  ['apple-touch-icon.png', 180, daenerysShape(0.94, 0, -0.01)]
];

for (const [name, size, shape] of jobs) {
  const rgba = render(size, shape);
  writeFileSync(join(OUT, name), encodePNG(size, size, rgba));
  console.log('icono generado:', name);
}
