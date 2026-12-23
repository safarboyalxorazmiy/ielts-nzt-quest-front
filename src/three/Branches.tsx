/** The other mock exam centers. The rooms inside are the same ones (Site.tsx stands them here while the visitor is near), but every center
 *  is a building of its own: a glass tower, an academy with columns, a stack of timber and steel boxes, a madrasa with a blue dome, and a
 *  modern library behind a lattice. Each is drawn in its rooms' own metres and turned to its street. */
import { useEffect } from 'react';
import { BoxGeometry, CylinderGeometry, LatheGeometry, type Material, MeshStandardMaterial, Path, PlaneGeometry, Shape, SphereGeometry, Vector2 } from 'three';
import { street, under } from './cityLook';
import { sky, useDay } from './day';
import { M } from './finishes';
import { SlidingDoor, snowMat } from './Garden';
import { Built, type Hole, type Kit, lightUp, Nearby, NZT_WIDE, nztSign, pattern, pointed, windows } from './kit';
import { Lamp } from './Lamps';
import { type Branch, BRANCHES, CAFE, CAFE_SHELL, CAFE_WINDOW, CENTER, type CenterStyle, ENTRANCE, EXAM_SHELL, EXIT, HALL, MINARET, outOf, PORTAL, PORTICO, REAR_SHELL, RECEPTION, WALL, WINDOW } from './layout';
import { planks } from './photo';
import { abroad } from './pose';
import type { P3 } from './shapes';
import { Attendant } from './Citizens';

