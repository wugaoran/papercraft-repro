// papercraft / templates / popup-island / scene.js
// 长岛渔村民宿 —— 一个纸艺立体世界。harness.js 保持不动，这个世界整个重写。
// BRIEF: 黄渤海交界的北方小岛，渔村爬在石头坡上，红瓦顶、乱石墙、海带架、木船；清晨有薄雾，午后侧光。
// 主体：右半边是民宿与渔村，左半边是海。相机 47° 俯进这个世界，长焦 + 移轴微距。
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, boxFold, prismFold, platform, clusterLayout } from 'papercraft/lib/paperkit-3d.js';
import { stairs } from 'papercraft/examples/built-ground.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from './harness.js';

// ---- 1. 调色板：从长岛的实物推导（不抄任何示例世界） ----
// 北方的海是灰绿的，不是旅游画里的蓝绿；石是暖灰花岗岩；瓦是胶东红褐瓦；
// 海带是墨绿；强调色只留给浮子的橙红、窗灯的暖黄、沙滩伞。
const C = {
  ground: '#dbcfae', sand: '#e5d7b2', shoreWet: '#c4b38c', foam: '#f5ecd6',
  sea: '#7d9a96', seaMid: '#67837f', seaDeep: '#4d6a67',
  rock: '#a2957f', rockDark: '#6f6455', turf: '#8b9767', turfB: '#a6ac79',
  wall: '#efe2c8', roof: '#b8573d', roofB: '#97472f', roofC: '#c66b49',
  stone: '#b3a68f', wood: '#8d6036', woodB: '#a97b4a', kelp: '#4b6a44', kelpB: '#6d8a4e',
  window: '#ffc76a', door: '#3f6b64', ink: '#3a2a1c', cream: '#f7ecd4',
  buoy: '#dd6539', pine: '#4d6a42', pineB: '#698350',
  hat: '#d8b05c', jacket: '#3a6a86', trousers: '#4b4534', skin: '#f0d3ae', hair: '#7a4a26',
};
// 两条主导线：海岸线（斜切、在画面里拐两次）与上山的石板路（在码头处与海相遇）
const shoreX = (z) => -10 - z * 0.17 + Math.sin(z * 0.13) * 2.2 + Math.sin(z * 0.22 + 2.0) * 1.6;
const laneX = (z) => 6.5 + z * 0.12 + Math.sin(z * 0.15 + 0.8) * 2.3;
const HERO_AT = [laneX(4) + 0.3, 4];
const PIER = { x: shoreX(-9) - 1.4, z: -9 };

const H = createHarness({
  ground: C.ground, stock: '#f7f0e2',
  view: { pitch: 50, dist: 92, target: [1.5, 1.6, -19] },
  bounds: { x0: -66, x1: 60, z0: -62, z1: 38 },
  play: true,
  walkArea: { x0: -12, x1: 21, z0: -26, z1: 12 },
  camBox: { x0: 0, x1: 6, z0: -10, z1: -6 },
  subject: HERO_AT,
});
const { walk, flags } = H;
let RES = 1;
const popup = (pts, paint, o = {}) => H.popup(pts, paint, { res: RES, ...o });
const D = P2.draw2, shade = P2.shade, rgba = P2.rgba;
let rnd = P2.rng(311);
const between = (a, b) => a + rnd() * (b - a);

// ---- 2. 印刷的地面：海、湿沙、坡地草皮、石板路、礁石影 ----
H.printGround(({ g, ppu, X, Z, rnd: r, washes, torn, band, ribbon, drifts }) => {
  washes([C.turf, C.turf, C.turfB, C.sand, C.sand]);
  // 海：三层灰绿的纸从左边铺到海岸线，越近岸越亮
  for (const [col, k] of [[C.seaDeep, 0], [C.seaMid, 0.6], [C.sea, 1.2]]) {
    const pts = [];
    for (let z = H.bounds.z0; z <= H.bounds.z1; z += 1.2) pts.push([shoreX(z) - k, z]);
    torn([...pts, [H.bounds.x0 - 10, H.bounds.z1], [H.bounds.x0 - 10, H.bounds.z0]], col, 'rgba(246,240,222,0.45)');
  }
  // 浪线：沿海岸一条条短弧，越靠岸越密越白
  for (let z = H.bounds.z0; z <= H.bounds.z1; z += 0.7) {
    if (r() > 0.42) continue;                              // 不成排：断断续续才有浪的味道
    const x0 = shoreX(z), off = 0.55 + r() * 1.9, cx = x0 - off;
    const l = (0.9 + r() * 1.5) * ppu, tilt = (r() - 0.5) * 0.5;
    g.strokeStyle = rgba(C.foam, 0.55 + r() * 0.35); g.lineWidth = (0.1 + r() * 0.06) * ppu;
    g.beginPath();
    g.moveTo(X(cx) - l / 2, Z(z) + tilt * 8);
    g.quadraticCurveTo(X(cx), Z(z) - 0.16 * ppu + tilt * 8, X(cx) + l / 2, Z(z) + tilt * 8);
    g.stroke();
  }
  // 湿沙带（浪打上来那一圈深色沙）+ 岸边鹅卵石
  torn(band((z) => shoreX(z) + 2.3, (z) => 2.3 + Math.sin(z * 0.4) * 0.3), C.shoreWet, 'rgba(250,244,228,0.3)');
  for (let z = H.bounds.z0; z <= H.bounds.z1; z += 0.4) {
    if (r() > 0.55) continue;
    const x = shoreX(z) + 1.1 + (r() - 0.5) * 3.0, rr = (0.07 + r() * 0.09) * ppu;
    g.fillStyle = rgba(r() < 0.5 ? shade(C.rock, -0.2) : shade(C.rock, 0.15), 0.7);
    g.beginPath(); g.ellipse(X(x), Z(z), rr * 1.4, rr, r() * 3, 0, 7); g.fill();
  }
  // 海里的礁石暗斑（画面左下靠它们压住）
  for (const [rx, rz, rw, rh, ra, a] of [[-24, 9, 3.0, 1.5, 0.2, 0.1], [-30, -17, 4.0, 1.8, -0.15, 0.09], [-19, 20, 2.6, 1.2, 0.3, 0.1]]) {
    g.save(); g.translate(X(rx), Z(rz)); g.rotate(ra);
    g.fillStyle = rgba(C.seaDeep, a); g.beginPath(); g.ellipse(0, 0, rw * ppu, rh * ppu, 0, 0, 7); g.fill(); g.restore();
  }
  // 石板路：一条碎裂的石板纸带，比草皮亮、比沙灰
  torn(band(laneX, (z) => 1.35 + Math.sin(z * 0.5) * 0.12), '#e8dcc0');
  ribbon(laneX, 0.62, rgba('#f6eedb', 0.4), undefined, undefined, 0.18);
  for (let z = H.bounds.z0; z <= H.bounds.z1; z += 0.62) {   // 铺路的石块接缝
    const x = laneX(z), w = (1.05 + r() * 0.35) * ppu;
    g.strokeStyle = rgba(shade('#c9b993', -0.35), 0.5); g.lineWidth = 0.07 * ppu;
    g.beginPath(); g.moveTo(X(x) - w, Z(z)); g.quadraticCurveTo(X(x), Z(z) + 0.08 * ppu, X(x) + w, Z(z)); g.stroke();
    if (r() < 0.55) { g.beginPath(); g.moveTo(X(x + (r() - 0.5) * 1.1), Z(z)); g.lineTo(X(x + (r() - 0.5) * 1.1), Z(z + 0.6)); g.stroke(); }
  }
  // 路边的草茬、贝壳点、碎石，聚成丛
  drifts((x, y) => {
    if (r() < 0.72) { g.strokeStyle = rgba(r() < 0.5 ? '#6f7c4c' : '#8d9a58', 0.75); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 4 - r() * 5); g.stroke(); }
    else { g.fillStyle = r() < 0.5 ? '#f2e6cd' : shade(C.stone, -0.1); for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(x + (r() - 0.5) * 5, y + (r() - 0.5) * 3, 1.3, 0, 7); g.fill(); } }
  });
});

