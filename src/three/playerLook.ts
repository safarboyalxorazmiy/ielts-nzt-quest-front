/** The visitor's own looks, seen in mirrors: fair skin, blue eyes, a light beard and moustache, long brown hair, and a navy
 *  jacket over beige chinos. The Rocketbox character is repainted and dressed here, so nothing more is downloaded. Not a likeness of anybody. */
import { type Bone, BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial, type Object3D, SRGBColorSpace, type Texture, Vector3 } from 'three';

const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The same numbers every time, so the visitor looks the same on every visit. */
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** How thickly the beard grows at a point of the face's picture (1024 across, the nose at 512): 0 none to 1. */
export function beardAt(x: number, y: number): number {
  const dx = Math.abs(x - 512);
  const lips = ((x - 512) / 56) ** 2 + ((y - 414) / 21) ** 2;
  if (lips < 1) return 0;
  const moustache = smooth(62, 44, dx) * smooth(371, 382, y) * smooth(404, 394, y) * (0.55 + 0.45 * smooth(0, 14, dx));
  const corners = smooth(74, 62, dx) * smooth(48, 56, dx) * smooth(384, 398, y) * smooth(470, 440, y) * 0.7;
  const chin = smooth(78, 40, dx) * smooth(434, 456, y) * smooth(520, 492, y);
  // along the jaw, rising to the ears
  const line = 474 - 105 * smooth(70, 225, dx), jaw = smooth(40, 80, dx) * smooth(232, 212, dx) * smooth(line - 40, line + 14, y) * smooth(line + 64, line + 18, y) * 0.5;
  return Math.max(moustache * 0.8, corners * 0.7, chin * 0.85, jaw);
}

/** A material's picture, painted over. */
function repaint(m: MeshStandardMaterial, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const old = m.map as Texture, img = old.image as ImageBitmap, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0); paint(g, c.width, c.height);
  const t = new CanvasTexture(c); t.flipY = old.flipY; t.colorSpace = SRGBColorSpace; t.wrapS = old.wrapS; t.wrapT = old.wrapT; t.anisotropy = 4;
  const own = m.clone(); own.map = t; return own;
}
function pixels(g: CanvasRenderingContext2D, w: number, h: number, f: (d: Uint8ClampedArray, i: number, x: number, y: number) => void) {
  const all = g.getImageData(0, 0, w, h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) f(all.data, i, x, y);
  g.putImageData(all, 0, 0);
}
const fair = (d: Uint8ClampedArray, i: number, k = 1) => { d[i] *= 1 + 0.06 * k; d[i + 1] *= 1 + 0.12 * k; d[i + 2] *= 1 + 0.5 * k; };
const brown = (d: Uint8ClampedArray, i: number, light: number, k: number) => { const l = 34 + light * 420; d[i] += (l - d[i]) * k; d[i + 1] += (l * 0.72 - d[i + 1]) * k; d[i + 2] += (l * 0.5 - d[i + 2]) * k; };

