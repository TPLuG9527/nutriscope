import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../src/assets/tabbar');
fs.mkdirSync(outDir, { recursive: true });

// Minimal pure-Node RGBA PNG encoder (no native deps)
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

function hexToRgb(hex) {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function makeCanvas(size = 81) {
  const buf = Buffer.alloc(size * size * 4, 0);
  const blend = (x, y, [r, g, b], a) => {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || yi < 0 || xi >= size || yi >= size || a <= 0) return;
    const idx = (yi * size + xi) * 4;
    const sa = Math.min(1, a);
    const da = buf[idx + 3] / 255;
    const oa = sa + da * (1 - sa);
    if (oa <= 0) return;
    buf[idx] = Math.round((r * sa + buf[idx] * da * (1 - sa)) / oa);
    buf[idx + 1] = Math.round((g * sa + buf[idx + 1] * da * (1 - sa)) / oa);
    buf[idx + 2] = Math.round((b * sa + buf[idx + 2] * da * (1 - sa)) / oa);
    buf[idx + 3] = Math.round(oa * 255);
  };
  const strokeLine = (x1, y1, x2, y2, w, rgb, alpha = 1) => {
    const minX = Math.floor(Math.min(x1, x2) - w - 1);
    const maxX = Math.ceil(Math.max(x1, x2) + w + 1);
    const minY = Math.floor(Math.min(y1, y2) - w - 1);
    const maxY = Math.ceil(Math.max(y1, y2) + w + 1);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const l2 = dx * dx + dy * dy || 1;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l2));
        const d = Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
        const cov = Math.max(0, Math.min(1, w / 2 + 0.6 - d));
        if (cov > 0) blend(x, y, rgb, cov * alpha);
      }
    }
  };
  const strokeCircle = (cx, cy, r, w, rgb) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const d = Math.abs(Math.hypot(x - cx, y - cy) - r);
        const cov = Math.max(0, Math.min(1, w / 2 + 0.6 - d));
        if (cov > 0) blend(x, y, rgb, cov);
      }
    }
  };
  const fillCircle = (cx, cy, r, rgb) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const d = Math.hypot(x - cx, y - cy);
        const cov = Math.max(0, Math.min(1, r + 0.6 - d));
        if (cov > 0) blend(x, y, rgb, cov);
      }
    }
  };
  const fillRect = (x, y, w, h, rgb, rx = 2) => {
    for (let py = Math.floor(y - 1); py <= Math.ceil(y + h + 1); py++) {
      for (let px = Math.floor(x - 1); px <= Math.ceil(x + w + 1); px++) {
        const qx = Math.max(0, Math.abs(px - (x + w / 2)) - (w / 2 - rx));
        const qy = Math.max(0, Math.abs(py - (y + h / 2)) - (h / 2 - rx));
        const d = Math.hypot(qx, qy) - rx;
        const cov = Math.max(0, Math.min(1, 0.6 - d));
        if (cov > 0) blend(px, py, rgb, cov);
      }
    }
  };
  return { size, buf, strokeLine, strokeCircle, fillCircle, fillRect };
}

function drawSearch(hex) {
  const rgb = hexToRgb(hex);
  const c = makeCanvas(81);
  // Swiss precision optical reticle (search / scope motif)
  c.strokeCircle(40.5, 40.5, 22, 5.2, rgb);
  c.strokeLine(40.5, 11, 40.5, 24, 4.5, rgb, 0.85);
  c.strokeLine(40.5, 57, 40.5, 70, 4.5, rgb, 0.85);
  c.strokeLine(11, 40.5, 24, 40.5, 4.5, rgb, 0.85);
  c.strokeLine(57, 40.5, 70, 40.5, 4.5, rgb, 0.85);
  c.fillCircle(40.5, 40.5, 5.5, rgb);
  return encodePng(c.size, c.size, c.buf);
}

function drawRanking(hex) {
  const rgb = hexToRgb(hex);
  const c = makeCanvas(81);
  // 3 clean ascending Swiss data bars + baseline
  c.fillRect(15, 43, 12, 23, rgb, 2.5);
  c.fillRect(34.5, 17, 12, 49, rgb, 2.5);
  c.fillRect(54, 30, 12, 36, rgb, 2.5);
  c.strokeLine(12, 68, 69, 68, 4.2, rgb);
  return encodePng(c.size, c.size, c.buf);
}

function drawEvidence(hex) {
  const rgb = hexToRgb(hex);
  const c = makeCanvas(81);
  // Clean editorial document / journal card
  c.strokeLine(19, 14, 62, 14, 4.8, rgb);
  c.strokeLine(62, 14, 62, 67, 4.8, rgb);
  c.strokeLine(62, 67, 19, 67, 4.8, rgb);
  c.strokeLine(19, 67, 19, 14, 4.8, rgb);
  // Left accent anchor bar inside page + text lines
  c.strokeLine(28, 26, 53, 26, 4.2, rgb);
  c.strokeLine(28, 39, 53, 39, 3.8, rgb, 0.85);
  c.strokeLine(28, 52, 45, 52, 3.8, rgb, 0.85);
  return encodePng(c.size, c.size, c.buf);
}

const INACTIVE = '#767C77';
const ACTIVE = '#1E563B';

const files = {
  'search.png': drawSearch(INACTIVE),
  'search-active.png': drawSearch(ACTIVE),
  'ranking.png': drawRanking(INACTIVE),
  'ranking-active.png': drawRanking(ACTIVE),
  'evidence.png': drawEvidence(INACTIVE),
  'evidence-active.png': drawEvidence(ACTIVE),
};

for (const [name, buf] of Object.entries(files)) {
  fs.writeFileSync(path.join(outDir, name), buf);
}
console.log('[gen-tab-icons] Generated 6 crisp TabBar icons in', outDir);
