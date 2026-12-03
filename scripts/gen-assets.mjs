#!/usr/bin/env node
// 生成种子食物 SVG 贴纸（public/seed/）和 PWA 图标（public/icons/）
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

mkdirSync("public/seed", { recursive: true });
mkdirSync("public/icons", { recursive: true });

const wrap = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="480" height="480">
<defs><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#2F2A26" flood-opacity=".18"/></filter></defs>
<g filter="url(#s)"><g stroke="#fff" stroke-width="22" stroke-linejoin="round" fill="#fff">${inner.replace(/fill="[^"]*"/g, 'fill="#fff"').replace(/stroke="[^"]*"/g, 'stroke="#fff"')}</g></g>
<g>${inner}</g></svg>`;

const bowl = (top) => `${top}<path d="M30 120 Q120 125 210 120 Q205 200 120 205 Q35 200 30 120Z" fill="#F7F1E8" stroke="#2F2A26" stroke-width="4"/><path d="M50 150 Q120 160 190 150" stroke="#F2705B" stroke-width="6" fill="none"/>`;

const items = {
  "tomato-egg": bowl(`<ellipse cx="120" cy="118" rx="88" ry="30" fill="#FFD37E" stroke="#2F2A26" stroke-width="4"/><circle cx="90" cy="110" r="16" fill="#F2705B"/><circle cx="140" cy="106" r="14" fill="#F2705B"/><circle cx="165" cy="120" r="10" fill="#F2705B"/>`),
  "beef-noodle": bowl(`<ellipse cx="120" cy="118" rx="88" ry="30" fill="#E8A062" stroke="#2F2A26" stroke-width="4"/><path d="M70 115 Q100 100 130 118 T180 112" stroke="#FFF1C9" stroke-width="7" fill="none"/><rect x="95" y="100" width="34" height="18" rx="6" fill="#8A4B2A"/><circle cx="160" cy="105" r="6" fill="#8FBF9F"/><circle cx="80" cy="108" r="5" fill="#8FBF9F"/>`),
  rice: bowl(`<path d="M40 120 Q60 70 120 68 Q180 70 200 120Z" fill="#fff" stroke="#2F2A26" stroke-width="4"/><circle cx="100" cy="95" r="3" fill="#E8DCC8"/><circle cx="130" cy="88" r="3" fill="#E8DCC8"/>`),
  "milk-tea": `<path d="M70 60 L170 60 L158 210 Q120 220 82 210Z" fill="#E9C9A0" stroke="#2F2A26" stroke-width="4"/><rect x="62" y="46" width="116" height="18" rx="8" fill="#B9A7E0" stroke="#2F2A26" stroke-width="4"/><rect x="128" y="10" width="12" height="60" rx="5" fill="#F2705B" stroke="#2F2A26" stroke-width="3"/><circle cx="100" cy="190" r="9" fill="#4A3426"/><circle cx="122" cy="196" r="9" fill="#4A3426"/><circle cx="142" cy="186" r="9" fill="#4A3426"/>`,
  latte: `<path d="M60 80 L180 80 L168 200 Q120 212 72 200Z" fill="#fff" stroke="#2F2A26" stroke-width="4"/><path d="M180 100 Q215 110 175 150" stroke="#2F2A26" stroke-width="8" fill="none"/><ellipse cx="120" cy="86" rx="58" ry="12" fill="#C98E5A"/><path d="M110 82 Q120 74 130 82 Q120 92 110 82" fill="#fff"/>`,
  apple: `<path d="M120 70 C70 40 30 90 50 150 C65 200 100 210 120 195 C140 210 175 200 190 150 C210 90 170 40 120 70Z" fill="#F2705B" stroke="#2F2A26" stroke-width="4"/><path d="M120 70 Q118 45 130 30" stroke="#6B4A2E" stroke-width="6" fill="none"/><path d="M128 48 Q155 30 165 50 Q145 62 128 48Z" fill="#8FBF9F" stroke="#2F2A26" stroke-width="3"/><ellipse cx="85" cy="110" rx="10" ry="18" fill="#fff" opacity=".5"/>`,
  dumpling: `<path d="M30 150 Q120 20 210 150 Q120 190 30 150Z" fill="#FFF6E3" stroke="#2F2A26" stroke-width="4"/><path d="M60 120 q10 -14 20 0 M95 95 q10 -14 20 0 M130 95 q10 -14 20 0 M165 120 q10 -14 20 0" stroke="#2F2A26" stroke-width="3" fill="none"/><circle cx="95" cy="145" r="5" fill="#F2A08F"/><circle cx="145" cy="145" r="5" fill="#F2A08F"/>`,
  salad: bowl(`<circle cx="80" cy="108" r="22" fill="#8FBF9F" stroke="#2F2A26" stroke-width="3"/><circle cx="120" cy="98" r="24" fill="#A9D18E" stroke="#2F2A26" stroke-width="3"/><circle cx="160" cy="108" r="20" fill="#8FBF9F" stroke="#2F2A26" stroke-width="3"/><circle cx="105" cy="118" r="9" fill="#F2705B"/><circle cx="145" cy="116" r="8" fill="#FFD37E"/>`),
  cake: `<path d="M40 120 L200 120 L200 200 L40 200Z" fill="#FFE3D6" stroke="#2F2A26" stroke-width="4"/><path d="M40 120 Q60 140 80 120 Q100 140 120 120 Q140 140 160 120 Q180 140 200 120 L200 105 L40 105Z" fill="#fff" stroke="#2F2A26" stroke-width="4"/><circle cx="120" cy="88" r="16" fill="#F2705B" stroke="#2F2A26" stroke-width="3"/><path d="M40 160 L200 160" stroke="#F2A08F" stroke-width="8"/>`,
  burger: `<path d="M40 110 Q120 20 200 110Z" fill="#E8A062" stroke="#2F2A26" stroke-width="4"/><rect x="36" y="110" width="168" height="16" rx="6" fill="#8FBF9F" stroke="#2F2A26" stroke-width="3"/><rect x="40" y="126" width="160" height="24" rx="8" fill="#8A4B2A" stroke="#2F2A26" stroke-width="3"/><path d="M40 150 L200 150 L190 172 L50 172Z" fill="#FFD37E" stroke="#2F2A26" stroke-width="3"/><path d="M40 172 L200 172 Q200 200 120 200 Q40 200 40 172Z" fill="#E8A062" stroke="#2F2A26" stroke-width="4"/><circle cx="90" cy="70" r="3" fill="#fff"/><circle cx="130" cy="62" r="3" fill="#fff"/><circle cx="150" cy="80" r="3" fill="#fff"/>`,
  "soy-milk": `<rect x="75" y="50" width="90" height="160" rx="16" fill="#FFF8E7" stroke="#2F2A26" stroke-width="4"/><rect x="75" y="110" width="90" height="50" fill="#FFD37E"/><rect x="100" y="28" width="40" height="26" rx="6" fill="#8FBF9F" stroke="#2F2A26" stroke-width="3"/><circle cx="120" cy="135" r="12" fill="#fff" stroke="#2F2A26" stroke-width="3"/>`,
  watermelon: `<path d="M20 90 Q120 260 220 90Z" fill="#F2705B" stroke="#2F2A26" stroke-width="4"/><path d="M20 90 Q120 260 220 90 L210 90 Q120 240 30 90Z" fill="#8FBF9F"/><circle cx="90" cy="120" r="5" fill="#2F2A26"/><circle cx="120" cy="140" r="5" fill="#2F2A26"/><circle cx="150" cy="120" r="5" fill="#2F2A26"/><circle cx="120" cy="110" r="5" fill="#2F2A26"/>`,
};

for (const [k, inner] of Object.entries(items)) writeFileSync(`public/seed/${k}.svg`, wrap(inner));

// ---- 纯 JS 生成 PNG 图标（番茄色圆角底 + 白色贴纸圆）
function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const r = size * 0.22;
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const i = y * (size * 4 + 1) + 1 + x * 4;
      const cx = Math.min(Math.max(x, r), size - r), cy = Math.min(Math.max(y, r), size - r);
      const inside = (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
      const d = Math.hypot(x - size / 2, y - size * 0.52);
      let col = [0xf2, 0x70, 0x5b];
      if (d < size * 0.3) col = [0xff, 0xff, 0xff];
      if (d < size * 0.24) col = [0xff, 0xd3, 0x7e];
      if (Math.hypot(x - size * 0.42, y - size * 0.48) < size * 0.035 || Math.hypot(x - size * 0.58, y - size * 0.48) < size * 0.035) col = [0x2f, 0x2a, 0x26];
      raw[i] = col[0]; raw[i + 1] = col[1]; raw[i + 2] = col[2]; raw[i + 3] = inside ? 255 : 0;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
writeFileSync("public/icons/icon-192.png", png(192));
writeFileSync("public/icons/icon-512.png", png(512));
writeFileSync("public/icons/apple-touch-icon.png", png(180));
console.log("assets generated");
