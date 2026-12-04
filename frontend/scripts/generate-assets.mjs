/**
 * Generates the source PNG artwork used by @capacitor/assets.
 * No external image libraries are required; this writes valid RGBA PNGs.
 * Run: node scripts/generate-assets.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '..', 'assets');
fs.mkdirSync(outDir, { recursive: true });

const C = {
  green: [14, 107, 59, 255],
  dark: [8, 56, 31, 255],
  yellow: [242, 183, 5, 255],
  cream: [246, 248, 244, 255],
  transparent: [0, 0, 0, 0],
};

function crcTable() {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[n] = c;
  }
  return table;
}
const TABLE = crcTable();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i += 1) c = TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePNG(width, height, pixels) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function blank(width, height, color = C.transparent) {
  const buf = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    buf[i * 4] = color[0];
    buf[i * 4 + 1] = color[1];
    buf[i * 4 + 2] = color[2];
    buf[i * 4 + 3] = color[3];
  }
  return buf;
}

function set(buf, width, x, y, color) {
  if (x < 0 || y < 0 || x >= width || y < 0) return;
  const idx = (y * width + x) * 4;
  buf[idx] = color[0];
  buf[idx + 1] = color[1];
  buf[idx + 2] = color[2];
  buf[idx + 3] = color[3];
}

function roundRect(buf, width, x0, y0, x1, y1, r, color) {
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const cx = Math.min(Math.max(x, x0 + r), x1 - r - 1);
      const cy = Math.min(Math.max(y, y0 + r), y1 - r - 1);
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) set(buf, width, x, y, color);
    }
  }
}

function drawPin(buf, width, height, cx, cy, scale) {
  const radius = 250 * scale;
  const topY = cy - radius * 0.95;
  const bottomY = cy + radius * 2.1;
  const x0 = Math.floor(cx - radius - 2);
  const x1 = Math.ceil(cx + radius + 2);
  const y0 = Math.floor(topY);
  const y1 = Math.ceil(bottomY);

  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const inCircle = dx * dx + dy * dy <= radius * radius;
      const t = Math.max(0, Math.min(1, (y - cy) / (bottomY - cy)));
      const half = radius * (1 - t) * 0.92;
      const inTail = y >= cy && y <= bottomY && Math.abs(dx) <= half;
      if (inCircle || inTail) set(buf, width, x, y, C.yellow);
    }
  }

  // House roof (triangle), body and door inside the pin.
  const roofTop = cy - radius * 0.62;
  const roofBase = cy - radius * 0.05;
  const halfRoof = radius * 0.66;
  for (let y = Math.floor(roofTop); y <= Math.ceil(roofBase); y += 1) {
    const t = (y - roofTop) / (roofBase - roofTop);
    const half = halfRoof * t;
    for (let x = Math.floor(cx - half); x <= Math.ceil(cx + half); x += 1) set(buf, width, x, y, C.dark);
  }
  const bx0 = Math.floor(cx - radius * 0.47);
  const bx1 = Math.ceil(cx + radius * 0.47);
  const by0 = Math.floor(roofBase);
  const by1 = Math.ceil(cy + radius * 0.62);
  for (let y = by0; y <= by1; y += 1) {
    for (let x = bx0; x <= bx1; x += 1) set(buf, width, x, y, C.dark);
  }
  const dx0 = Math.floor(cx - radius * 0.13);
  const dx1 = Math.ceil(cx + radius * 0.13);
  const dy0 = Math.floor(cy + radius * 0.16);
  for (let y = dy0; y <= by1; y += 1) {
    for (let x = dx0; x <= dx1; x += 1) set(buf, width, x, y, C.yellow);
  }
  // Small cream highlight.
  for (let y = Math.floor(cy - radius * 0.75); y < Math.floor(cy - radius * 0.55); y += 1) {
    for (let x = Math.floor(cx - radius * 0.45); x < Math.floor(cx - radius * 0.05); x += 1) {
      if ((x + y) % 3 === 0) set(buf, width, x, y, C.cream);
    }
  }
}

function iconPNG() {
  const size = 1024;
  const buf = blank(size, size);
  roundRect(buf, size, 0, 0, size, size, 224, C.green);
  drawPin(buf, size, size, size / 2, size * 0.39, 1.0);
  return encodePNG(size, size, buf);
}

function iconOnlyPNG() {
  const size = 1024;
  const buf = blank(size, size);
  drawPin(buf, size, size, size / 2, size * 0.36, 1.05);
  return encodePNG(size, size, buf);
}

function splashPNG() {
  const width = 2732;
  const height = 2732;
  const buf = blank(width, height, C.green);
  drawPin(buf, width, height, width / 2, height * 0.40, 2.55);
  return encodePNG(width, height, buf);
}

fs.writeFileSync(path.join(outDir, 'icon.png'), iconPNG());
fs.writeFileSync(path.join(outDir, 'icon-only.png'), iconOnlyPNG());
fs.writeFileSync(path.join(outDir, 'splash.png'), splashPNG());
console.log(`Generated source assets in ${outDir}`);