// ---- 3. 这个世界的印法（每张卡都是一小片剪纸拼贴：分层、浅色纸芯、受光侧的亮边） ----
const stones = (P, x0, y0, x1, y1, col, rows = 5) => {        // 一面乱石墙：每块石头是自己的一层
  const { r } = P, rh = (y1 - y0) / rows;
  for (let k = 0; k < rows; k++) {
    const y = y0 + k * rh, w0 = (x1 - x0) * 0.18 + 0.22;
    P.layer((g) => {
      let x = x0 - r() * w0 * 0.5;
      while (x < x1) {
        const ww = w0 * (0.7 + r() * 0.7), hh = rh * (0.6 + r() * 0.28);
        g.fillStyle = shade(col, (r() - 0.5) * 0.24);
        g.beginPath();
        if (g.roundRect) g.roundRect(x, y + r() * rh * 0.12, ww, hh, Math.min(ww, hh) * 0.32); else g.rect(x, y, ww, hh);
        g.fill(); x += ww + rh * 0.12;
      }
    }, col, { lip: 0.55, shade: 0.5, rim: 0.35, depth: 0.55 });
  }
};
const paneWindow = (P, x, y, w, h, colors) => {                // 木框窗 + 玻璃（夜里会亮）
  P.layer((g) => { g.fillStyle = colors.wood; g.fillRect(x - w * 0.56, y - h * 0.56, w * 1.12, h * 1.12); }, colors.wood, { rim: 0.7, lip: 0.6 });
  P.glow((g) => { g.fillStyle = '#fff2cf'; g.fillRect(x - w * 0.4, y - h * 0.4, w * 0.8, h * 0.8); });
  P.layer((g) => {
    g.fillStyle = colors.window; g.fillRect(x - w * 0.42, y - h * 0.42, w * 0.84, h * 0.84);
    g.fillStyle = shade(colors.wood, -0.15);
    g.fillRect(x - w * 0.03, y - h * 0.42, w * 0.06, h * 0.84); g.fillRect(x - w * 0.42, y - h * 0.02, w * 0.84, h * 0.04);
  }, colors.window, { rim: 0.5, lip: 0.4, shadow: 0.5 });
  P.draw((g) => { g.fillStyle = rgba('#fff6d8', 0.45); g.fillRect(x - w * 0.42, y + h * 0.14, w * 0.84, h * 0.24); });
};
// 民宿主屋正面：石墙、木檐、窗、青绿木门、门牌
const paintFront = (colors, { windows = 2, wallH = 3.4 } = {}) => (P) => {
  const { box, U } = P;
  P.gradient(shade(colors.wall, 0.07), shade(colors.wall, -0.12), 0.5); P.felt(0.85);
  stones(P, box.x0, box.y0, box.x1, Math.min(wallH, box.y1) * 0.96, colors.stone, 5);
  P.layer((g) => g.fillRect(box.x0 - 1, wallH - U * 0.13, box.w + 2, U * 0.15), shade(colors.wood, -0.25), { rim: 0.75 });
  for (let i = 0; i < windows; i++) {
    const w = Math.min(box.w / windows * 0.34, U * 0.5);
    paneWindow(P, box.x0 + box.w * (i + 0.5) / windows, wallH * 0.46, w, w * 1.15, colors);
  }
  const dw = U * 0.46, dh = wallH * 0.6, dx = box.x0 + box.w * 0.5 - dw / 2, dy = box.y0;
  P.layer((g) => g.fillRect(dx - U * 0.05, dy, dw + U * 0.1, dh + U * 0.06), shade(colors.wall, 0.12), { rim: 0.8 });
  P.layer((g) => { g.fillStyle = colors.door; g.fillRect(dx, dy, dw, dh); }, colors.door, { rim: 0.6, lip: 0.5 });
  P.draw((g) => {
    g.fillStyle = shade(colors.door, -0.35);
    for (let k = 0; k < 3; k++) g.fillRect(dx + dw * 0.13, dy + dh * (0.16 + k * 0.24), dw * 0.74, dh * 0.028);
    g.fillStyle = colors.window; g.beginPath(); g.arc(dx + dw * 0.84, dy + dh * 0.52, U * 0.028, 0, 7); g.fill();
  });
  // 门牌：一块小木牌 + 一栋小房子的记号（不写字）
  P.layer((g) => { g.fillStyle = colors.cream; g.fillRect(box.x0 + box.w * 0.5 - U * 0.17, wallH * 0.76, U * 0.34, U * 0.14); }, colors.cream, { rim: 0.7 });
  P.draw((g) => {
    g.fillStyle = shade(colors.ink, 0.12);
    const cx = box.x0 + box.w * 0.5, cy = wallH * 0.83, s = U * 0.05;
    g.fillRect(cx - s * 0.7, cy - s * 0.5, s * 1.4, s * 1.0);
    g.beginPath(); g.moveTo(cx - s, cy - s * 0.35); g.lineTo(cx, cy + s * 0.5); g.lineTo(cx + s, cy - s * 0.35); g.closePath(); g.fill();
  });
  P.innerShade(shade(colors.wall, -0.62), { alpha: 0.28, blurPx: 10 });
};
const paintGable = (colors, { wallH = 3.4 } = {}) => (P) => {
  const { box, U } = P;
  P.gradient(shade(colors.wall, 0.05), shade(colors.wall, -0.14), 0.5); P.felt(0.85);
  stones(P, box.x0, box.y0, box.x1, Math.min(wallH, box.y1) * 0.9, colors.stone, 4);
  paneWindow(P, box.x0 + box.w * 0.5, wallH * 0.56, U * 0.3, U * 0.34, colors);
  P.innerShade(shade(colors.wall, -0.62), { alpha: 0.3, blurPx: 9 });
};
// 红褐瓦坡：一排排叠瓦，每排一整层，瓦口带浅色纸芯
const paintRoof = (colors, { rows = 6 } = {}) => (P) => {
  const { box, r } = P, c = colors.roof;
  P.gradient(shade(c, 0.09), shade(c, -0.11), 0);
  const rh = box.h / rows, tones = [c, shade(c, -0.13), shade(c, 0.09)];
  for (let k = 0; k < rows; k++) {
    const yb = box.y0 + k * rh, tw = (box.x1 - box.x0) / (6 + (k % 2)), rad = tw / 2, off = (k % 2) * tw * 0.5;
    P.layer((g) => {
      for (let i = -1; i <= 7; i++) {
        const x = box.x0 + i * tw + off;
        g.fillStyle = tones[Math.floor(r() * 3)];
        g.beginPath(); g.moveTo(x, box.y1 + rh); g.lineTo(x, yb + rad * 0.85);
        g.arc(x + rad, yb + rad * 0.85, rad, Math.PI, Math.PI * 2, false);
        g.lineTo(x + tw, box.y1 + rh); g.closePath(); g.fill();
      }
    }, c, { rim: 0.8, lip: 0.45, shade: 0.45, depth: 0.8 });
  }
  P.layer((g) => g.fillRect(box.x0 - 1, box.y1 - box.h * 0.09, box.w + 2, box.h * 0.09 + 1), shade(c, -0.32), { rim: 0.75 });
  P.innerShade(shade(c, -0.62), { alpha: 0.26, blurPx: 8 });
};
const paintWood = (wood, { planks = 3, vertical = false } = {}) => (P) => {
  const { box } = P;
  P.gradient(shade(wood, 0.08), shade(wood, -0.12), vertical ? 0 : 0.5); P.felt(0.7);
  P.layer((g) => {
    for (let i = 0; i < planks; i++) {
      const a = i / planks, b = (i + 1) / planks;
      g.fillStyle = i % 2 ? shade(wood, -0.07) : shade(wood, 0.05);
      if (vertical) g.fillRect(box.x0 + box.w * a + box.w * 0.008, box.y0 - 1, box.w * (b - a) - box.w * 0.016, box.h + 2);
      else g.fillRect(box.x0 - 1, box.y0 + box.h * a + box.h * 0.01, box.w + 2, box.h * (b - a) - box.h * 0.02);
    }
  }, wood, { lip: 0.65, depth: 0.7 });
  P.marks('tick', { color: shade(wood, -0.45), alpha: 0.3, size: 0.05, density: 0.7, angle: vertical ? 1.5 : 0.05 });
  P.innerShade(shade(wood, -0.6), { alpha: 0.3, blurPx: 8 });
};
const paintFoliage = (leaf, { bands = 2, berries = null } = {}) => (P) => {
  const { box, U } = P;
  P.gradient(shade(leaf, 0.09), shade(leaf, -0.17), 0.5); P.felt(0.9);
  for (let b = 0; b < bands; b++) {
    const y = box.y0 + box.h * (0.12 + b * 0.38);
    P.layer((g) => {
      const n = Math.max(3, Math.round(box.w / U * 2.6));
      for (let i = 0; i < n; i++) {
        const x = box.x0 + box.w * (i + 0.5) / n + box.w * 0.028 * Math.sin(i * 2.1);
        g.fillStyle = shade(leaf, b % 2 ? 0.12 : -0.08);
        g.beginPath(); g.ellipse(x, y + box.h * (0.08 + 0.05 * Math.sin(i * 1.7)), box.w / n * 0.62, box.h * 0.17, 0.1 * Math.sin(i), 0, 7); g.fill();
      }
    }, leaf, { lip: 0.6, depth: 0.7, rim: b ? 0.4 : 0 });
  }
  P.marks('leaf', { color: shade(leaf, 0.32), alpha: 0.5, size: 0.09, density: 1.4 });
  P.marks('leaf', { color: shade(leaf, -0.4), alpha: 0.42, size: 0.07, density: 1.0 });
  if (berries) P.marks('dot', { color: berries, alpha: 0.7, size: 0.05, density: 0.6 });
  P.innerShade(shade(leaf, -0.7), { alpha: 0.34, blurPx: 9 });
};
const paintRock = (col) => (P) => {
  const { box } = P;
  P.gradient(shade(col, 0.14), shade(col, -0.1), 0.5); P.felt(0.8);
  P.layer((g) => {   // 受光的棱面
    g.fillStyle = shade(col, 0.2); g.beginPath();
    g.moveTo(box.x0 + box.w * 0.18, box.y1); g.lineTo(box.x0 + box.w * 0.62, box.y1);
    g.lineTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.3); g.closePath(); g.fill();
  }, shade(col, 0.18), { lip: 0.7, rim: 0.5 });
  P.layer((g) => {   // 背光的暗面
    g.fillStyle = shade(col, -0.2); g.beginPath();
    g.moveTo(box.x0 + box.w * 0.62, box.y1); g.lineTo(box.x1, box.y1);
    g.lineTo(box.x1 - box.w * 0.1, box.y0); g.lineTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.3); g.closePath(); g.fill();
  }, shade(col, -0.2), { lip: 0.4, rim: 0.4, shadow: 0 });
  P.marks('tick', { color: shade(col, -0.45), alpha: 0.34, size: 0.05, density: 0.8, angle: 1.2 });
  P.innerShade(shade(col, -0.65), { alpha: 0.32, blurPx: 8 });
};
const paintKelp = (P) => {
  P.gradient(shade(C.kelpB, 0.12), shade(C.kelp, -0.14), 0.4); P.felt(1);
  P.marks('wave', { color: shade(C.kelpB, 0.26), alpha: 0.55, size: 0.07, density: 1.4 });
  P.marks('tick', { color: shade(C.kelp, -0.35), alpha: 0.4, size: 0.05, density: 0.8, angle: 1.4 });
  P.innerShade(shade(C.kelp, -0.6), { alpha: 0.32, blurPx: 7 });
};

