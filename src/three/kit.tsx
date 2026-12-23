/** Puts a building together out of many small shapes and hands it over as one mesh for each finish, so that a whole building is drawn in a
 *  few goes and nothing of it is left behind to be looked after. Made the first time somebody comes near, one building at a time. */
import { useFrame } from '@react-three/fiber';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { BufferAttribute, type BufferGeometry, CanvasTexture, CylinderGeometry, DoubleSide, Euler, ExtrudeGeometry, Group, type Material, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, type Path, PlaneGeometry, Quaternion, RepeatWrapping, type Shape, SRGBColorSpace, type Texture, TextureLoader, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ASSETS } from './assets';
import { reflecting } from './cityAir';
import { M, slab } from './finishes';
import type { P3 } from './shapes';
import { lettering } from './shopSigns';

export interface Hole { at: number; width: number; height: number; sill?: number; glass?: boolean }
export const glazing = reflecting(new MeshStandardMaterial({ color: '#cfdde4', transparent: true, opacity: 0.22, roughness: 0.03, metalness: 0.7, depthWrite: false, side: DoubleSide }), 1.1);
const lit = new Map<Texture, MeshBasicMaterial>();
/** A picture that shines by itself. */
export const shown = (map: Texture, clear = true) => { let m = lit.get(map); if (!m) lit.set(map, (m = new MeshBasicMaterial({ map, toneMapped: false, transparent: clear }))); return m; };
/** NZT's logo, and how wide it is for its height. */
export const NZT_WIDE = 288 / 103;
let nzt: MeshBasicMaterial | null = null;
export const nztSign = () => { if (!nzt) { const map = new TextureLoader().load(ASSETS.nzt); map.colorSpace = SRGBColorSpace; map.anisotropy = 8; nzt = shown(map); } return nzt; };

const m4 = new Matrix4(), q4 = new Quaternion(), e3 = new Euler(), v3 = new Vector3(), s3 = new Vector3();
export class Kit {
  private sets = new Map<string, { mat: Material; lit: boolean; flat: boolean; parts: BufferGeometry[] }>();
  private lit = false;
  /** Everything put in by `f` is in a lit room: the sun leaves it alone. */
  inside(f: () => void) { this.lit = true; f(); this.lit = false; }
  add(g: BufferGeometry, mat: Material, at: P3 = [0, 0, 0], turn: P3 = [0, 0, 0], size: P3 = [1, 1, 1], flat = false) {
    const c = g.clone(), n = c.attributes.position.count;
    for (const k of Object.keys(c.attributes)) if (!['position', 'normal', 'uv'].includes(k)) c.deleteAttribute(k);
    if (!c.attributes.uv) c.setAttribute('uv', new BufferAttribute(new Float32Array(n * 2), 2));
    if (!c.index) c.setIndex(Array.from({ length: n }, (_, i) => i));
    c.clearGroups(); c.applyMatrix4(m4.compose(v3.set(...at), q4.setFromEuler(e3.set(...turn)), s3.set(...size)));
    const key = `${mat.uuid}:${this.lit}:${flat}`, set = this.sets.get(key) ?? { mat, lit: this.lit, flat, parts: [] };
    set.parts.push(c); this.sets.set(key, set);
  }
  box(at: P3, size: P3, mat: Material, u = 0, turn?: P3) { this.add(slab(size[0], size[1], size[2], u), mat, at, turn); }
  rod(at: P3, r: number, h: number, mat: Material, top = r, sides = 20) { this.add(new CylinderGeometry(top, r, h, sides), mat, at); }
  sheet(at: P3, size: [number, number], mat: Material, turn?: P3) { this.add(new PlaneGeometry(...size), mat, at, turn); }
  /** Lettering that shines, `high` metres tall, read from -z unless `turn`ed. */
  text(words: string, colour: string, at: P3, high: number, turn = Math.PI, spacing = 6) { this.sheet(at, [high * 6.4, high], shown(lettering(words, colour, spacing)), [0, turn, 0]); }
  /** A wall with holes, along x (or along z when `turned`), its middle at `at`, from `y` up `h`. Holes with a sill, or marked `glass`, are glazed. */
  wall(at: number, from: number, to: number, y: number, h: number, thick: number, mat: Material, holes: Hole[] = [], turned = false, u = 0, glaze = true) {
    const put = (a: number, b: number): P3 => (turned ? [at, y + b, a] : [a, y + b, at]), size = (w: number, k: number, t = thick): P3 => (turned ? [t, k, w] : [w, k, t]);
    const piece = (a: number, b: number, c: number, d: number) => { if (b - a > 0.001 && d - c > 0.001) this.box(put((a + b) / 2, (c + d) / 2), size(b - a, d - c), mat, u); };
    let x = from;
    for (const o of [...holes].sort((a, b) => a.at - b.at)) {
      const a = o.at - o.width / 2, b = o.at + o.width / 2, sill = o.sill ?? 0; piece(x, a, 0, h); piece(a, b, o.height, h); piece(a, b, 0, sill); x = b;
      if (!glaze || (o.sill === undefined && !o.glass)) continue;
      const n = Math.max(1, Math.round(o.width / 1.6)), mid = (sill + o.height) / 2, tall = o.height - sill;
      for (let i = 0; i <= n; i++) this.box(put(a + 0.03 + ((o.width - 0.06) * i) / n, mid), size(0.06, tall, 0.1), M.black);
      for (const v of [sill + 0.03, o.height - 0.03]) this.box(put(o.at, v), size(o.width, 0.06, 0.1), M.black);
      this.add(new PlaneGeometry(o.width, tall), glazing, put(o.at, mid), turned ? [0, Math.PI / 2, 0] : [0, 0, 0]);
    }
    piece(x, to, 0, h);
  }
  /** A flat outline pushed out `deep`, standing up: x and y as given, its front at z. */
  cut(shape: Shape, deep: number, mat: Material, at: P3, turn?: P3, u = 1) {
    const g = new ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false, curveSegments: 20 }), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / u, uv.getY(i) / u);
    this.add(g, mat, at, turn);
  }
  done(): Group {
    const out = new Group();
    for (const s of this.sets.values()) {
      const g = s.parts.length > 1 ? mergeGeometries(s.parts)! : s.parts[0]; if (s.parts.length > 1) s.parts.forEach((p) => p.dispose());
      const m = new Mesh(g, s.mat); m.userData = { lit: s.lit, flat: s.flat }; m.matrixAutoUpdate = false; out.add(m);
    }
    return out;
  }
}
/** Drawn from a kit. */
export function Built({ make }: { make(k: Kit): void }) {
  const group = useMemo(() => { const k = new Kit(); make(k); return k.done(); }, [make]);
  useEffect(() => () => { group.traverse((o) => { (o as Mesh).geometry?.dispose(); }); }, [group]);
  return <primitive object={group} />;
}
let busy = 0;
/** Comes into being the first time `away()` is less than `make` metres, no two in the same tenth of a second; shown while it is less than `show`. */
export function Nearby({ away, make, show, children }: { away(): number; make: number; show: number; children: ReactNode }) {
  const [is, set] = useState(false), ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    const d = away(); if (ref.current) ref.current.visible = d < show;
    if (!is && d < make && clock.elapsedTime > busy) { busy = clock.elapsedTime + 0.1; set(true); }
  }, -4);
  return <group ref={ref}>{is && children}</group>;
}