function face(g: CanvasRenderingContext2D, w: number, h: number) {
  const EYE = [270, 955], IRIS = 18;
  pixels(g, w, h, (d, i, x, y) => {
    const light = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
    if (y < 715 && !(x < 235 && y > 600)) { const k = smooth(0.2, 0.42, light), hair = y < 285 || Math.abs(x - 512) > 175 ? 1 : 0.35; fair(d, i, k); brown(d, i, light, (1 - k) * hair * smooth(500, 470, y)); return; }
    const r = Math.hypot(x - EYE[0], y - EYE[1]);
    if (r < IRIS + 2 && light < 0.75) {   // blue, darker at the rim; the pupil and the light in the eye stay
      const k = smooth(5.5, 7.5, r) * smooth(IRIS + 2, IRIS - 1, r), l = (0.5 + light * 1.5) * (1 - 0.45 * smooth(12, IRIS, r));
      d[i] += (78 * l - d[i]) * k; d[i + 1] += (116 * l - d[i + 1]) * k; d[i + 2] += (158 * l - d[i + 2]) * k;
    }
  });
  const dice1 = dice(4801); g.lineCap = 'round';
  // the shade of it on the skin, then hair by hair
  pixels(g, w, h, (d, i, x, y) => { if (y < 365 || y > 530) return; const k = beardAt(x, y) * 0.34; d[i] += (104 - d[i]) * k; d[i + 1] += (76 - d[i + 1]) * k; d[i + 2] += (58 - d[i + 2]) * k; });
  for (let n = 0; n < 22000; n++) {
    const x = 270 + dice1() * 484, y = 365 + dice1() * 165; if (dice1() > beardAt(x, y)) continue;
    const side = Math.sign(x - 512) || 1, lip = y < 404 && Math.abs(x - 512) < 62, long = 3 + dice1() * 4, lean = side * (lip ? 0.9 : 0.25) + (dice1() - 0.5) * 0.7, tone = dice1();
    g.strokeStyle = `rgba(${58 + tone * 50},${40 + tone * 34},${28 + tone * 24},${0.22 + dice1() * 0.33})`; g.lineWidth = 0.45 + dice1() * 0.45;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + lean * long, y + long); g.stroke();
  }
}
/** The hands match the face, and the tracksuit becomes a plain navy jacket over a white T-shirt, beige chinos and white trainers. */
function clothes(g: CanvasRenderingContext2D, w: number, h: number) {
  // the stripes go: each is filled in from the cloth on either side of it
  const all = g.getImageData(0, 0, w, h), D = all.data, r = dice(77);
  const fill = (x0: number, x1: number, y0: number, y1: number, down = false) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const k = down ? (y - y0) / (y1 - y0) : (x - x0) / (x1 - x0), a = (down ? y0 * w + x : y * w + x0) * 4, b = (down ? y1 * w + x : y * w + x1) * 4, i = (y * w + x) * 4, n = (r() - 0.5) * 5;
      for (let c = 0; c < 3; c++) D[i + c] = D[a + c] * (1 - k) + D[b + c] * k + n;
    }
  };
  fill(132, 182, 440, 806); fill(842, 894, 440, 806); fill(138, 158, 0, 410); fill(870, 892, 0, 410);
  fill(374, 468, 447, 490, true); fill(556, 650, 447, 490, true);
  g.putImageData(all, 0, 0);
  pixels(g, w, h, (d, i, x, y) => {
    const R = d[i] || 1, gr = d[i + 1] / R, br = d[i + 2] / R, light = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
    if (y > 845 && (x < 262 || x > 762) && gr > 0.42 && br < 0.86) { fair(d, i, smooth(0.42, 0.55, gr) * smooth(0.86, 0.76, br) * smooth(60, 100, d[i])); return; }
    const to = (c: number[], l: number, k: number) => c.forEach((v, n) => { d[i + n] += (v * l - d[i + n]) * k; });
    const red = smooth(0.62, 0.45, gr) * smooth(14, 30, R);
    if (y < 474 && (x < 318 || x > 706) && red < 0.5) { const weave = 0.97 + 0.06 * (((x + y) >> 1) & 1); to([176, 154, 122], (0.62 + light * 2.6) * weave, 1); }
    else if (y > 850 && ((x > 205 && x < 400) || (x > 625 && x < 820))) to([225, 225, 222], Math.min(1.1, light * 1.35), red);
    else if (red > 0 && red < 1 && y > 440 && y < 850) to([150, 152, 158], light * 1.6, 1);   // the zips' edges: steel, not pink
    if (red > 0) to([27, 36, 56], 0.35 + light * 3.4, red);
    else if (y > 440 && y < 500 && x > 372 && x < 652) to([27, 36, 56], 0.95, 1);   // what is left of the stripes at the collar
  });
}

/** One picture of a lock of hair: fine strands, thinning out to its ends. */
function strands() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d')!, r = dice(911);
  g.lineCap = 'round';
  for (let n = 0; n < 900; n++) {
    const x = 128 + (r() + r() - 1) * 122, end = 512 * (1 - r() * r() * 0.5 - (Math.abs(x - 128) / 128) * 0.15), t = r(), sway = (r() - 0.5) * 40;
    g.strokeStyle = `rgb(${52 + t * 74},${35 + t * 51},${23 + t * 34})`; g.lineWidth = 0.9 + r() * 1.1;
    g.beginPath(); g.moveTo(x, -4); g.bezierCurveTo(x + sway * 0.3, end * 0.35, x - sway * 0.5, end * 0.7, x + (128 - x) * 0.4 + sway, end); g.stroke();
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}

/** Long locks from a parting down the middle: over the head, behind the face, and waving down to the shoulders. `skull`: the head's
 *  points, from its `middle`, which the hair must lie outside of. */