// ---- 4. 这个世界的物件（每一种都按材质模型造：切、折、叠、插，不是贴图） ----
let pinLeaf = C.pine;
const K = {
  // 海滨黑松：插接十字；树冠是分层的针叶团，树干从冠下伸到地面
  pine: () => {
    const h = between(7.6, 10.2), w = h * 0.6;
    const pts = P2.roughen(P2.fromDrawing((g) => {
      const cy = h * 0.72, rx = w / 2, ry = h * 0.3;
      for (let i = 0; i < 7; i++) {   // 七个交叠的针叶团，并成一片树冠
        const a = -Math.PI * 0.9 + Math.PI * 1.8 * i / 6, k = 0.55;
        D.ell(g, Math.cos(a) * rx * k * 0.9, cy + Math.sin(a) * ry * k * 0.85, rx * 0.52, ry * 0.62, a * 0.2);
      }
      D.ell(g, 0, cy + ry * 0.28, rx * 0.66, ry * 0.6);
      D.rect(g, -w * 0.052, 0, w * 0.104, h * 0.58);
    }, { w: w + 0.6, h: h + 0.4, res: 70 }), rnd, { amp: 0.015 });
    return [pts, (P) => {
      const { box } = P;
      paintFoliage(pinLeaf, { bands: 3 })(P);
      P.layer((g) => {   // 树干：一条窄长的纸，冠下到地面
        g.fillStyle = C.wood;
        const cx = (box.x0 + box.x1) / 2, bw = box.w * 0.032;
        g.beginPath(); g.moveTo(cx - bw, box.y0 - 1); g.lineTo(cx + bw, box.y0 - 1);
        g.lineTo(cx + bw * 0.7, box.y0 + box.h * 0.44); g.lineTo(cx - bw * 0.9, box.y0 + box.h * 0.46); g.closePath(); g.fill();
      }, C.wood, { rim: 0.5, lip: 0.5, depth: 0.5 });
      P.draw((g) => { const cx = (box.x0 + box.x1) / 2, bw = box.w * 0.032; g.fillStyle = shade(C.wood, -0.4); for (let k = 0; k < 5; k++) g.fillRect(cx - bw, box.y0 + box.h * (0.05 + k * 0.07), bw * 2, box.h * 0.011); });
    }];
  },
  // 灌木 / 草丛：低矮的圆丘卡（正面看，不是插片）
  shrub: () => { const w = between(4, 5.2); return [P2.roughen(P2.shape.mound(rnd, { w, h: w * 0.6, lobes: 9, depth: 0.14 }), rnd), paintFoliage(C.turf, { bands: 2 })]; },
  grass: () => { const w = between(3, 3.8); return [P2.roughen(P2.shape.mound(rnd, { w, h: w * 0.68, lobes: 11, depth: 0.26 }), rnd), paintFoliage('#8f9a5e', { bands: 1 })]; },
  // 海带垛：几片卷曲的墨绿叶子
  kelp: () => {
    const w = between(2.6, 3.4), h = w * 0.92;
    return [P2.roughen(P2.fromDrawing((g) => {
      for (let k = 0; k < 4; k++) {
        const bx = (k - 1.5) * w * 0.2, l = h * (0.66 + rnd() * 0.34);
        g.beginPath(); g.moveTo(bx, 0);
        g.bezierCurveTo(bx - w * 0.17, l * 0.4, bx + w * 0.15, l * 0.7, bx + w * 0.05, l);
        g.bezierCurveTo(bx + w * 0.17, l * 0.7, bx - w * 0.07, l * 0.4, bx + w * 0.1, 0);
        g.closePath(); g.fill();
      }
    }, { w: w + 0.5, h: h + 0.3, res: 60 }), rnd), paintKelp];
  },
  // 礁石：趴着的半十字，一块受光棱面 + 一块暗面
  rock: () => { const w = between(3.8, 5.4); return [P2.roughen(P2.shape.mound(rnd, { w, h: w * 0.58, lobes: 4, depth: 0.12 }), rnd), paintRock(C.rock)]; },
  boulder: () => { const w = between(6.5, 8.5); return [P2.roughen(P2.shape.mound(rnd, { w, h: w * 0.62, lobes: 5, depth: 0.1 }), rnd), paintRock(shade(C.rock, -0.06))]; },
  // 木箱 / 木桶 / 浮子：院子里的道具
  crate: () => [P2.fromDrawing((g) => { D.rect(g, -0.5, 0, 1, 0.86, 0.03); }, { w: 1.1, h: 0.95 }), paintWood(C.woodB, { planks: 3 })],
  barrel: () => [P2.fromDrawing((g) => { D.rect(g, -0.42, 0, 0.84, 1.0, 0.16); D.rect(g, -0.46, 0.76, 0.92, 0.08); D.rect(g, -0.46, 0.16, 0.92, 0.08); }, { w: 1.0, h: 1.14 }), paintWood(shade(C.wood, -0.04), { planks: 4, vertical: true })],
  buoy: () => [P2.roughen(P2.shape.radial(rnd, { rx: 0.5, ry: 0.62, cy: 0.6, lobes: 5, depth: 0.06, wobble: 0.03 }), rnd), (P) => {
    P.gradient(shade(C.buoy, 0.14), shade(C.buoy, -0.16), 0.4); P.felt(0.6);
    P.layer((g) => { const { box } = P; g.fillStyle = C.cream; g.fillRect(box.x0 - 1, box.y0 + box.h * 0.42, box.w + 2, box.h * 0.16); }, C.cream, { rim: 0.7 });
    P.innerShade(shade(C.buoy, -0.6), { alpha: 0.3, blurPx: 6 });
  }],
  // 花：几朵平原野花，一小丛（画面里的暖点）
  flowers: () => [P2.roughen(P2.shape.mound(rnd, { w: 3.2, h: 1.6, lobes: 9, depth: 0.2 }), rnd), (P) => {
    const { box } = P;
    paintFoliage('#7f8f56', { bands: 0 })(P);
    P.layer((g) => {
      for (let i = 0; i < 7; i++) {
        const x = box.x0 + box.w * (0.14 + 0.72 * i / 6), y = box.y0 + box.h * (0.52 + 0.3 * Math.sin(i * 2.3));
        g.fillStyle = i % 3 === 0 ? C.cream : (i % 3 === 1 ? shade(C.buoy, 0.1) : '#e8c25a');
        g.beginPath(); g.arc(x, y, box.w * 0.055, 0, 7); g.fill();
      }
    }, C.cream, { rim: 0.6, lip: 0.5 });
    P.draw((g) => { g.fillStyle = '#fff6dc'; for (let i = 0; i < 7; i++) { const x = box.x0 + box.w * (0.14 + 0.72 * i / 6), y = box.y0 + box.h * (0.52 + 0.3 * Math.sin(i * 2.3)); g.beginPath(); g.arc(x - box.w * 0.014, y + box.w * 0.012, box.w * 0.016, 0, 7); g.fill(); } });
  }],
  // 晾鱼架：两柱一梁 + 挂着的小鱼（一根根，垂下来）
  rack: () => {
    const w = between(4.4, 5.2), h = w * 0.84;
    const pts = P2.fromDrawing((g) => {
      D.rect(g, -w / 2, 0, 0.16, h); D.rect(g, w / 2 - 0.16, 0, 0.16, h); D.rect(g, -w / 2, h - 0.18, w, 0.18);
      const n = 5;
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + w * (i + 0.5) / n, l = h * (0.28 + rnd() * 0.18);
        D.ell(g, x, h - 0.18 - l * 0.5, 0.1, l * 0.5); D.poly(g, [[x - 0.09, h - 0.2], [x + 0.09, h - 0.2], [x, h - 0.1]]);
      }
    }, { w: w + 0.3, h: h + 0.2 });
    return [pts, (P) => {
      const { box } = P;
      paintWood(C.wood, { planks: 2 })(P);
      P.layer((g) => {   // 挂着的鱼干：一层浅色的纸
        const n = 5;
        for (let i = 0; i < n; i++) {
          const x = box.x0 + box.w * (i + 0.5) / n, l = box.h * (0.28 + 0.12 * Math.sin(i * 1.9));
          g.fillStyle = shade('#cdbba0', i % 2 ? 0.06 : -0.05);
          g.beginPath(); g.ellipse(x, box.y0 + box.h * 0.72 - l * 0.5, box.w * 0.028, l * 0.5, 0, 0, 7); g.fill();
        }
      }, '#cdbba0', { rim: 0.75, lip: 0.55 });
      P.marks('scale', { color: shade('#cdbba0', -0.3), alpha: 0.35, size: 0.06, region: { x0: box.x0, x1: box.x1, y0: box.y0 + box.h * 0.3, y1: box.y0 + box.h * 0.7 } });
    }];
  },
  // 沙滩伞：斜插的纸伞，伞面交替色块
  parasol: () => {
    const w = between(4.6, 5.4), h = w * 1.05;
    return [P2.fromDrawing((g) => {
      g.beginPath(); g.moveTo(-w / 2, h * 0.55);
      for (let i = 0; i <= 8; i++) { const a = Math.PI - Math.PI * i / 8; g.lineTo(w / 2 * Math.cos(a), h * 0.55 + Math.sin(a) * h * 0.42); }
      g.closePath(); g.fill();
      D.rect(g, -0.06, 0, 0.12, h * 0.58);
    }, { w: w + 0.3, h: h + 0.2 }), (P) => {
      const { box } = P;
      P.gradient(shade(C.cream, 0.05), shade(C.cream, -0.14), 0.5); P.felt(0.7);
      P.layer((g) => {
        for (let i = 0; i < 4; i += 2) {
          g.fillStyle = C.buoy; g.beginPath(); g.moveTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.55);
          g.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.55, box.w * 0.5, Math.PI + Math.PI * i / 4, Math.PI + Math.PI * (i + 1) / 4); g.closePath(); g.fill();
        }
      }, C.buoy, { rim: 0.6, lip: 0.5 });
      P.layer((g) => { g.fillStyle = C.wood; g.fillRect(box.x0 + box.w * 0.47, box.y0 - 1, box.w * 0.06, box.h * 0.58); }, C.wood, { rim: 0.6 });
      P.innerShade('#4a3418', { alpha: 0.26, blurPx: 8 });
    }];
  },
  // 躺椅：一把低矮的木头躺椅
  lounger: () => [P2.fromDrawing((g) => {
    D.rect(g, -1.1, 0.06, 2.2, 0.18, 0.05);
    D.poly(g, [[-1.05, 0.24], [-0.55, 0.24], [-0.85, 0.95], [-1.2, 0.9]]);
    D.rect(g, 0.85, 0, 0.14, 0.5); D.rect(g, -1.05, 0, 0.14, 0.5);
  }, { w: 2.5, h: 1.1 }), paintWood(C.woodB, { planks: 2 })],
  // 招牌：插在地上的木牌，牌面一栋小房子的记号
  sign: () => [P2.fromDrawing((g) => { D.rect(g, -0.06, 0, 0.12, 1.5); D.rect(g, -0.68, 1.3, 1.36, 0.62, 0.06); }, { w: 1.5, h: 2.05 }), (P) => {
    const { box } = P;
    paintWood(C.wood, { planks: 1 })(P);
    P.layer((g) => { g.fillStyle = C.cream; g.fillRect(box.x0 + box.w * 0.18, box.y0 + box.h * 0.66, box.w * 0.64, box.h * 0.24); }, C.cream, { rim: 0.7 });
    P.draw((g) => {
      g.fillStyle = shade(C.ink, 0.15);
      const cx = box.x0 + box.w * 0.5, cy = box.y0 + box.h * 0.78, s = box.w * 0.1;
      g.fillRect(cx - s * 0.7, cy - s * 0.55, s * 1.4, s * 1.1);
      g.beginPath(); g.moveTo(cx - s, cy - s * 0.4); g.lineTo(cx, cy + s * 0.5); g.lineTo(cx + s, cy - s * 0.4); g.closePath(); g.fill();
    });
  }],
  // 渔网：挂在架子上的、带网眼的纸片
  net: () => [P2.roughen(P2.fromDrawing((g) => {
    g.beginPath(); g.moveTo(-1.1, 0.1); g.quadraticCurveTo(0, -0.18, 1.1, 0.1);
    g.lineTo(1.1, 1.3); g.quadraticCurveTo(0, 1.02, -1.1, 1.3); g.closePath(); g.fill();
  }, { w: 2.4, h: 1.6 }), rnd), (P) => {
    P.gradient(shade('#9a8f76', 0.1), shade('#9a8f76', -0.2), 0.5); P.felt(0.8);
    P.marks('panel', { color: shade('#9a8f76', -0.35), alpha: 0.5, size: 0.09, density: 1.1 });
    P.innerShade('#3a2a18', { alpha: 0.3, blurPx: 6 });
  }],
  // 渔船：船身 + 桅杆 + 一张帆（半十字，给一点厚度）
  boat: () => {
    const w = between(4.6, 5.6), h = w * 0.86;
    return [P2.roughen(P2.fromDrawing((g) => {
      g.beginPath(); g.moveTo(-w / 2, h * 0.24); g.quadraticCurveTo(-w * 0.42, 0, 0, 0);
      g.quadraticCurveTo(w * 0.42, 0, w / 2, h * 0.24); g.closePath(); g.fill();
      D.rect(g, -w * 0.018, h * 0.22, w * 0.036, h * 0.66);
      D.poly(g, [[0, h * 0.9], [w * 0.32, h * 0.3], [0, h * 0.3]]);
    }, { w: w + 0.4, h: h + 0.2 }), rnd), (P) => {
      const { box } = P;
      P.gradient(shade(C.cream, 0.06), shade(C.cream, -0.14), 0.4); P.felt(0.7);
      P.layer((g) => {   // 船身：一条深色的带子
        g.fillStyle = shade(C.roof, -0.08);
        g.fillRect(box.x0 + box.w * 0.03, box.y0 + box.h * 0.1, box.w * 0.94, box.h * 0.1);
      }, shade(C.roof, -0.08), { rim: 0.7, lip: 0.55 });
      P.layer((g) => {   // 帆：一块暖白的纸，压着两道横缝
        g.fillStyle = shade(C.cream, 0.04);
        g.beginPath(); g.moveTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.86);
        g.lineTo(box.x0 + box.w * 0.8, box.y0 + box.h * 0.26); g.lineTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.26); g.closePath(); g.fill();
      }, C.cream, { rim: 0.8, lip: 0.6 });
      P.draw((g) => { g.strokeStyle = shade(C.cream, -0.3); g.lineWidth = 1.4; for (let k = 1; k < 3; k++) { const y = box.y0 + box.h * (0.26 + k * 0.18); g.beginPath(); g.moveTo(box.x0 + box.w * 0.52, y); g.lineTo(box.x0 + box.w * 0.52 + (box.w * 0.3) * (0.86 - (0.26 + k * 0.18)) / 0.6, y); g.stroke(); } });
      P.innerShade('#4a3418', { alpha: 0.28, blurPx: 8 });
    }];
  },
  // 灯塔顶的灯室（单独放，坐在塔顶）
  lantern: () => [P2.fromDrawing((g) => { D.rect(g, -1.0, 0, 2.0, 1.5, 0.05); D.poly(g, [[-1.2, 1.45], [0, 2.05], [1.2, 1.45]]); D.rect(g, -1.05, 1.3, 2.1, 0.12); }, { w: 2.5, h: 2.3 }), (P) => {
    const { box } = P;
    P.gradient(shade(C.cream, 0.1), shade(C.cream, -0.14), 0.4); P.felt(0.7);
    P.glow((g) => { g.fillStyle = '#fff4d2'; g.fillRect(box.x0 + box.w * 0.16, box.y0 + box.h * 0.12, box.w * 0.68, box.h * 0.5); });
    P.layer((g) => { g.fillStyle = C.window; g.fillRect(box.x0 + box.w * 0.16, box.y0 + box.h * 0.12, box.w * 0.68, box.h * 0.5); }, C.window, { rim: 0.6, lip: 0.5 });
    P.layer((g) => { g.fillStyle = shade(C.roofB, -0.05); g.beginPath(); g.moveTo(box.x0 - 1, box.y0 + box.h * 0.62); g.lineTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.95); g.lineTo(box.x1 + 1, box.y0 + box.h * 0.62); g.closePath(); g.fill(); }, shade(C.roofB, -0.05), { rim: 0.8 });
    P.draw((g) => { g.fillStyle = shade(C.ink, 0.1); for (const k of [0.3, 0.5, 0.7]) g.fillRect(box.x0 + box.w * k, box.y0 + box.h * 0.14, box.w * 0.03, box.h * 0.46); });
  }],
};

