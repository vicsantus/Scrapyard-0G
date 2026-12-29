// Lê e grava PNG sem biblioteca: só o que os sprites usam (8 bits, sem entrelaçar).
import { deflateSync, inflateSync } from 'node:zlib';
import { crc32 } from '../src/sharing/binary/crc32.ts';

export interface Image { w: number; h: number; /** RGBA. */ data: Uint8Array }
const SIGN = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
/** Canais por tipo de cor do PNG. */
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

export function readPng(file: Buffer): Image {
  if (!file.subarray(0, 8).equals(SIGN)) throw new Error('não é um PNG');
  let w = 0, h = 0, kind = 0, plte: Buffer = Buffer.alloc(0), trns: Buffer = Buffer.alloc(0);
  const idat: Buffer[] = [];
  for (let at = 8; at < file.length; ) {
    const size = file.readUInt32BE(at), type = file.toString('latin1', at + 4, at + 8), body = file.subarray(at + 8, at + 8 + size);
    if (type === 'IHDR') {
      [w, h, kind] = [body.readUInt32BE(0), body.readUInt32BE(4), body[9]];
      if (body[8] !== 8 || body[12] || !CHANNELS[kind]) throw new Error('só PNG de 8 bits, sem entrelaçar');
    } else if (type === 'PLTE') plte = body;
    else if (type === 'tRNS') trns = body;
    else if (type === 'IDAT') idat.push(body);
    at += 12 + size;
  }
  const n = CHANNELS[kind], line = w * n, raw = inflateSync(Buffer.concat(idat)), px = new Uint8Array(line * h), data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (line + 1)];
    for (let i = 0; i < line; i++) {
      const a = i >= n ? px[y * line + i - n] : 0, b = y ? px[(y - 1) * line + i] : 0, c = i >= n && y ? px[(y - 1) * line + i - n] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      px[y * line + i] = raw[y * (line + 1) + 1 + i] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filter];
    }
  }
  for (let i = 0; i < w * h; i++) {
    const s = px.subarray(i * n, i * n + n);
    data.set(kind === 3 ? [plte[s[0] * 3], plte[s[0] * 3 + 1], plte[s[0] * 3 + 2], trns[s[0]] ?? 255] : kind === 0 ? [s[0], s[0], s[0], 255] : kind === 4 ? [s[0], s[0], s[0], s[1]] : [s[0], s[1], s[2], n === 4 ? s[3] : 255], i * 4);
  }
  return { w, h, data };
}

export function writePng({ w, h, data }: Image): Buffer {
  const chunk = (type: string, body: Buffer) => {
    const named = Buffer.concat([Buffer.from(type, 'latin1'), body]), out = Buffer.alloc(named.length + 8);
    out.writeUInt32BE(body.length, 0);
    named.copy(out, 4);
    out.writeUInt32BE(crc32(named), named.length + 4);
    return out;
  };
  const head = Buffer.alloc(13), raw = Buffer.alloc((w * 4 + 1) * h);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 6, 0, 0, 0], 8);
  for (let y = 0; y < h; y++) raw.set(data.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1);
  return Buffer.concat([SIGN, chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