const E = EXAM_SHELL, C = CAFE_SHELL, R = REAR_SHELL, BACK = ENTRANCE.z1, LOW = 3.2, Y = -0.05;
const plaster = new MeshStandardMaterial({ color: '#e6e1d6', roughness: 0.95 }), white = street('#efece4', 0.85), dark = street('#2a2e33', 0.5, 0.3), navy = street('#10305c', 0.45), copper = street('#5f8f7f', 0.6, 0.2), brass = street('#a9824a', 0.4, 0.6);
/** The walls round the rooms that all the centers share: the big window, the café's door and window, and the row of frosted ones behind. */
function core(k: Kit, wall: Material, u: number, trim: Material, high = E.height) {
  const shut = (x0: number, x1: number, y0: number, y1: number, z: number) => k.box([(x0 + x1) / 2, (y0 + y1) / 2, z], [x1 - x0, y1 - y0, 0.05], wall, u), side = (x: number, z0: number, z1: number, h: number) => k.box([x, h / 2 + Y / 2, (z0 + z1) / 2], [0.05, h - Y, z1 - z0], wall, u);
  side(E.minX, E.minZ, E.maxZ, high); side(E.maxX, E.minZ, E.maxZ, high);
  const z = E.minZ; shut(E.minX, E.maxX, Y, WINDOW.y0, z); shut(E.minX, E.maxX, WINDOW.y1, high, z); shut(E.minX, WINDOW.x0, WINDOW.y0, WINDOW.y1, z); shut(WINDOW.x1, E.maxX, WINDOW.y0, WINDOW.y1, z);
  k.wall(C.minZ + 0.02, C.minX, E.minX, 0, C.height, 0.05, wall, [{ at: EXIT.x, width: EXIT.width, height: EXIT.height }, { at: CAFE_WINDOW.x, width: CAFE_WINDOW.width, height: CAFE_WINDOW.height, sill: CAFE_WINDOW.sill }], false, u, false);
  side(C.minX, C.minZ, C.maxZ, C.height); shut(C.minX, R.minX, Y, C.height, C.maxZ); side(R.minX, C.maxZ - 0.1, R.maxZ, R.height); side(R.maxX, BACK, R.maxZ, R.height); shut(R.minX, R.maxX, Y, R.height, R.maxZ);
  shut(HALL.x1 - 0.2, R.maxX, Y, R.height, BACK + 0.3);
  // roofs deep in snow, with a coping round each
  const roof = (x0: number, x1: number, z0: number, z1: number, h: number) => { k.box([(x0 + x1) / 2, h + 0.03, (z0 + z1) / 2], [x1 - x0 + 0.24, 0.18, z1 - z0 + 0.24], trim); k.box([(x0 + x1) / 2, h + 0.16, (z0 + z1) / 2], [x1 - x0 + 0.1, 0.14, z1 - z0 + 0.1], snowMat); };
  roof(E.minX, E.maxX, E.minZ, E.maxZ, high); roof(C.minX, C.maxX, C.minZ, C.maxZ, C.height); roof(R.minX, R.maxX, HALL.z0, R.maxZ, R.height);
  for (const x of [-3, 0.2, 3.4, 6.6, 9.8]) { k.box([x, 2.1, R.maxZ + 0.03], [1.5, 0.8, 0.07], trim); k.box([x, 2.1, R.maxZ + 0.05], [1.36, 0.68, 0.07], M.frosted); }
  k.box([EXIT.x, EXIT.height + 0.14, C.minZ - 0.4], [EXIT.width + 0.5, 0.08, 0.85], trim); k.box([EXIT.x, EXIT.height + 0.09, C.minZ - 0.4], [EXIT.width - 0.2, 0.012, 0.06], M.warm);
  k.box([EXIT.x, -0.02, C.minZ - 0.42], [EXIT.width, 0.03, 0.75], M.black);
}
/** The lobby: floor, ceiling, walls, the way on to the hall, and a reception desk. `front` and `east`: the windows in those walls. */
function lobby(k: Kit, b: Branch, look: { wall: Material; u: number; trim: Material; inner?: Material; floor?: Material; desk?: Material; front: Hole[]; east: Hole[] }) {
  const l = b.lobby, x0 = ENTRANCE.x0, { x1, z0, high: h, door: d } = l, cx = (x0 + x1) / 2, cz = (z0 + BACK) / 2, w = x1 - x0, deep = BACK - z0, way: Hole = { at: d.at, width: d.width, height: d.height }, inner = look.inner ?? plaster, F = d.side === 'front';
  const front = F ? [way, ...look.front] : look.front, east = F ? look.east : [way, ...look.east], lift = (o: Hole): Hole => ({ ...o, height: o.height - Y, sill: o.sill === undefined ? undefined : o.sill - Y });
  k.wall(z0 - WALL - 0.02, E.maxX, x1 + 0.3, Y, h + 0.5 - Y, 0.05, look.wall, front.map(lift), false, look.u, false);
  k.wall(x1 + 0.28, z0 - WALL, BACK + 0.3, Y, h + 0.5 - Y, 0.05, look.wall, east.map(lift), true, look.u, false);
  if (E.height < h + 0.5) k.box([E.maxX + 0.02, (E.height + h + 0.5) / 2, cz], [0.05, h + 0.5 - E.height, deep + 0.5], look.wall, look.u);
  k.box([(E.maxX + x1) / 2, (LOW + h + 0.5) / 2, BACK + 0.3], [x1 - E.maxX + 0.6, h + 0.5 - LOW, 0.05], look.wall, look.u);
  if (x1 > R.maxX) k.box([(R.maxX + x1) / 2 + 0.1, LOW / 2, BACK + 0.32], [x1 - R.maxX + 0.4, LOW, 0.05], look.wall, look.u);
  k.inside(() => {
    k.box([cx, -0.046, cz], [w, 0.1, deep], look.floor ?? M.floor, 2); k.box([cx, h + 0.05, cz], [w, 0.1, deep], M.ceiling);
    k.wall(z0 - 0.13, x0 - 0.5, x1, 0, h, 0.26, inner, front); k.wall(x1 + 0.13, z0 - 0.2, BACK, 0, h, 0.26, inner, east, true);
    k.box([(4.24 + x0) / 2, h / 2, cz], [x0 - 4.24, h, deep], inner); k.box([cx, (LOW + h) / 2, BACK + 0.15], [w + 0.4, h - LOW, 0.3], inner);
    if (x1 > HALL.x1) k.box([(HALL.x1 + x1) / 2, LOW / 2, BACK + 0.1], [x1 - HALL.x1 + 0.2, LOW, 0.3], inner);
    for (let x = x0 + 1.6; x < x1 - 0.8; x += 2.4) k.box([x, h - 0.012, cz], [0.07, 0.02, deep - 1.6], M.soft);
    k.text('EXAM HALL', '#8a5a22', [PORTAL.x, 2.78, BACK - 0.012], 0.3); k.box([PORTAL.x, 2.56, BACK - 0.03], [2.3, 0.05, 0.06], M.walnut);
    // the way out, over the door; the desk, with a screen on it
    const s = l.solid[0], rx = (s.minX + s.maxX) / 2, rz = (s.minZ + s.maxZ) / 2;
    k.box([rx, 0.52, rz], [RECEPTION.w, 1.04, RECEPTION.d], look.desk ?? M.walnut, 1); k.box([rx, 1.06, rz], [RECEPTION.w + 0.1, 0.05, RECEPTION.d + 0.1], M.paleStone, 1.2); k.box([rx, 0.06, rz], [RECEPTION.w + 0.02, 0.05, RECEPTION.d + 0.03], M.warm);
    k.box([rx + 0.7, 1.3, rz + 0.1], [0.5, 0.32, 0.03], M.black); k.box([rx + 0.7, 1.12, rz + 0.1], [0.05, 0.1, 0.05], M.black);
    k.text(b.name.toUpperCase(), '#8a5a22', [cx, Math.min(h - 0.7, 3.9), BACK - 0.012], 0.42);
    if (F) k.box([d.at, 0.004, z0 + 0.8], [d.width, 0.012, 1.2], M.black); else k.box([x1 - 0.8, 0.004, d.at], [1.2, 0.012, d.width], M.black);
  });
  k.box(F ? [d.at, -0.043, z0 - 0.15] : [x1 + 0.15, -0.043, d.at], F ? [d.width, 0.1, 0.4] : [0.4, 0.1, d.width], M.black);
}
const sign = (k: Kit, b: Branch, at: P3, high: number, turn = Math.PI, colour = '#ffffff') => { k.text(CENTER.toUpperCase(), colour, at, high, turn); k.text(b.name, colour, [at[0], at[1] - high * 0.95, at[2]], high * 0.72, turn); };
/** NZT's logo on a black board, `high` metres. */
const logo = (k: Kit, at: P3, high: number, turn = Math.PI) => { k.box(at, [high * 2.8, high, 0.1], M.black, 0, [0, turn, 0]); k.sheet([at[0] + Math.sin(turn) * 0.06, at[1], at[2] + Math.cos(turn) * 0.06], [high * 0.62 * NZT_WIDE, high * 0.62], nztSign(), [0, turn, 0]); };
const row = (from: number, to: number, n: number, width: number, height: number, sill: number): Hole[] => Array.from({ length: n }, (_, i) => ({ at: from + ((i + 0.5) * (to - from)) / n, width, height, sill }));