// ---- 5. 地标构件 ----
// 海带架：长岛的地标之一（两柱一梁 + 垂下来的墨绿海带）
function kelpRack(x, z, { w = 7.2, h = 3.9, yaw = 0 } = {}) {
  const pw = 0.52;                                   // 立柱必须有厚度，否则远看只剩一根横梁，像浮在空中
  const posts = P2.fromDrawing((g) => {
    D.rect(g, -w / 2, 0, pw, h); D.rect(g, w / 2 - pw, 0, pw, h);
    D.rect(g, -w / 2 - 0.15, h - 0.34, w + 0.3, 0.34);              // 顶梁
    D.rect(g, -w / 2, h * 0.52, w, 0.2);                            // 中横杆
    D.rect(g, -w / 2, 0.06, w, 0.26);                               // 落地横撑
    D.poly(g, [[-w / 2, 0.3], [-w / 2 + pw, 0.3], [w / 2 - pw * 1.6, h * 0.5], [w / 2 - pw * 2.5, h * 0.5]]);
    D.poly(g, [[w / 2, 0.3], [w / 2 - pw, 0.3], [-w / 2 + pw * 1.6, h * 0.5], [-w / 2 + pw * 2.5, h * 0.5]]);
  }, { w: w + 0.6, h: h + 0.4 });
  const strands = P2.fromDrawing((g) => {
    const n = 13;
    for (let i = 0; i < n; i++) {
      const sx = -w / 2 + w * (i + 0.5) / n, len = h * (0.26 + rnd() * 0.3), sw = w * 0.05;
      g.beginPath(); g.moveTo(sx - sw, h - 0.3);
      g.bezierCurveTo(sx - sw * 1.7, h - 0.3 - len * 0.5, sx + sw * 1.2, h - 0.3 - len * 0.78, sx + sw * 0.35, h - 0.3 - len);
      g.bezierCurveTo(sx + sw * 1.8, h - 0.3 - len * 0.7, sx - sw * 0.8, h - 0.3 - len * 0.38, sx + sw, h - 0.3);
      g.closePath(); g.fill();
    }
  }, { w: w + 0.4, h: h + 0.3 });
  const node = layeredCard([
    { pts: posts, paint: paintWood(C.wood, { planks: 1 }), z: 0 },
    { pts: strands, paint: paintKelp, z: 0.45 },
  ], H.cardOpts(x, z, 1, null, RES));
  return popup(null, null, { node, height: h, x, z, yaw, sway: 0.22, solid: 1.0 });
}
// 民宿：箱折的实体（石墙 + 红瓦 + 烟囱），走进去是实体的
function islandHouse(x, z, { w = 6.2, d = 4.8, wallH = 3.4, roofH = 2.5, yaw = 0, seed = 11, roof = C.roof, windows = 2 } = {}) {
  const colors = { wall: C.wall, stone: C.stone, roof, window: C.window, door: C.door, wood: C.wood, ink: C.ink, cream: C.cream };
  const print = H.cardOpts(x, z, 1, null, RES);
  const g = boxFold({ w, d, wallH, roofH, seed, paper: H.paper, print, holes: {},
    paints: { front: paintFront(colors, { windows, wallH }), gable: paintGable(colors, { wallH }), roof: paintRoof(colors) } });
  // 屋脊上的砖烟囱（骑在屋顶上，跟着屋顶一起折平）
  const cw = w * 0.11, chH = roofH * 0.72;
  const ch = makeCard(P2.shape.rect(cw, chH), { paper: H.paper, thickness: 0.08, edgeWidth: 0.06, back: 'kraft', seed: seed + 5, folds: ['bottom'],
    pxPerUnit: print.pxPerUnit ?? 64, effects: print.effects ?? 1,
    paint: (P) => {
      P.gradient(shade(C.roofB, 0.06), shade(C.roofB, -0.2), 0.5); P.felt(0.8);
      P.marks('brick', { color: shade(C.roofB, -0.42), alpha: 0.5, size: 0.16 });
      P.layer((g2) => { g2.fillStyle = shade(C.stone, -0.1); g2.fillRect(P.box.x0 - 1, P.box.y1 - P.box.h * 0.14, P.box.w + 2, P.box.h * 0.14 + 1); }, C.stone, { rim: 0.8 });
    } });
  ch.position.set(-w * 0.22, -roofH * 0.16, 0);
  g.userData.ridge.add(ch);
  g.userData.chimneyTop = { object: ch, offset: [0, chH * 1.05, 0] };
  const h = popup(null, null, { node: g, height: wallH + roofH, x, z, yaw, solid: w * 0.42 });
  H.glowing(g);
  if (g.userData.chimneyTop) LIFE.chimneys.push(g.userData.chimneyTop);
  H.lamp(x + Math.sin(yaw) * (d * 0.55), wallH * 0.8, z + Math.cos(yaw) * (d * 0.55), 0.8, 10);
  return h;
}
// 远处的地形：几层叠起来的山脊卡（高度只来自叠卡，不来自抬高的地块）
function hillock(x, z, { w = 4.2, h = 4.6, n = 4, col = C.turf, yaw = 0, lean = 0.2 } = {}) {
  const layers = Array.from({ length: n }, (_, k) => ({
    pts: P2.roughen(P2.shape.hill(rnd, { w: w * (1 - k * 0.09), h: h * (1 - k * 0.17), bumps: 3 }), rnd, { amp: 0.02 }),
    paint: (P) => {
      const c = shade(col, -0.18 + k * 0.12);
      P.gradient(shade(c, 0.1), shade(c, -0.14), 0.5); P.felt(0.9);
      P.marks('leaf', { color: shade(c, 0.28), alpha: 0.4, size: 0.08, density: 0.8 });
      P.marks('tick', { color: shade(c, -0.35), alpha: 0.3, size: 0.05, density: 0.7, angle: 1.2 });
      P.layer((g) => { g.fillStyle = shade(c, 0.24); g.fillRect(P.box.x0 - 1, P.box.y1 - P.box.h * 0.06, P.box.w + 2, P.box.h * 0.06); }, shade(c, 0.24), { rim: 0.7 });
      P.innerShade(shade(c, -0.6), { alpha: 0.3, blurPx: 9 });
    },
    d: k * 0.5,
  }));
  return popup(null, null, { node: layeredCard(layers, H.cardOpts(x, z, 1, null, RES)), height: h, x, z, yaw, solid: w * 0.4 });
}
// 礁石丛：3-5 张高瘦的斜卡，一块受光面、一块背光面
function rockOutcrop(x, z, { n = 4, col = C.rock, scale = 1 } = {}) {
  for (let k = 0; k < n; k++) {
    const h = (3 + rnd() * 2.2) * scale * (k === 1 ? 1.25 : 1), w = h * (0.4 + rnd() * 0.14);
    popup(P2.roughen(P2.shape.mound(rnd, { w, h, lobes: 4, depth: 0.14 }), rnd), paintRock(shade(col, (rnd() - 0.5) * 0.14)), {
      x: x + (k - (n - 1) / 2) * w * 0.55, z: z + (k % 2) * 0.6 - k * 0.15, yaw: (rnd() - 0.5) * 0.5, solid: w * 0.42 });
  }
}
// 一组：4-8 件不同的东西紧挨着放（最大的一件在后），从远到近排
const BACK_TO_FRONT = ['shrub', 'grass', 'kelp', 'flowers', 'net', 'rock', 'rack', 'crate', 'barrel', 'buoy', 'lounger', 'parasol', 'sign', 'boat'];
function group(x, z, kinds, size = 1, ok = free) {
  const rank = (k) => { const i = BACK_TO_FRONT.indexOf(k); return i < 0 ? BACK_TO_FRONT.length : i; };
  kinds = kinds.slice().sort((a, b) => rank(a) - rank(b));
  clusterLayout(x, z, { n: kinds.length, size: size * 5.5, seed: Math.round(x * 13 + z * 7) & 1023 }).forEach((c, i) => {
    if (!ok(c.x, c.z, 0.2)) return;
    const k = kinds[i];
    if (!K[k]) return;
    popup(...K[k](), { x: c.x, z: c.z, yaw: c.yaw, scale: c.scale * size, sway: ['shrub', 'grass', 'kelp', 'flowers'].includes(k) ? 0.55 : 0 });
  });
}

