import fs from "fs";
import zlib from "zlib";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function png(w, h, draw) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x++) draw(x, y, raw, y * (w * 4 + 1) + 1 + x * 4);
  }
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const crc32 = (buf) => {
    let c = 0xffffffff;
    const table = [];
    for (let n = 0; n < 256; n++) {
      let v = n;
      for (let k = 0; k < 8; k++) v = v & 1 ? 0xedb88320 ^ (v >>> 1) : v >>> 1;
      table[n] = v;
    }
    for (const byte of buf) c = table[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const t = Buffer.from(type);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
    return Buffer.concat([len, t, data, crc]);
  };
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const white = (a = 255) => [255, 255, 255, a];
const set = (buf, off, color) => {
  buf[off] = color[0];
  buf[off + 1] = color[1];
  buf[off + 2] = color[2];
  buf[off + 3] = color[3];
};

const dir = path.join(__dirname, "..", "src", "main", "thumbar");
fs.mkdirSync(dir, { recursive: true });

const prev = png(16, 16, (x, y, b, o) => {
  if (x >= 4 && x <= 5 && y >= 4 && y <= 11) set(b, o, white());
  if (x >= 6 && x <= 12 && y >= 4 && y <= 11 && y >= 8 - (x - 5) && y <= 7 + (x - 5))
    set(b, o, white());
});

const next = png(16, 16, (x, y, b, o) => {
  if (x >= 11 && x <= 12 && y >= 4 && y <= 11) set(b, o, white());
  if (x >= 4 && x <= 10 && y >= 4 && y <= 11 && y >= 8 - (10 - x) && y <= 7 + (10 - x))
    set(b, o, white());
});

const play = png(16, 16, (x, y, b, o) => {
  if (x >= 6 && x <= 12 && y >= 4 && y <= 12) {
    const t = (x - 6) / 6;
    if (y >= 5 + t * 2 && y <= 11 - t * 2) set(b, o, white());
  }
});

const pause = png(16, 16, (x, y, b, o) => {
  if ((x >= 5 && x <= 7) || (x >= 9 && x <= 11)) {
    if (y >= 4 && y <= 12) set(b, o, white());
  }
});

for (const [name, buf] of [
  ["prev", prev],
  ["next", next],
  ["play", play],
  ["pause", pause],
]) {
  fs.writeFileSync(path.join(dir, `${name}.png`), buf);
}

console.log("wrote icons to", dir);
