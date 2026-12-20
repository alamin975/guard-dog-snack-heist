// World's Worst Guard Dog: The Snack Heist
// A wordless sight gag drawn with a tiny software rasterizer: a proud guard
// dog boosts a raccoon on its head so the thief can raid the cookie jar.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 4);

type RGB = [number, number, number];
const INK: RGB = [43, 32, 40];

function set(x: number, y: number, c: RGB) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
}

function rect(x0: number, y0: number, x1: number, y1: number, c: RGB) {
  for (let y = Math.floor(y0); y < y1; y++)
    for (let x = Math.floor(x0); x < x1; x++) set(x, y, c);
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, rot = 0) {
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const R = Math.max(rx, ry) + 2;
  for (let y = Math.floor(cy - R); y <= cy + R; y++)
    for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x - cx, dy = y - cy;
      const u = (dx * cos + dy * sin) / rx;
      const v = (-dx * sin + dy * cos) / ry;
      if (u * u + v * v <= 1) set(x, y, c);
    }
}

// ellipse with a chunky cartoon outline
function blob(cx: number, cy: number, rx: number, ry: number, c: RGB, rot = 0, lw = 7) {
  ellipse(cx, cy, rx + lw, ry + lw, INK, rot);
  ellipse(cx, cy, rx, ry, c, rot);
}

function poly(pts: [number, number][], c: RGB) {
  const ys = pts.map((p) => p[1]);
  const y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
  for (let y = y0; y <= y1; y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= y && by > y) || (by <= y && ay > y))
        xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2)
      for (let x = Math.floor(xs[i]); x <= xs[i + 1]; x++) set(x, y, c);
  }
}

function polyOut(pts: [number, number][], c: RGB, lw = 6) {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const big = pts.map(([x, y]): [number, number] => {
    const dx = x - cx, dy = y - cy;
    const d = Math.hypot(dx, dy) || 1;
    return [x + (dx / d) * lw, y + (dy / d) * lw];
  });
  poly(big, INK);
  poly(pts, c);
}

// thick rounded line segment
function limb(x0: number, y0: number, x1: number, y1: number, w: number, c: RGB, outline = true) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0 : i / steps;
    pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
  }
  if (outline) for (const [x, y] of pts) ellipse(x, y, w / 2 + 6, w / 2 + 6, INK);
  for (const [x, y] of pts) ellipse(x, y, w / 2, w / 2, c);
}

// arc stroke (for smiles, wag marks, closed happy eyes)
function arc(cx: number, cy: number, r: number, a0: number, a1: number, w: number, c: RGB) {
  const steps = Math.max(8, Math.floor(Math.abs(a1 - a0) * r));
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, w / 2, w / 2, c);
  }
}

function cookie(cx: number, cy: number, r: number) {
  blob(cx, cy, r, r * 0.92, [222, 164, 92], 0, 5);
  const chips: [number, number][] = [[-0.4, -0.3], [0.3, -0.45], [0.05, 0.1], [-0.35, 0.35], [0.45, 0.3]];
  for (const [u, v] of chips) ellipse(cx + u * r, cy + v * r, r * 0.14, r * 0.14, [96, 58, 34]);
}

function heart(cx: number, cy: number, s: number, c: RGB) {
  ellipse(cx - s * 0.42, cy - s * 0.25, s * 0.5, s * 0.5, c);
  ellipse(cx + s * 0.42, cy - s * 0.25, s * 0.5, s * 0.5, c);
  poly([[cx - s * 0.88, cy - s * 0.05], [cx + s * 0.88, cy - s * 0.05], [cx, cy + s]], c);
}

// ---------- room ----------
rect(0, 0, W, H, [178, 222, 210]);                    // wall
rect(0, 830, W, H, [238, 205, 160]);                  // floor
for (let i = 0; i < 8; i++)                            // floor tiles
  if (i % 2 === 0) rect(i * 128, 830, i * 128 + 128, H, [230, 192, 142]);
rect(0, 824, W, 836, INK);
// window with moonlight, top-left
blob(140, 150, 105, 105, [255, 244, 200], 0, 8);
ellipse(140, 150, 88, 88, [70, 96, 140]);
ellipse(105, 118, 34, 34, [255, 240, 180]);
ellipse(122, 106, 30, 30, [70, 96, 140]);
for (const [x, y] of [[180, 100], [205, 165], [95, 195], [165, 205]] as [number, number][])
  ellipse(x, y, 5, 5, [255, 255, 230]);