// ---- 6. 人：戴草帽的民宿老板，3D 纸模型（每件正面卡 + 后面一张侧面卡成 T 字；手脚挂在髋/肩转轴上） ----
const heroDoll = () => {
  const g = new H.THREE.Group(), body = new H.THREE.Group(); g.add(body);
  const PROFILE = -Math.PI / 2, T = 0.05, GAP = 0.03, SIDE = 0.01;
  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = 'mirror', name = '', cut = null } = {}) => {
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.04, pxPerUnit: 64, seed, back, folds: [], geomPts: cut });
    m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m;
  };
  const ext = ([pts]) => pts.reduce((e, [x, y]) => ({ x0: Math.min(e.x0, x), x1: Math.max(e.x1, x), y0: Math.min(e.y0, y), y1: Math.max(e.y1, y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  const behind = (piece, z0) => z0 - T / 2 - GAP - ext(piece).x1;
  const band = (pts, lo, hi, k = 1) => [[lo, 1], [hi, -1]].reduce((poly, [v, s]) => {
    const out = [], ok = (p) => s * (p[k] - v) >= 0;
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length];
      if (ok(a)) out.push(a);
      if (ok(a) !== ok(b)) { const t = (v - a[k]) / (b[k] - a[k]); out.push(k ? [a[0] + (b[0] - a[0]) * t, v] : [v, a[1] + (b[1] - a[1]) * t]); }
    });
    return out;
  }, pts);
  const plain = (c) => (P) => { P.gradient(shade(c, 0.08), shade(c, -0.1), 0.5); P.felt(); P.innerShade(shade(c, -0.5), { alpha: 0.25, blurPx: 8 }); };
  const jacket = C.jacket, jacketSide = shade(C.jacket, -0.1), collar = C.cream, hat = C.hat, trousers = C.trousers, skin = C.skin, hair = C.hair;
  const Z = { hat: 0.17, face: 0.085, jacket: 0, legs: -0.17 };
  const jacketFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(jacket); D.rect(gg, -0.38, 0, 0.76, 1.28, 0.2);
    gg.fillStyle = ink(collar); D.poly(gg, [[-0.27, 1.28], [0.27, 1.28], [0.1, 1.06], [-0.1, 1.06]]);
    gg.fillStyle = ink(shade(jacket, -0.22), 'print'); D.rect(gg, -0.3, 0.16, 0.2, 0.2, 0.04); D.rect(gg, -0.38, 0.6, 0.76, 0.035);
    gg.fillStyle = ink(C.cream, 'print'); for (const cy of [0.96, 0.74, 0.44]) D.ell(gg, 0.04, cy, 0.032, 0.032);
  }, { w: 0.85, h: 1.3, name: 'jacket' });
  const jacketY = 0.8, jx = ext(jacketFront), jacketTop = jacketY + jx.y1;
  card(jacketFront, 401, { y: jacketY, z: Z.jacket, back: plain(shade(jacket, -0.07)), name: 'jacket' });
  const jacketSidePiece = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(jacketSide); D.rect(gg, -0.23, 0, 0.46, 1.24, 0.16);
    gg.fillStyle = ink(shade(jacket, -0.3), 'print'); D.rect(gg, -0.02, 0.05, 0.04, 1.1); D.rect(gg, 0.05, 0.2, 0.14, 0.16, 0.03);
  }, { w: 0.55, h: 1.3, name: 'jacket side' });
  const TORSO = 0.32, jacketSideZ = behind(jacketSidePiece, Z.jacket), jacketBack = Z.jacket - T / 2 - GAP - TORSO;
  card(jacketSidePiece, 402, { y: 0.82, z: jacketSideZ, ry: PROFILE, name: 'jacket side', cut: band(jacketSidePiece[0], jacketBack - jacketSideZ, 9, 0) });
  const legFront = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(trousers); D.rect(gg, -0.1, 0.2, 0.2, 0.78, 0.05); gg.fillStyle = ink('#2f2a20'); D.rect(gg, -0.12, 0, 0.24, 0.24, 0.07); }, { w: 0.3, h: 1.0, name: `leg ${i}` });
  const legSide = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(shade(trousers, -0.08)); D.rect(gg, -0.1, 0.2, 0.2, 0.78, 0.05); gg.fillStyle = ink('#2f2a20'); D.rect(gg, -0.1, 0, 0.3, 0.24, 0.08); }, { w: 0.45, h: 1.0, name: `leg ${i} side` });
  const hipX = ext(legFront(0)).x1 + T / 2 + SIDE;
  const legs = [-hipX, hipX].map((x, i) => {
    const hip = new H.THREE.Group(); hip.position.set(x, 0.96, Z.legs); body.add(hip);
    const side = legSide(i);
    card(legFront(i), 410 + i, { y: -0.98, parent: hip, name: `leg ${i}` });
    card(side, 420 + i, { y: -0.98, z: behind(side, 0), ry: PROFILE, parent: hip, name: `leg ${i} side` });
    return hip;
  });
  const face = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(skin); D.ell(gg, 0, 0.38, 0.35, 0.37);
    gg.fillStyle = ink(hair, 'print'); D.rect(gg, -0.29, 0.5, 0.58, 0.12, 0.06);
    gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, -0.12, 0.35, 0.038, 0.048); D.ell(gg, 0.12, 0.35, 0.038, 0.048);
    gg.fillStyle = ink('#c9845a', 'print'); for (const fx of [-0.19, -0.15, 0.15, 0.19]) D.ell(gg, fx, 0.25, 0.014, 0.014);
    gg.fillStyle = ink('#8a3a22', 'print'); D.rect(gg, -0.065, 0.17, 0.13, 0.028, 0.014);
  }, { w: 0.78, h: 0.78, name: 'face' });
  card(face, 404, { y: 1.9, z: Z.face, back: plain(hair), name: 'face' });
  const hatY = 2.4, headY = 1.88;
  const headSide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(shade(skin, -0.04)); D.ell(gg, 0, 0.38, 0.33, 0.37);
    gg.fillStyle = ink(hair); D.ell(gg, -0.12, 0.44, 0.23, 0.31);
    gg.fillStyle = ink('#e0b896', 'print'); D.ell(gg, 0.02, 0.36, 0.058, 0.078);
    gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, 0.21, 0.35, 0.028, 0.043);
  }, { w: 0.72, h: 0.78, name: 'head side' });
  const headSideZ = behind(headSide, Z.face);
  card(headSide, 405, { y: headY, z: headSideZ, ry: PROFILE, name: 'head side', cut: band(headSide[0], jacketTop + GAP - headY, hatY - GAP - headY) });
  const hatPiece = (c, brim) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.rect(gg, -0.36, 0, 0.72, 0.34, 0.14);
    gg.fillStyle = ink(shade(c, -0.2)); D.ell(gg, 0, 0.02, 0.68 * brim, 0.09);
    gg.fillStyle = ink(C.buoy, 'print'); D.rect(gg, -0.36, 0.18, 0.72, 0.055);
  }, { w: 1.5, h: 0.62, name: 'hat' });
  card(hatPiece(hat, 1), 406, { y: hatY, z: Z.hat, name: 'hat' });
  const hatSide = hatPiece(shade(hat, -0.05), 0.98);
  card(hatSide, 407, { y: hatY, z: behind(hatSide, Z.face), ry: PROFILE, name: 'hat side' });
  const armArt = (c, name) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.rect(gg, -0.1, 0.14, 0.2, 0.64, 0.09);
    gg.fillStyle = ink(collar); D.rect(gg, -0.1, 0.14, 0.2, 0.09, 0.04);
    gg.fillStyle = ink(skin); D.ell(gg, 0, 0.08, 0.088, 0.078);
  }, { w: 0.3, h: 0.84, name });
  const shoulderX = jx.x1 + ext(armArt(jacket, 'arm')).x1 + SIDE;
  const arms = [-shoulderX, shoulderX].map((x, i) => {
    const sh = new H.THREE.Group(); sh.position.set(x, 1.98, Z.jacket); body.add(sh);
    const side = armArt(jacketSide, `arm ${i} side`);
    card(armArt(jacket, `arm ${i}`), 430 + i, { y: -0.8, parent: sh, name: `arm ${i}` });
    card(side, 440 + i, { y: -0.8, z: behind(side, 0), ry: PROFILE, parent: sh, name: `arm ${i} side` });
    return sh;
  });
  const bucket = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink('#8ea4a2'); D.poly(gg, [[-0.2, 0.05], [0.2, 0.05], [0.15, 0.42], [-0.15, 0.42]]);
    gg.fillStyle = ink('#6f8482'); D.rect(gg, -0.21, 0.38, 0.42, 0.06);
    gg.fillStyle = ink('#5a6d6b', 'print'); D.rect(gg, -0.19, 0.14, 0.38, 0.03); D.rect(gg, -0.18, 0.28, 0.36, 0.03);
  }, { w: 0.5, h: 0.5, name: 'bucket' });
  card(bucket, 450, { y: -0.78 - GAP - ext(bucket).y1, ry: PROFILE, parent: arms[1], name: 'bucket' });
  // 步态：相位随走过的距离推进；支撑相里腿角对距离线性，落地脚不打滑；手臂反向摆，拎桶那只摆得少
  const legLen = 0.98 * 1.25, stepLen = 1.2, R = stepLen / (2 * legLen);
  const leg = (ph, gait) => { const u = (ph / Math.PI) % 2, A = gait * R; if (u >= 1) return A * (3 - 2 * u); const e = u * u * (3 - 2 * u); return A * (2 * e - 1); };
  g.userData.stride = (walked, gait) => {
    const ph = walked / stepLen * Math.PI, l0 = leg(ph, gait), l1 = leg(ph + Math.PI, gait);
    legs[0].rotation.x = -l0; legs[1].rotation.x = -l1;
    arms[0].rotation.x = l0 * 0.66; arms[1].rotation.x = l1 * 0.66 * 0.35;
    body.position.y = Math.abs(Math.sin(ph)) * 0.05 * gait;
  };
  return g;
};