/** A pattern painted once and repeated, one tile to a metre of the shape's own measure. */
export function pattern(w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void): CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h; let seed = w * 7 + h; draw(c.getContext('2d')!, () => ((seed = (seed * 16807) % 2147483647) / 2147483647));
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}
const nights: { m: MeshStandardMaterial; much: number }[] = [];
/** A front of windows, `across` by `up` of them on the picture, some of which light up as it gets dark. */
export function windows(across: number, up: number, wall: string, pane: string, frame: [number, number, number, number], much = 1): MeshStandardMaterial {
  const px = 64, draw = (glow: boolean) => pattern(across * px, up * px, (g, r) => {
    g.fillStyle = glow ? '#000' : wall; g.fillRect(0, 0, across * px, up * px);
    for (let i = 0; i < across; i++) for (let j = 0; j < up; j++) {
      const on = r(), x = (i + frame[0]) * px, y = (j + frame[1]) * px, w = frame[2] * px, h = frame[3] * px;
      if (glow) { if (on > 0.55) { g.fillStyle = on > 0.9 ? '#cfdcf0' : `rgb(${200 + on * 50},${140 + on * 60},${70 + on * 60})`; g.globalAlpha = 0.35 + 0.6 * ((on * 13) % 1); g.fillRect(x, y, w, h); g.globalAlpha = 1; } continue; }
      g.fillStyle = pane; g.fillRect(x, y, w, h); g.fillStyle = `rgba(255,255,255,${0.04 + 0.08 * on})`; g.fillRect(x, y, w, h * 0.5);
      if (on > 0.6) { g.fillStyle = 'rgba(232,224,208,.35)'; g.fillRect(x, y, w * 0.3, h); }
    }
  });
  const m = reflecting(new MeshStandardMaterial({ map: draw(false), emissiveMap: draw(true), emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.3, metalness: 0.25 }), 0.9);
  nights.push({ m, much }); return m;
}
/** `dark`: 0 by day to 1 at night. */
export const lightUp = (dark: number) => nights.forEach(({ m, much }) => { m.emissiveIntensity = much * Math.max(0, dark * 1.2 - 0.2); });
/** An arch that comes to a point: half its width, how high its sides go before it turns in, and how high it is in all. */
export function pointed<T extends Path>(half: number, side: number, top: number, s: T): T {
  s.moveTo(-half, 0); s.lineTo(-half, side); s.bezierCurveTo(-half, side + (top - side) * 0.55, -half * 0.45, top - (top - side) * 0.18, 0, top); s.bezierCurveTo(half * 0.45, top - (top - side) * 0.18, half, side + (top - side) * 0.55, half, side); s.lineTo(half, 0); s.closePath(); return s;
}