// ---------- kitchen counter (right) ----------
rect(612, 548, W, 830, [146, 96, 66]);                // cabinets
rect(612, 548, W, 830, [146, 96, 66]);
for (const x of [640, 790, 940]) {                     // cabinet doors
  rect(x, 600, x + 118, 790, [128, 82, 54]);
  ellipse(x + 96, 695, 9, 9, [240, 200, 110]);
}
rect(592, 516, W, 556, [250, 238, 214]);              // countertop
rect(592, 548, W, 558, INK);
rect(606, 516, 612, 830, INK);

// cookie jar, tipped toward the thief, lid off
blob(872, 428, 96, 92, [196, 228, 238], -0.5, 7);
ellipse(872, 428, 78, 74, [214, 238, 246], -0.5);
cookie(838, 462, 34); cookie(902, 470, 30); cookie(872, 408, 28);
ellipse(812, 372, 52, 20, [120, 170, 190], -0.5);     // jar mouth rim
ellipse(812, 372, 52, 20, INK, -0.5);
ellipse(812, 372, 42, 14, [214, 238, 246], -0.5);
blob(972, 492, 40, 16, [90, 130, 160], 0.25, 5);      // lid on counter
ellipse(972, 478, 10, 10, [240, 200, 110]);
// cookies spilling across the counter
cookie(700, 500, 26); cookie(762, 506, 22); cookie(655, 508, 18);

// ---------- the guard dog ----------
const FUR: RGB = [244, 178, 96];
const FUR_D: RGB = [214, 140, 66];
const CREAM: RGB = [255, 238, 208];

// tail wagging hard, motion arcs
limb(180, 790, 84, 660, 52, FUR_D);
ellipse(78, 648, 34, 30, CREAM);
arc(120, 640, 92, -2.4, -1.2, 9, INK);
arc(120, 640, 132, -2.35, -1.35, 9, INK);

// body, sitting proudly
blob(370, 762, 205, 178, FUR);
blob(370, 792, 128, 128, CREAM);
// hind paws
blob(212, 922, 78, 42, FUR);
blob(528, 922, 78, 42, FUR);
for (const x of [182, 216, 498, 532]) limb(x, 906, x, 934, 7, INK, false);
// chest badge (blank star, no lettering)
polyOut([[370, 668], [386, 700], [420, 702], [394, 724], [402, 758], [370, 738],
         [338, 758], [346, 724], [320, 702], [354, 700]], [250, 205, 80], 5);

// front paws thrown up in a cheer
limb(238, 700, 128, 520, 74, FUR);
blob(118, 492, 52, 58, FUR);
limb(502, 700, 612, 512, 74, FUR);
blob(622, 484, 52, 58, FUR);
for (const [x, y] of [[96, 462], [128, 452], [600, 454], [632, 444]] as [number, number][])
  limb(x, y, x + 6, y + 34, 7, INK, false);

// head
blob(190, 470, 62, 128, FUR_D, 0.35);                  // floppy ears
blob(550, 470, 62, 128, FUR_D, -0.35);
blob(370, 472, 172, 158, FUR);
blob(370, 548, 104, 78, CREAM);                        // muzzle
blob(370, 512, 42, 30, [60, 44, 48]);                  // nose
ellipse(356, 502, 13, 9, [255, 255, 255]);
// huge dopey grin, tongue lolling
arc(370, 540, 78, 0.25, Math.PI - 0.25, 11, INK);
blob(408, 622, 34, 52, [244, 128, 150], 0.25, 5);
limb(408, 588, 416, 656, 6, [206, 92, 118], false);
// eyes squeezed shut with joy, brows up
arc(288, 452, 34, Math.PI * 1.08, Math.PI * 1.92, 12, INK);
arc(452, 452, 34, Math.PI * 1.08, Math.PI * 1.92, 12, INK);
arc(288, 414, 36, Math.PI * 1.15, Math.PI * 1.8, 9, INK);
arc(452, 414, 36, Math.PI * 1.2, Math.PI * 1.85, 9, INK);
// rosy cheeks
ellipse(238, 540, 34, 22, [250, 160, 140]);
ellipse(502, 540, 34, 22, [250, 160, 140]);