// ---- 7. 世界：地标、码头、院子，然后铺满 ----
const LIFE = { chimneys: [], flowers: [], floaters: [], creatures: [] };
const keepOut = [], mark = (x, z, r) => keepOut.push([x, z, r]);
const laneDist = (x, z) => { let d = 1e9; for (let s = -6; s <= 6; s += 0.25) d = Math.min(d, Math.hypot(x - laneX(z + s), s)); return d; };
const free = (x, z, m = 0) => x > shoreX(z) + 3.2 + m && laneDist(x, z) > 1.8 + m && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m);

const homes = [
  [laneX(-13) + 7.2, -13, { w: 6.6, d: 5.0, wallH: 3.5, roofH: 2.6, yaw: -0.16, roof: C.roof, windows: 2 }],
  [laneX(-4.5) + 8.4, -4.5, { w: 5.4, d: 4.2, wallH: 3.0, roofH: 2.2, yaw: -0.42, roof: C.roofC, windows: 2 }],
  [laneX(-21) + 4.6, -21, { w: 5.0, d: 4.0, wallH: 2.9, roofH: 2.1, yaw: 0.18, roof: C.roofB, windows: 1 }],
];

if (flags.TEST) {
  { const doll = heroDoll(); H.setHero(popup(null, null, { node: doll, height: 3.1, x: 2, z: -4, sway: 0.2, scale: 1.3 }), { stride: doll.userData.stride }); }
  popup(...K.pine(), { x: -4, z: -8, cross: true, sway: 0.8 });
  popup(...K.shrub(), { x: 6.5, z: -7, sway: 0.6 });
  popup(...K.rock(), { x: -1, z: -2.5, yaw: -0.2 });
  islandHouse(9, -11, { yaw: -0.3, seed: 79 });
} else buildWorld();

walk.block((x, z) => x < shoreX(z) + 0.5);   // 海是走不进去的