function locks(skull: Vector3[], middle: Vector3): BufferGeometry {
  const p: number[] = [], uv: number[] = [], ix: number[] = [], r = dice(2027), STEPS = 26, ACROSS = 3, OVER = 0.46;
  const reach = skull.map((v) => v.length()), unit = skull.map((v) => v.clone().normalize());
  /** How far out the head goes in a direction, without its small bumps. */
  const surface = (d: Vector3) => { let m = 0; for (let i = 0; i < unit.length; i++) { const c = unit[i].dot(d); if (c > 0.965) m = Math.max(m, reach[i] * (0.88 + 0.12 * smooth(0.965, 0.993, c))); } return m || 0.1; };
  const lock = (a: number, side: number, out: number, wide: number, long: number) => {
    const wave = r() * 6.3, bend = 0.006 + r() * 0.008, flip = 0.004 + r() * 0.024, drift = (r() - 0.5) * 0.12, base = p.length / 3;
    // the ones that frame the face start at the forehead, the ones behind further back along the parting
    const up = 0.66 + 1.45 * smooth(1.12, 2.6, a) + (r() - 0.5) * 0.1, from = new Vector3(side * 0.012, Math.sin(up), Math.cos(up)).normalize(), to = new Vector3(side * Math.sin(a), 0, Math.cos(a));
    const angle = from.angleTo(to), line: Vector3[] = [], normals: Vector3[] = [], edge = surface(to);
    for (let i = 0; i <= STEPS; i++) {
      const t = i / STEPS;
      if (t <= OVER) {
        const k = t / OVER, d = from.clone().multiplyScalar(Math.sin((1 - k) * angle)).addScaledVector(to, Math.sin(k * angle)).divideScalar(Math.sin(angle));
        line.push(d.clone().multiplyScalar(surface(d) + 0.001 + (out + 0.006) * smooth(0, 0.5, k) + 0.003 * Math.sin(wave + k * 6) * k)); normals.push(d);
      } else {
        const k = (t - OVER) / (1 - OVER), at = a + drift * k + 0.2 * Math.sin(wave + k * 8) * k ** 0.7, d = new Vector3(side * Math.sin(at), 0, Math.cos(at));
        const full = edge + 0.007 + out + 0.006 * Math.sin(Math.min(1, k * 2) * Math.PI) - 0.014 * smooth(0.35, 0.75, k) + flip * smooth(0.7, 1, k) + bend * Math.sin(wave + k * 7) * k;
        line.push(d.clone().multiplyScalar(full).setY(-long * k)); normals.push(d);
      }
    }
    const along = new Vector3(), across = new Vector3(), q = new Vector3();
    line.forEach((c, i) => {
      const t = i / STEPS, w = wide * (0.55 + 0.45 * smooth(0, 0.3, t)) * (1 - 0.35 * smooth(0.75, 1, t));
      along.subVectors(line[Math.min(STEPS, i + 1)], line[Math.max(0, i - 1)]); across.crossVectors(along, normals[i]).normalize();
      for (let j = 0; j <= ACROSS; j++) {
        const o = j / ACROSS - 0.5; q.copy(c).addScaledVector(across, o * w).addScaledVector(normals[i], 0.0035 * (1 - 4 * o * o)).add(middle);
        p.push(q.x, q.y, q.z); uv.push(j / ACROSS, 1 - t);
        if (i && j) { const k = base + i * (ACROSS + 1) + j, u = k - ACROSS - 1; ix.push(u - 1, k - 1, k, u - 1, k, u); }
      }
    });
  };
  for (const side of [1, -1]) for (const [n, out, wide, long] of [[24, 0, 0.042, 0.165], [28, 0.003, 0.032, 0.18], [30, 0.006, 0.022, 0.195]] as const)
    for (let i = 0; i < n; i++) { const a = 1.14 + ((Math.PI + 0.08 - 1.14) * (i + r() * 0.6)) / (n - 0.4); lock(a, side, out, wide, long * (0.76 + r() * 0.3) * (0.8 + 0.2 * smooth(1.14, 1.8, a))); }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(p, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}

/** Gives the visitor's figure its looks. Call it once, while the figure still stands as it was modelled. */
export function dressPlayer(body: Object3D) {
  body.updateMatrixWorld(true);
  const head = body.getObjectByName('Bip01_Head') as Bone | undefined; if (!head) return () => {};
  const skull: Vector3[] = [], made: { dispose(): void }[] = [];
  body.traverse((o) => {
    const m = o as Mesh; if (!m.isMesh) return;
    const old = m.material as MeshStandardMaterial;
    if (/_opacity/i.test(old.name)) { m.visible = false; return; }   // the short hair's loose ends
    if (/_head/i.test(old.name)) {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) skull.push(new Vector3().fromBufferAttribute(p, i));
    }
    const own = repaint(old, /_head/i.test(old.name) ? face : clothes); m.material = own; made.push(own, own.map!);
  });
  let top = -9, z0 = 9, z1 = -9;
  skull.forEach((v) => { top = Math.max(top, v.y); });
  skull.forEach((v) => { if (v.y > top - 0.09) { z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); } });
  const middle = new Vector3(0, top - 0.115, (z0 + z1) / 2), above = skull.map((v) => v.clone().sub(middle)).filter((v) => v.y > -0.03);
  const map = strands(), hair = new MeshStandardMaterial({ map, alphaTest: 0.35, side: DoubleSide, roughness: 0.55 }), mesh = new Mesh(locks(above, middle), hair);
  mesh.frustumCulled = false; body.add(mesh); mesh.updateMatrixWorld(true); head.attach(mesh); made.push(mesh.geometry, hair, map);
  return () => made.forEach((d) => d.dispose());
}