const tile = pattern(256, 256, (g) => {   // an eight-pointed star in blue, turquoise and white
  g.fillStyle = '#123f7a'; g.fillRect(0, 0, 256, 256);
  const star = (x: number, y: number, r: number, c: string) => { g.fillStyle = c; for (const a of [0, Math.PI / 4]) { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); } };
  for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256], [128, 128]]) { star(x, y, 58, '#e8e2cf'); star(x, y, 50, '#1b8f9c'); star(x, y, 28, '#e3b04b'); star(x, y, 21, '#123f7a'); }
  g.strokeStyle = '#e8e2cf'; g.lineWidth = 6; g.beginPath(); g.moveTo(128, 0); g.lineTo(256, 128); g.lineTo(128, 256); g.lineTo(0, 128); g.closePath(); g.stroke();
});
const tiles = under(new MeshStandardMaterial({ map: tile, roughness: 0.3 })), sand = street('#c9ab7c', 0.95), turquoise = street('#1c8d99', 0.28, 0.1);
const lattice = new MeshStandardMaterial({ map: pattern(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.strokeStyle = '#f2efe8'; g.lineWidth = 15; g.beginPath(); for (const d of [-128, 0, 128]) { g.moveTo(d, 0); g.lineTo(d + 128, 128); g.moveTo(d + 128, 0); g.lineTo(d, 128); } g.stroke(); g.lineWidth = 9; g.strokeRect(0, 0, 128, 128); }), alphaTest: 0.5, roughness: 0.8, side: 2 });
under(lattice);
const mosaic = under(new MeshStandardMaterial({ map: pattern(512, 512, (g, r) => {   // the sun over cotton fields, in small stones
  for (let y = 0; y < 512; y += 8) for (let x = 0; x < 512; x += 8) {
    const dx = x - 256, dy = y - 200, d = Math.hypot(dx, dy), ray = Math.cos(Math.atan2(dy, dx) * 16) > 0, hill = y > 372 + 26 * Math.sin(x / 50);
    const c = d < 74 ? [226, 168, 52] : d < 92 ? [240, 226, 190] : hill ? (Math.sin(x / 12 + y / 9) > 0.2 ? [62, 118, 78] : [226, 222, 208]) : ray ? [200, 82, 46] : [38, 96, 132];
    const j = 0.82 + r() * 0.36; g.fillStyle = `rgb(${c.map((v) => Math.min(255, v * j)).join()})`; g.fillRect(x, y, 7, 7);
  }
}), roughness: 0.4 }));
const steelBox = (colour: string) => under(new MeshStandardMaterial({ color: colour, roughness: 0.6, metalness: 0.25, map: pattern(128, 32, (g) => { for (let i = 0; i < 4; i++) { const l = g.createLinearGradient(i * 32, 0, i * 32 + 32, 0); l.addColorStop(0, '#ffffff'); l.addColorStop(0.3, '#ffffff'); l.addColorStop(0.42, '#8f8f8f'); l.addColorStop(0.6, '#c6c6c6'); l.addColorStop(0.9, '#c6c6c6'); l.addColorStop(1, '#ffffff'); g.fillStyle = l; g.fillRect(i * 32, 0, 32, 32); } }) }), colour);
const [petrol, ochre, rust, bone] = ['#24505a', '#c08a2e', '#93402b', '#d6d0c2'].map(steelBox);
const officeGlass = windows(8, 8, '#1d2a33', '#4d7186', [0.03, 0.14, 0.94, 0.84], 0.9), halls = windows(6, 2, '#e9e5db', '#39474f', [0.16, 0.18, 0.68, 0.66]), strip = windows(8, 3, '#efece6', '#33434d', [0, 0.3, 1, 0.45]);