// guard cap, knocked askew by tiny feet
blob(352, 330, 128, 62, [52, 74, 128], -0.14, 7);
ellipse(352, 356, 150, 26, [38, 56, 102], -0.14);
ellipse(352, 356, 150, 26, INK, -0.14);
ellipse(352, 352, 142, 20, [38, 56, 102], -0.14);
polyOut([[352, 292], [362, 312], [384, 314], [368, 328], [374, 350], [352, 338],
         [330, 350], [336, 328], [320, 314], [342, 312]], [250, 205, 80], 4);

// hearts: he adores his new partner in crime
heart(150, 330, 30, [238, 92, 110]);
heart(596, 356, 24, [238, 92, 110]);
heart(96, 420, 20, [244, 130, 150]);

// ---------- the tiny thief, boosted on the dog's head ----------
const GREY: RGB = [150, 156, 168];
const GREY_D: RGB = [96, 102, 116];
// striped tail curling behind
limb(316, 250, 214, 292, 54, GREY);
limb(262, 272, 240, 282, 56, GREY_D, false);
limb(306, 254, 288, 262, 56, GREY_D, false);
blob(206, 296, 28, 26, GREY_D, 0, 5);
// legs planted on the cap
limb(392, 292, 372, 352, 40, GREY_D);
limb(452, 292, 486, 344, 40, GREY_D);
blob(366, 360, 30, 18, GREY_D);
blob(494, 352, 30, 18, GREY_D);
// body leaning toward the jar
blob(436, 244, 78, 64, GREY, -0.35);
blob(458, 260, 44, 36, [226, 230, 238], -0.35);
// arms stretched greedily to the cookies
limb(492, 224, 640, 300, 36, GREY);
blob(656, 308, 30, 26, GREY_D);
limb(478, 268, 606, 366, 36, GREY);
blob(620, 376, 30, 26, GREY_D);
cookie(668, 292, 30);                                  // grabbed one!
// head: mask, stuffed cheeks, bliss
polyOut([[500, 128], [528, 84], [556, 122]], GREY_D, 5);   // ears
polyOut([[584, 122], [616, 86], [634, 132]], GREY_D, 5);
ellipse(528, 112, 12, 16, [244, 170, 180]);
ellipse(612, 112, 12, 16, [244, 170, 180]);
blob(566, 176, 82, 72, GREY);
blob(566, 188, 84, 34, [52, 54, 66], -0.06, 4);        // bandit mask
blob(512, 232, 40, 34, GREY);                          // stuffed cheeks
blob(622, 232, 40, 34, GREY);
blob(566, 230, 46, 36, [226, 230, 238]);                // muzzle
ellipse(566, 214, 15, 11, [40, 36, 44]);                // nose
cookie(566, 252, 26);                                  // cookie in mouth
arc(528, 186, 17, Math.PI * 1.1, Math.PI * 1.9, 9, [255, 255, 255]); // happy eyes
arc(606, 186, 17, Math.PI * 1.1, Math.PI * 1.9, 9, [255, 255, 255]);

// cookies raining from jar to thief, crumbs everywhere
cookie(740, 360, 24); cookie(706, 428, 20); cookie(768, 452, 17);
for (const [x, y, r] of [[660, 452, 7], [720, 492, 6], [596, 470, 6], [800, 500, 6],
                        [300, 952, 7], [470, 962, 6], [640, 900, 6]] as [number, number, number][])
  ellipse(x, y, r, r, [196, 138, 76]);
// sparkles of triumph
for (const [x, y, s] of [[700, 210, 20], [770, 300, 15], [250, 170, 16]] as [number, number, number][]) {
  poly([[x, y - s], [x + s * 0.28, y - s * 0.28], [x + s, y], [x + s * 0.28, y + s * 0.28],
        [x, y + s], [x - s * 0.28, y + s * 0.28], [x - s, y], [x - s * 0.28, y - s * 0.28]],
       [252, 214, 92]);
}

// ---------- PNG encode ----------
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0;
  Buffer.from(px.buffer, y * W * 4, W * 4).copy(raw, y * (1 + W * 4) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.png", png);
console.log(`wrote /output/entry.png ${png.length} bytes`);