function buildWorld() {
  // 7a. 三栋民宿：顺着坡地错开，屋脊朝向各不相同（避免一排一模一样的房子）
  homes.forEach(([x, z, dims], i) => { islandHouse(x, z, { ...dims, seed: 61 + i * 7 }); mark(x, z, Math.max(dims.w, dims.d) * 0.6); });
  // 7b. 院子：每栋门口两三件不同的东西（一间屋子读起来才像有人住）
  const DOOR = [['sign', 'crate', 'shrub'], ['parasol', 'lounger', 'barrel'], ['rack', 'kelp', 'crate']];
  homes.forEach(([x, z, dims], i) => {
    const yaw = dims.yaw, u = dims.w / 2 + 1.6, v = dims.d / 2 + 1.4;
    const gx = x + u * Math.cos(yaw) + v * Math.sin(yaw), gz = z - u * Math.sin(yaw) + v * Math.cos(yaw);
    group(gx, gz, DOOR[i], 0.6, (px, pz) => laneDist(px, pz) > 1.6 && px > shoreX(pz) + 3.0);
    mark(gx, gz, 2.2);
  });
  // 7c. 上山的石阶：从石板路通向最高那栋民宿
  {
    const [hx, hz, dims] = homes[0];
    const sx = hx - dims.w / 2 - 1.4, sz = hz + 1.8;
    const st = stairs({ steps: 4, rise: 0.42, run: 1.05, w: 2.4, paper: H.paper, seed: 131,
      paints: {
        tread: paintWood(shade(C.stone, -0.06), { planks: 2 }),
        stringer: paintWood(C.wood, { planks: 1 }),
        riser: (P) => { P.gradient(shade(C.stone, 0.08), shade(C.stone, -0.16), 0.5); P.felt(0.8); P.marks('tick', { color: shade(C.stone, -0.4), alpha: 0.3, size: 0.05 }); },
      }, print: H.cardOpts(sx, sz) });
    popup(null, null, { node: st, height: 1.9, x: sx, z: sz, yaw: -0.4 });
    if (st.userData.walk) walk.add(st);
    mark(sx, sz, 2.3);
  }
  // 7d. 码头：一根根木桩撑着木栈道伸进海里（敞开构造，人能走上去）
  {
    const JW = 3.4, JD = 7.5, JH = 0.9, jx = PIER.x + 1.0, jz = PIER.z + 2.4;
    const posts = (w, h) => P2.fromDrawing((gg) => {
      D.rect(gg, -w / 2, h - 0.18, w, 0.18);
      const n = Math.max(2, Math.round(w / 1.15));
      for (let i = 0; i <= n; i++) D.rect(gg, -w / 2 + (n ? i * (w - 0.34) / n : 0), 0, 0.34, h);
    }, { w: w + 0.1, h: h + 0.06, name: 'pier posts' });
    const woodP = (n) => paintWood(C.wood, { planks: n, vertical: true });
    const pier = platform({ w: JW, d: JD, h: JH, paper: H.paper, seed: 141,
      facePts: posts(JW, JH), supportPts: posts(JW * 0.9, JH).map(([px, py]) => [px, py - JH]),
      paints: { face: woodP(1), deck: paintWood(C.woodB, { planks: 9, vertical: true }), support: woodP(1) }, print: H.cardOpts(jx, jz) });
    pier.name = 'pier';
    const j = popup(null, null, { node: pier, height: JH, x: jx, z: jz, level: true });
    walk.add(pier); H.spots.pier = [jx, jz, JW, JD, JH];
    for (const dx of [-JW / 2 + 0.4, JW / 2 - 0.4])
      popup(P2.shape.rect(0.24, 1.25), paintWood(shade(C.wood, -0.2), { planks: 1 }), { parent: pier.userData.deck, x: dx, z: 0.3, order: j.order + 0.5, solid: 0.12, wx: jx + dx, wz: jz + 0.3 });
    popup(...K.crate(), { parent: pier.userData.deck, x: 0.5, z: -2.2, scale: 0.9, order: j.order + 0.6, solid: 0.4, wx: jx + 0.5, wz: jz - 2.2 });
    popup(...K.barrel(), { parent: pier.userData.deck, x: -0.7, z: -4.2, scale: 0.85, order: j.order + 0.6, solid: 0.4, wx: jx - 0.7, wz: jz - 4.2 });
    mark(jx, jz, 5.4);
  }
  // 7e. 三条渔船：一条靠岸、两条搁在滩涂上
  for (const [x, z, yaw, sc] of [
    [shoreX(6) - 3.6, 6, 0.5, 1.3], [shoreX(19) - 2.8, 19, 0.28, 1.05], [shoreX(-2) - 3.0, -2, -0.4, 1.15],
    [shoreX(-14) - 7.5, -14, 0.62, 0.78], [shoreX(13) - 10.5, 13, -0.3, 0.66], [shoreX(-26) - 5.5, -26, 0.2, 0.72],
  ]) { popup(...K.boat(), { x, z, yaw, scale: sc, cross: 'half', sway: 0.3 }); mark(x, z, 3.2); }
  // 漂着的浮子串：一串橘红小浮子，在海面拉出一条线
  for (const [z0, z1] of [[2, -6], [-18, -30]]) {
    for (let z = z0; z >= z1; z -= 1.5)
      popup(...K.buoy(), { x: shoreX(z) - 4.6 - (z - z0) * 0.14, z, scale: 0.42, yaw: rnd() * 3, sway: 0.7 });
  }
  // 7f. 海带架三组：长岛的地标
  for (const [x, z, yaw, sc] of [
    [shoreX(-12) + 6.2, -12, -0.12, 1.0], [shoreX(-20) + 8.0, -20, 0.08, 0.92],
    [shoreX(-28) + 9.2, -28, -0.2, 0.86], [laneX(-6) + 5.4, -6, 0.14, 0.8],
    [laneX(-33) + 2.4, -33, -0.3, 0.9],
  ]) {
    kelpRack(x, z, { yaw, w: 7.2 * sc, h: 3.9 * sc }); mark(x, z, 4.6);
  }
  // 7g. 灯塔：十边形塔身（红白环带）+ 塔顶灯室，立在右上岬角
  {
    const lx = 26, lz = -34, r0 = 2.1, h = 10.5;
    const tower = prismFold(P2.shape.ngon(10, r0), { h, roof: 'none', center: true, paper: H.paper, seed: 151,
      paints: { wall: (P) => {
        P.gradient(shade(C.wall, 0.08), shade(C.wall, -0.12), 0.4); P.felt(0.85);
        P.layer((g) => { for (let k = 0; k < 3; k++) g.fillRect(P.box.x0 - 1, P.box.y0 + P.box.h * (0.16 + k * 0.28), P.box.w + 2, P.box.h * 0.11); }, C.buoy, { rim: 0.7, lip: 0.5 });
        stones(P, P.box.x0, P.box.y0, P.box.x1, P.box.y0 + P.box.h * 0.2, C.stone, 2);
        P.innerShade(shade(C.wall, -0.6), { alpha: 0.28, blurPx: 9 });
      } }, print: H.cardOpts(lx, lz) });
    popup(null, null, { node: tower, height: h, x: lx, z: lz, solid: r0, level: true });
    const lh = popup(...K.lantern(), { x: lx + 0.08, z: lz, height: 2.2, solid: 0.5, level: true });
    lh.group.position.y = h;
    H.glowing(lh.group); H.lamp(lx, h + 1.2, lz, 1.5, 26);
    mark(lx, lz, 5.4);
  }
  // 7h. 观景平台：坡上一小块木板台 + 两把沙滩伞（民宿客人看海的地方）
  {
    const vx = laneX(-18) - 2.2, vz = -18, vw = 5.0, vd = 3.4, vh = 1.0;
    const deck = platform({ w: vw, d: vd, h: vh, paper: H.paper, seed: 161,
      facePts: P2.fromDrawing((g) => { D.rect(g, -vw / 2, vh - 0.2, vw, 0.2); for (let i = 0; i <= 4; i++) D.rect(g, -vw / 2 + i * (vw - 0.2) / 4, 0, 0.2, vh); }, { w: vw + 0.1, h: vh + 0.06 }),
      paints: { face: paintWood(shade(C.wood, -0.18), { planks: 1 }), deck: paintWood(C.woodB, { planks: 8, vertical: true }), support: paintWood(shade(C.wood, -0.22), { planks: 1 }) },
      print: H.cardOpts(vx, vz) });
    const v = popup(null, null, { node: deck, height: vh, x: vx, z: vz, level: true, yaw: 0.2 });
    walk.add(deck);
    for (const [dx, dz] of [[-1.3, -0.7], [1.2, -0.9]])
      popup(...K.parasol(), { parent: deck.userData.deck, x: dx, z: dz, scale: 0.6, order: v.order + 0.5, solid: 0.3, wx: vx + dx, wz: vz + dz });
    mark(vx, vz, 4.2);
  }
  // 7i. 远处的坡与礁石（靠叠卡做出高度，不抬高地块）
  for (const [x, z, o] of [[34, -18, { col: C.turfB, yaw: -0.2 }], [-8, -40, { w: 4.6, h: 5.0, yaw: 0.3 }], [22, 8, { w: 3.8, h: 4.0, n: 3, col: C.turfB, yaw: -0.12 }], [-14, -31, { w: 4.2, h: 4.6, yaw: 0.15 }]])
    if (free(x, z, 1.5)) { hillock(x, z, o); mark(x, z, (o.w || 4.2) * 0.82); }
  for (const [x, z] of [[-8, 15], [10, -35], [30, 2], [-2, -46]]) if (free(x, z, 1)) { rockOutcrop(x, z, { n: 4, col: C.rock }); mark(x, z, 3.4); }
  // 7j. 花坛：民宿边上的一点暖色
  for (const [x, z] of [[laneX(-9) + 3.2, -9], [laneX(-17) + 4.6, -17], [laneX(-24) + 2.8, -24]]) {
    if (!free(x, z, 0.4)) continue;
    for (let k = 0; k < 3; k++) popup(...K.flowers(), { x: x + (k - 1) * 1.05, z: z + (k % 2) * 0.45, yaw: (rnd() - 0.5) * 0.5, scale: 0.82, sway: 0.55 });
    mark(x, z, 2.0); LIFE.flowers.push([x, z]);
  }
  // 7k. 人：站在石板路上，偏右下三分之一，在清晰带里
  const doll = heroDoll(), hero = popup(null, null, { node: doll, height: 3.1, x: HERO_AT[0], z: HERO_AT[1], sway: 0.2, scale: 1.3 });
  H.setHero(hero, { stride: doll.userData.stride });
  // 7l. 铺满：先铺可见的这一帧，再铺行走能带进来的那一圈（每格自己的种子：各种画幅看到同一批物件）
  rnd = P2.rng(202);
  const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  const lush = (x, z) => 0.5 + 0.23 * Math.sin(x * 0.13 + ph[0]) * Math.sin(z * 0.15 + ph[1]) + 0.15 * Math.sin(x * 0.22 + z * 0.16 + ph[2]) + 0.1 * Math.sin(x * 0.06 - z * 0.32 + ph[3]);
  const placed = [], trees = [];
  const DRESS = ['shrub', 'shrub', 'grass', 'grass', 'grass', 'kelp', 'kelp', 'crate', 'barrel', 'buoy', 'net', 'flowers', 'flowers'];
  const CAP = { buoy: 3, net: 2, crate: 3, barrel: 3 }, used = {};
  const kindsFor = (n) => {
    const out = [];
    n = Math.min(n, [...new Set(DRESS)].filter((k) => (used[k] || 0) < (CAP[k] ?? Infinity)).length);
    while (out.length < n) {
      const k = DRESS[Math.floor(rnd() * DRESS.length)];
      if (!out.includes(k) && (used[k] || 0) < (CAP[k] ?? Infinity)) { out.push(k); used[k] = (used[k] || 0) + 1; }
    }
    return out;
  };
  const [hx0, hz0] = [hero.group.position.x, hero.group.position.z];
  const corridor = (x, z) => z > hz0 - 1 && z < hz0 + 15 && Math.abs(x - hx0) < 6.5 + (z - hz0) * 0.34;
  const fillGroups = (see) => { for (let gz = -48; gz <= 20; gz += 3.1) for (let gx = -50; gx <= 46; gx += 3.1) {
    rnd = P2.rng(cellSeed(gx, gz, 19));
    const x = gx + (rnd() - 0.5) * 2.6, z = gz + (rnd() - 0.5) * 2.6, l = lush(x, z);
    if (!see(x, z, 0.12, 4) || l < 0.42 || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3.4)) continue;
    placed.push([x, z]);
    if (l > 0.76 && free(x, z, 1.6) && !corridor(x, z) && trees.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > 10.5)) {
      trees.push([x, z]);
      pinLeaf = rnd() < 0.5 ? C.pine : C.pineB;
      popup(...K.pine(), { x, z, cross: true, sway: 0.7 });
    } else if (free(x, z, 1.0)) group(x, z, kindsFor(4 + Math.floor(rnd() * 4)), 1.1);
  } };
  fillGroups(H.inFrame);
  const fillSmall = (see, z0 = -32, x0 = 44, z1 = 30) => { for (let gz = z0; gz <= z1; gz += 2.0) for (let gx = -x0; gx <= x0; gx += 2.0) {
    rnd = P2.rng(cellSeed(gx, gz, 69));
    const x = gx + (rnd() - 0.5) * 1.6, z = gz + (rnd() - 0.5) * 1.6, l = lush(x, z);
    if (!see(x, z, 0.05, 1) || l < 0.42 || !free(x, z, 0.35) || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 2.2)) continue;
    placed.push([x, z]);
    const k = (x < shoreX(z) + 3.5) ? ['rock', 'grass', 'kelp'][Math.floor(rnd() * 3)] : ['grass', 'grass', 'kelp', 'shrub', 'flowers'][Math.floor(rnd() * 5)];
    popup(...K[k](), { x, z, yaw: (rnd() - 0.5) * 0.7, scale: 0.44 + rnd() * 0.2, sway: k === 'grass' ? 0.55 : 0 });
  } };
  fillSmall(H.inFrame);
  // 底边压几块大的虚化物件，卖出"这是个小模型"的比例感
  // 近处分层：竖屏下半场不能空 —— 用"矮件"（草/海带/花/贝壳/浮子/木箱）铺满，
  // 不用高件遮住路和人；离小路中线 2.6 以内留空当走廊。
  for (let z = 13.5; z <= 33; z += 1.9) {
    for (let x = -30; x <= 36; x += 2.2) {
      rnd = P2.rng(cellSeed(x, z, 977));
      if (rnd() > 0.72) continue;
      const px = x + (rnd() - 0.5) * 1.5, pz = z + (rnd() - 0.5) * 1.4;
      if (px < shoreX(pz) + 1.2) continue;
      if (Math.abs(px - laneX(pz)) < 2.6) continue;
      const k = ['grass', 'kelp', 'flowers', 'grass', 'flowers', 'crate', 'grass', 'kelp'][Math.floor(rnd() * 8)];
      const sc = 0.46 + rnd() * 0.34;
      popup(...K[k](), { x: px, z: pz, yaw: (rnd() - 0.5) * 0.9, scale: sc, sway: k === 'grass' ? 0.5 : 0 });
    }
  }
  // 再补一撮中件灌木/礁石，打散节奏（不进走廊）
  for (let i = 0; i < 14; i++) {
    rnd = P2.rng(cellSeed(i * 3.7, 22, 461));
    const pz = 15 + rnd() * 16, px = -26 + rnd() * 58;
    if (px < shoreX(pz) + 2.0) continue;
    if (Math.abs(px - laneX(pz)) < 3.4) continue;
    const k = rnd() < 0.55 ? 'shrub' : (rnd() < 0.5 ? 'boulder' : 'rock');
    popup(...K[k](), { x: px, z: pz, yaw: (rnd() - 0.5) * 0.8, scale: 0.7 + rnd() * 0.5, sway: 0.5 });
  }
}