const DRAW: Record<CenterStyle, (k: Kit, b: Branch) => void> = {
  /** Chilonzor: fifteen floors of glass over a high glass hall. */
  tower(k, b) {
    const l = b.lobby, x0 = E.maxX, x1 = l.x1 + 0.3, z0 = l.z0 - 0.3, mid = (x0 + x1) / 2, top = 56, base = l.high + 0.5;
    core(k, M.darkStone, 1.2, dark);
    lobby(k, b, { wall: dark, u: 0, trim: dark, floor: M.paleStone, desk: M.darkStone, front: [{ at: 7.3, width: 4.4, height: 5.2, glass: true }, { at: 14.6, width: 4.2, height: 5.2, glass: true }], east: [{ at: -6.6, width: 6.6, height: 5.2, glass: true }, { at: 1, width: 6.6, height: 5.2, glass: true }] });
    const office = (at: P3, w: number, h: number, d: number) => { k.box(at, [w, h, d], officeGlass, 14.4); };
    office([mid, (base + top) / 2, (z0 + BACK) / 2], x1 - x0, top - base, BACK - z0 + 0.3); office([mid + 0.8, top + 5, (z0 + BACK) / 2 + 1.5], x1 - x0 - 5, 10, BACK - z0 - 6);
    for (let i = 0; i <= 8; i++) { const x = x0 + ((x1 - x0) * i) / 8; for (const z of [z0 - 0.2, BACK + 0.35]) k.box([x, (base + top) / 2, z], [0.12, top - base, 0.4], brass); }
    for (const y of [base, 20, 38, top]) k.box([mid, y, (z0 + BACK) / 2], [x1 - x0 + 0.7, 0.35, BACK - z0 + 1], dark);
    k.box([mid, top + 0.25, (z0 + BACK) / 2], [x1 - x0, 0.2, BACK - z0], snowMat); k.rod([mid + 0.8, top + 16, -2], 0.12, 14, M.steel, 0.03);
    k.box([l.door.at, 3.5, z0 - 1.5], [5.4, 0.22, 3], dark); k.box([l.door.at, 3.66, z0 - 1.5], [5.3, 0.12, 2.9], snowMat); k.box([l.door.at, 3.38, z0 - 1.5], [4.4, 0.02, 0.1], M.warm);
    k.inside(() => { for (const x of [7.4, 14.6]) k.rod([x, l.high / 2, -4], 0.3, l.high, M.paleStone, 0.3, 28); });
    k.box([mid, base + 2.1, z0 - 0.3], [x1 - x0, 3.9, 0.5], dark); sign(k, b, [mid, base + 2.9, z0 - 0.58], 1.7); logo(k, [mid, base + 5.6, z0 - 0.5], 2.2);
  },
  /** Yunusobod: an academy, cream and white, with columns before the door and a green copper roof. */
  academy(k, b) {
    const l = b.lobby, cream = street('#dcc9a0', 0.9), x0 = E.maxX, x1 = l.x1 + 0.3, mid = l.door.at, z0 = l.z0 - 0.3, H = l.high + 0.5;
    core(k, cream, 0, white);
    lobby(k, b, { wall: cream, u: 0, trim: white, floor: M.paleStone, front: [{ at: 6.4, width: 1.3, height: 3.4, sill: 0.8 }, { at: 12, width: 1.3, height: 3.4, sill: 0.8 }], east: row(-4.6, 5.6, 3, 1.4, 3.4, 0.8) });
    // the upper floor over the hall, with its hipped roof
    k.box([mid, H + 1.9, (z0 + R.maxZ) / 2 + 1], [x1 - x0, 3.8, R.maxZ - z0 - 2], halls, 7.6);
    const hip = new CylinderGeometry(0.42, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4); k.add(hip, copper, [mid, H + 5.2, (z0 + R.maxZ) / 2 + 1], [0, 0, 0], [x1 - x0 + 1, 2.8, R.maxZ - z0 - 1]);
    // the portico
    const pz = z0 - 3.6, wide = 9.6;
    for (const o of PORTICO) { const x = mid + o; k.rod([x, 2.95, pz], 0.36, 5.3, white, 0.29, 28); k.box([x, 0.16, pz], [0.95, 0.36, 0.95], white); k.box([x, 5.68, pz], [0.9, 0.2, 0.9], white); }
    k.box([mid, 6.15, (pz + z0) / 2 - 0.1], [wide + 0.4, 0.75, z0 - pz + 1], white); k.box([mid, 0, (pz + z0) / 2 - 0.4], [wide + 0.8, 0.03, z0 - pz + 1.8], M.paleStone, 1.2);
    const gable = new Shape([new Vector2(-wide / 2 - 0.5, 0), new Vector2(wide / 2 + 0.5, 0), new Vector2(0, 2.3)]); k.cut(gable, z0 - pz + 1.2, white, [mid, 6.52, pz - 0.6]);
    k.box([mid, 6.5, pz - 0.62], [wide + 1.2, 0.14, 0.3], cream);
    for (const s of [-1, 1]) k.box([mid + s * (wide / 4 + 0.13), 7.78, (pz + z0) / 2], [Math.hypot(wide / 2 + 0.6, 2.3), 0.14, z0 - pz + 1.5], copper, 0, [0, 0, -s * Math.atan2(2.3, wide / 2 + 0.5)]);
    logo(k, [mid, 7.25, pz - 0.63], 1);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x = s * (E.maxX + 0.05), z = E.minZ + 2.2 + i * 3; if (s > 0 && z > z0 - 1) continue; k.box([x, 1.8, z], [0.12, 2.1, 1.15], white); k.box([x + s * 0.03, 1.8, z], [0.12, 1.86, 0.92], M.black); }
    k.text(CENTER.toUpperCase(), '#5a3a16', [mid, 6.15, pz - 0.64], 0.66); k.text(b.name, '#5a3a16', [mid, 4.4, z0 - 0.06], 0.6);
  },
  /** Sergeli: steel boxes stacked over timber, with the way in at the side. */
  campus(k, b) {
    const l = b.lobby, x1 = l.x1 + 0.3, H = l.high + 0.5;
    core(k, planks, 1.4, dark);
    lobby(k, b, { wall: planks, u: 1.4, trim: dark, floor: M.oak, inner: M.slats, desk: M.oak, front: [{ at: 8.6, width: 5.2, height: 2.8, glass: true }], east: [{ at: 4.6, width: 2, height: 2.4, sill: 0.5 }] });
    const crate = (at: P3, long: number, mat: Material, turn = 0, glass = true) => {
      k.box(at, [2.9, 2.8, long], mat, 1.2, [0, turn, 0]); k.box([at[0], at[1] + 1.44, at[2]], [2.95, 0.1, long + 0.05], snowMat, 0, [0, turn, 0]);
      if (glass) for (const s of [-1, 1]) { const f = long / 2 + 0.02, x = at[0] + Math.sin(turn) * f * s, z = at[2] + Math.cos(turn) * f * s; k.box([x, at[1], z], [2.6, 2.4, 0.06], M.black, 0, [0, turn, 0]); k.box([x + Math.sin(turn) * 0.03 * s, at[1], z + Math.cos(turn) * 0.03 * s], [2.4, 2.2, 0.06], strip, 12, [0, turn, 0]); }
    };
    k.box([(E.maxX + x1) / 2, H, 1.6], [x1 - E.maxX + 0.2, 0.16, 10.2], dark);
    crate([6, H + 1.5, 0.2], 12.2, petrol); crate([9.1, H + 1.5, 2.6], 12.2, ochre); crate([12.2, H + 1.5, 6], 9.4, bone);
    crate([7.4, H + 4.35, 3.4], 13, rust, Math.PI / 2); crate([4.6, H + 7.2, 1.8], 9, petrol, 0.42);
    crate([-2.6, 5.2, -4.6], 12.2, ochre); crate([1.3, 5.2, -3], 9.2, bone, 0); k.box([0.4, 7.4, -7.8], [9, 0.12, 5], dark); k.box([0.4, 7.52, -7.8], [8.9, 0.12, 4.9], snowMat);
    for (const x of [-3.8, 4.6]) k.rod([x, 5.6, -9.9], 0.07, 3.6, M.steel);
    // the way in
    k.box([x1 + 1.7, 2.95, l.door.at], [3.6, 0.14, 4.6], rust); k.box([x1 + 1.7, 3.08, l.door.at], [3.5, 0.12, 4.5], snowMat); k.box([x1 + 1.7, 2.87, l.door.at], [2.8, 0.012, 0.08], M.warm);
    for (const s of [-1, 1]) k.box([x1 + 3.3, 1.45, l.door.at + s * 2.1], [0.12, 2.9, 0.12], M.black);
    k.box([x1 + 1.7, -0.015, l.door.at], [3.6, 0.03, 3], planks, 1.4);
    for (const s of [-1, 1]) k.rod([13.4, H + 3.2, 7.8 + s * 1.1], 0.05, 0.8, M.black); logo(k, [13.5, H + 4.2, 7.8], 1.6, Math.PI / 2);   // stands on the crate over the way in
    sign(k, b, [7.6, H + 1.95, -5.98], 0.42); sign(k, b, [13.68, H + 1.8, 5.6], 0.95, Math.PI / 2, '#1f2a2e');
  },
  /** Mirzo Ulug‘bek: named for the astronomer; a madrasa of sand-coloured brick, a portal of blue tiles, a dome and two minarets. */
  madrasa(k, b) {
    const l = b.lobby, x0 = E.maxX, x1 = l.x1 + 0.3, mid = l.door.at, z0 = l.z0 - 0.3, H = l.high + 0.5;
    core(k, sand, 0, tiles);
    lobby(k, b, { wall: sand, u: 0, trim: tiles, floor: M.paleStone, desk: tiles, front: [], east: row(-8, 5.6, 4, 1.4, 4.2, 1) });
    // the portal: a tall frame of tiles round a deep pointed niche
    const pw = 5.4, ph = 11.5, frame = new Shape([new Vector2(-pw, 0), new Vector2(pw, 0), new Vector2(pw, ph), new Vector2(-pw, ph)]), niche = pointed(3.1, 4.6, 8.4, new Path()); frame.holes.push(niche);
    k.cut(frame, 1.9, tiles, [mid, Y, z0 - 2.1], undefined, 2.2);
    const lip = pointed(3.35, 4.7, 8.75, new Shape()); lip.holes.push(pointed(3.08, 4.6, 8.38, new Path())); k.cut(lip, 0.2, white, [mid, Y, z0 - 2.24]);
    for (const [y, h] of [[ph + 0.1, 0.3], [9.3, 0.12]]) k.box([mid, y, z0 - 1.2], [pw * 2 + 0.3, h, 2.2], y > 10 ? white : turquoise);
    for (const s of [-1, 1]) k.box([mid + s * (pw - 0.12), ph / 2, z0 - 2.16], [0.28, ph, 0.14], turquoise);
    k.box([mid, 6.6, z0 - 0.12], [6.4, 7, 0.1], tiles, 2.2); k.box([mid, 3.4, z0 - 0.2], [6.2, 0.5, 0.1], white); k.box([mid, ph + 0.32, z0 - 1.2], [pw * 2, 0.16, 2], snowMat);
    // the dome on its drum, ribbed
    const dome = new LatheGeometry(Array.from({ length: 22 }, (_, i) => { const a = i / 21; return new Vector2(Math.max(0.001, 4.1 * Math.cos(a * Math.PI * 0.5) ** 0.75 * (1 + 0.16 * Math.sin(a * Math.PI))), a * 5.6); }), 64), dp = dome.attributes.position;
    for (let i = 0; i < dp.count; i++) { const x = dp.getX(i), z = dp.getZ(i), rib = 1 + 0.028 * Math.abs(Math.sin(Math.atan2(z, x) * 16)); dp.setX(i, x * rib); dp.setZ(i, z * rib); } dome.computeVertexNormals();
    k.box([(x0 + x1) / 2, H + 0.1, (z0 + BACK) / 2], [x1 - x0 + 0.3, 0.2, BACK - z0 + 0.3], white);
    k.rod([mid, H + 1.6, -1], 4, 3, tiles, 4, 48); k.rod([mid, H + 3.15, -1], 4.3, 0.25, white, 4.3, 48); k.add(dome, turquoise, [mid, H + 3.2, -1]); k.rod([mid, H + 9.4, -1], 0.07, 1.6, brass); k.add(new SphereGeometry(0.24, 16, 12), brass, [mid, H + 9.5, -1]);
    for (const s of [-1, 1]) {
      const x = mid + s * MINARET.out, z = z0 - MINARET.z, r = MINARET.r;
      k.rod([x, 8, z], r, 16.1, sand, r * 0.72, 32); for (const [y, h] of [[4, 0.9], [8, 0.9], [12, 0.9]]) k.rod([x, y, z], r * (1.05 - ((y - h / 2) / 16) * 0.28), h, tiles, r * (1.05 - ((y + h / 2) / 16) * 0.28), 32);
      k.rod([x, 16.2, z], 0.6, 0.5, white, 0.85, 32); k.rod([x, 17.2, z], 0.48, 1.6, tiles, 0.48, 24); k.add(new SphereGeometry(0.58, 24, 14, 0, 7, 0, Math.PI / 2), turquoise, [x, 18, z], [0, 0, 0], [1, 1.35, 1]);
    }
    k.box([(E.minX + E.maxX) / 2, E.height - 0.35, E.minZ - 0.03], [E.maxX - E.minX, 0.7, 0.06], tiles, 1.4);
    k.inside(() => { const f = l.solid[1], fx = (f.minX + f.maxX) / 2, fz = (f.minZ + f.maxZ) / 2; k.add(new CylinderGeometry(0.95, 0.95, 0.45, 8), tiles, [fx, 0.22, fz]); k.add(new CylinderGeometry(0.8, 0.8, 0.02, 8), M.steel, [fx, 0.46, fz]); k.rod([fx, 0.7, fz], 0.12, 0.6, tiles, 0.08); k.rod([fx, 1, fz], 0.1, 0.06, tiles, 0.4, 8); });
    k.box([mid, 10.4, z0 - 2.12], [9.4, 1.75, 0.08], navy); k.box([mid, 10.4, z0 - 2.11], [9.6, 1.95, 0.06], brass); sign(k, b, [mid, 10.75, z0 - 2.18], 0.9); logo(k, [mid, 5.1, z0 - 0.24], 1.4);
  },
  /** Olmazor: a white library behind a lattice, a wide floor held out over it on posts, and a mosaic on its end. */
  modern(k, b) {
    const l = b.lobby, x0 = E.maxX, x1 = l.x1 + 0.3, z0 = l.z0 - 0.3, H = l.high + 0.5, mid = (x0 + x1) / 2, over = 3.4;
    core(k, white, 0, white);
    lobby(k, b, { wall: white, u: 0, trim: white, floor: M.floor, front: [{ at: 11.4, width: 5.4, height: 3.8, glass: true }], east: [{ at: -0.6, width: 11, height: 3.8, glass: true }] });
    // the upper floors: one long bar over the lobby and the street, one across it over the exam room
    const zc = (z0 - over + R.maxZ) / 2, long = R.maxZ - z0 + over;
    k.box([mid + 0.6, H + 2.2, zc], [x1 - x0 + 2.4, 4.2, long], strip, 12); k.box([mid + 0.6, H + 4.4, zc], [x1 - x0 + 3, 0.3, long + 0.6], white); k.box([mid + 0.6, H + 0.05, zc], [x1 - x0 + 3, 0.3, long + 0.6], white);
    k.box([0.4, H + 6.4, 2.4], [18, 3.6, 7.6], strip, 12); k.box([0.4, H + 8.3, 2.4], [18.6, 0.3, 8.2], white); k.box([0.4, H + 8.5, 2.4], [18.4, 0.14, 8], snowMat); k.box([mid + 0.6, H + 4.62, zc], [x1 - x0 + 2.8, 0.14, long + 0.4], snowMat);
    for (const x of [-7.6, -2.6, 2.6]) for (const z of [-0.6, 5.4]) k.rod([x, (E.height + H + 4.6) / 2, z], 0.16, H + 4.6 - E.height, white);
    for (const x of [9.6, x1 + 1]) k.rod([x, H / 2, z0 - over + 0.6], 0.2, H, white, 0.2, 24);
    { const g = new PlaneGeometry(4.6, H - 0.3), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 4); k.add(g, lattice, [13.7, H / 2 + 0.1, z0 - 0.75], [0, Math.PI, 0]); } { const g = new BoxGeometry(0.02, 4.2, long); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (long / 1.4), uv.getY(i) * 3); k.add(g, lattice, [x1 + 2.05, H + 2.2, zc]); }
    k.sheet([mid + 0.6, H + 2.2, z0 - over - 0.03], [4.2, 4.2], mosaic, [0, Math.PI, 0]); logo(k, [mid + 4.95, H + 2.2, z0 - over - 0.06], 1.3);
    k.box([E.minX - 0.04, E.height / 2, -3], [0.05, 3.3, 3.3], mosaic); k.box([l.door.at, 3, z0 - 0.9], [3.4, 0.14, 1.8], white); k.box([l.door.at, 2.92, z0 - 0.9], [2.4, 0.012, 0.07], M.warm);
    k.text(b.name, '#1f2a2e', [-0.7, E.height - 0.36, E.minZ - 0.04], 0.5); k.text(CENTER.toUpperCase(), '#1f2a2e', [mid + 0.6, H + 5.15, z0 - over - 0.2], 1);
  },
};
function Center({ of: b, n }: { of: Branch; n: number }) {
  const l = b.lobby, d = l.door, s = l.solid[0], at = outOf(b, { x: (s.minX + s.maxX) / 2, z: s.maxZ + 0.45 });
  return (
    <>
      <group position={[b.dx, 0, b.dz]} rotation-y={(b.turn * Math.PI) / 2}>
        <Built make={MAKE[n]} />
        <SlidingDoor door={EXIT} inside={CAFE.z0 + 0.05} at={n} />
        {d.side === 'front' ? <SlidingDoor door={{ x: d.at, z: 0, width: d.width, height: d.height }} inside={l.z0 + 0.05} at={n} /> : <SlidingDoor door={{ x: 0, z: d.at, width: d.width, height: d.height }} turned inside={l.x1 - 0.05} at={n} />}
        <Lamp position={[(ENTRANCE.x0 + l.x1) / 2, l.high - 0.8, 1]} color="#ffe8c8" intensity={9} distance={12} />
      </group>
      <Nearby away={() => Math.hypot(abroad.x - at.x, abroad.z - at.z)} make={34} show={34}><Attendant who={n} at={[at.x, at.z]} y={0} yaw={Math.PI + (b.turn * Math.PI) / 2} /></Nearby>
    </>
  );
}
const MAKE = BRANCHES.map((b) => (k: Kit) => DRAW[b.style](k, b));
export function Branches() {
  const h = useDay((d) => d.h);
  useEffect(() => lightUp(sky(h).dark), [h]);
  return <>{BRANCHES.map((b, n) => <Nearby key={b.name} away={() => Math.hypot(abroad.x - b.dx, abroad.z - b.dz)} make={330} show={330}><Center of={b} n={n} /></Nearby>)}</>;
}