// ---- 8. 活着：这个世界的天气与生物（海带的碎屑、海鸥、炊烟、云影、蝴蝶） ----
if (!flags.TEST) {
  const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 47, wind: [0.82, 0.57] });
  life.fallers({ count: 44, cut: 'leaf', colors: [shade(C.kelp, 0.2), shade(C.kelpB, 0.1), '#b98a52', '#8f9a5e'], size: [0.16, 0.26], land: 8 });
  life.flock({ size: 5, height: 3.0, colors: ['#f7f2e4', '#e4ddcd'], every: 26, cross: 14 });
  life.flyers({ count: 7, colors: ['#fff4d8', '#f2c25a'], anchors: LIFE.flowers.slice(0, 6), roam: 1.2 });
  life.puffs({ at: LIFE.chimneys, perEmitter: 3, life: 5, rise: 0.42, size: [0.18, 0.42], colors: ['#f0e6d2', '#e6dbc4'] });
  life.cloudShadows({ count: 2, alpha: 0.05 });
  for (const [h, roam] of LIFE.floaters) life.critter(h.group, { behaviour: 'float', roam });
  for (const [h, behaviour] of LIFE.creatures) life.critter(h.group, { behaviour, hero: H.hero.group.position, walk: H.walk, roam: 1.1 });
  life.setNight({ night: 1, dusk: 0.5 }[flags.MOOD] ?? 0);
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));
  H.onRestart(() => life.reset(H.target));
}


// ---- 9. 电影模式：?film —— 15 秒竖屏开场（立起 → 推村 → 摇海 → 回门口 → 折平） ----
const FILM = new URLSearchParams(location.search).has('film');
if (FILM) {
  const DEG = Math.PI / 180;
  const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
  // t, 目标 x, y, z, 距离, 俯角, 偏航（正 = 从 +x 侧看，能看到海）
  const K = [
    [0.0, 1.5, 1.6, -19, 128, 50, 0],
    [2.6, 2.2, 1.7, -16, 112, 49, -2],
    [6.0, 6.0, 1.5, -8, 82, 46, -7],
    [9.2, -3.0, 1.4, -11, 94, 44, 30],
    [12.4, 7.5, 1.5, -6, 74, 45, -9],
    [15.0, 2.0, 1.2, -8, 152, 74, 6],
  ];
  const camAt = (t) => {
    let i = 0;
    while (i < K.length - 2 && t > K[i + 1][0]) i++;
    const a = K[i], b = K[i + 1], u = ease(seg(t, a[0], b[0]));
    const lerp = (j) => a[j] + (b[j] - a[j]) * u;
    const tx = lerp(1), ty = lerp(2), tz = lerp(3), dist = lerp(4), pitch = lerp(5), yaw = lerp(6);
    const c = H.camera, pr = pitch * DEG, yr = yaw * DEG;
    c.position.set(tx + Math.sin(yr) * Math.cos(pr) * dist, ty + Math.sin(pr) * dist, tz + Math.cos(yr) * Math.cos(pr) * dist);
    c.lookAt(tx, ty, tz); c.updateMatrixWorld();
    return [tx, ty, tz];
  };
  H.setCameraController((t, dt, ctx) => { const p = camAt(t); ctx.setFocus(p[0], p[1], p[2]); });

  // 小人：3.2 秒起步，6.2 秒停下（走约 18 单位，穿村而过）
  const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code }));
  H.cue(3.2, () => key('KeyW', true));
  H.cue(6.2, () => key('KeyW', false));
  // 13.0 秒：整座城从前往后依次折平（纸片合上），留给实拍镜头接进去。
  // 不能直接用 H.setOpen(false)：它按 order 铺 0.045 秒一把，几百件要铺十几秒，
  // 15 秒片长里只折了开头。这里把级联压到约 1.3 秒内折完（order 跨度 ~16.5 × 0.075）。
  H.cue(13.0, () => {
    const hs = H.hinges.slice(), maxOrder = Math.max(...hs.map((h) => h.order));
    for (const h of hs) H.fold(h, false, 0.05 + (maxOrder - h.order) * 0.075 + h.jit * 0.2);
  });
}

H.start();
