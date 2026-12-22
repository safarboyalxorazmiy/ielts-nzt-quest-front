/** The snack machine in the hall, and the snack in front of the visitor's face while they eat it. Every packet of a brand is one
 *  shape with one wrapper, so a full machine costs a handful of draws. */
import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { BoxGeometry, type BufferGeometry, CylinderGeometry, DoubleSide, type Group, InstancedMesh, LatheGeometry, type Material, type Mesh, MeshStandardMaterial, Object3D, TorusGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M } from './finishes';
import { SHELVES, VENDING } from './layout';
import { meals } from './meals';
import { Box, FLAT, Sheet } from './shapes';
import { BITES, DROP_SECONDS, EAT_SECONDS, GLASS_X, type Shape, type Snack, SNACKS, useSnacks } from './snacks';
import { snackWrapper, vendingPanel, vendingSign } from './textures';

const smooth = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const HEIGHT: Record<Shape, number> = { bag: 0.2, bar: 0.165, box: 0.16, tube: 0.21, can: 0.135 };

/** Turned on a lathe, bottom to top: [radius, height] pairs. */
const turned = (...p: [number, number][]) => new LatheGeometry(p.map(([r, y]) => new Vector2(r, y)), 36);
const moved = (g: BufferGeometry, x: number, y: number, z: number, rx = 0) => { if (rx) g.rotateX(rx); return g.translate(x, y, z); };

function shape(kind: Shape): BufferGeometry {
  const h = HEIGHT[kind];
  if (kind === 'tube' || kind === 'can') {
    const R = kind === 'can' ? 0.034 : 0.036, low = kind === 'can' ? 0.008 : 0.004, high = kind === 'can' ? 0.013 : 0.012;
    const label = new CylinderGeometry(R, R, h - low - high, 40, 1, true).translate(0, (low - high) / 2, 0), uv = label.getAttribute('uv');
    // the label is printed twice round, its middle to the front
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 2 + 0.5);
    const T = h / 2, B = -h / 2;
    const ends = kind === 'can' ? [
      // the neck, its rolled rim and sunken lid; the domed foot; the ring pull and the mouth it opens
      turned([R, T - high], [R * 0.97, T - 0.009], [R * 0.86, T - 0.003], [R * 0.86, T - 0.0005], [R * 0.83, T], [R * 0.8, T - 0.001], [R * 0.79, T - 0.005], [0.0001, T - 0.0042]),
      turned([0.0001, B + 0.006], [R * 0.6, B + 0.002], [R * 0.74, B], [R * 0.8, B + 0.001], [R, B + low]),
      moved(new TorusGeometry(0.0062, 0.0013, 8, 20).scale(1, 1.25, 1), 0, T - 0.003, -0.004, -Math.PI / 2), moved(new BoxGeometry(0.008, 0.0012, 0.009), 0, T - 0.0032, 0.007),
    ] : [
      turned([R, B], [R * 1.03, B], [R * 1.03, B + low], [R, B + low]), turned([0.0001, B + 0.002], [R, B + 0.002]),
      turned([R * 1.05, T - high], [R * 1.05, T - 0.002], [R * 1.02, T], [R * 0.92, T], [R * 0.9, T - 0.002], [0.0001, T - 0.002]),
    ];
    return mergeGeometries([label, mergeGeometries(ends.map((e) => (e.index ? e.toNonIndexed() : e)))!].map((e) => (e.index ? e.toNonIndexed() : e)), true)!;
  }
  // a pillow of foil, blown up in the middle and pinched flat at its seams, with creases running in from them
  const [w, d] = kind === 'bag' ? [0.14, 0.074] : kind === 'bar' ? [0.066, 0.024] : [0.104, 0.05];
  const g = new BoxGeometry(w, h, d, 26, 40, 2), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / (w / 2), v = p.getY(i) / (h / 2), seam = Math.min(1, (1 - Math.abs(v)) / 0.09), side = p.getZ(i) < 0 ? 1.7 : 0;
    const full = kind === 'bag' ? (1 - Math.abs(u) ** 3) * (1 - Math.abs(v) ** 4) : (1 - Math.abs(u) ** 7) * (1 - Math.abs(v) ** 9);
    const crease = (Math.sin(u * 17 + side + v * 2.4) * 0.55 + Math.sin(u * 31 + v * 5 + side * 2)) * Math.abs(v) ** 2.2 * seam + Math.sin(u * 6 + v * 9 + side) * 0.35 * (1 - Math.abs(v));
    p.setZ(i, p.getZ(i) * Math.max(0.025, full) + Math.sign(p.getZ(i)) * crease * 0.0022 * Math.min(1, full * 3) * (kind === 'bag' ? 1.4 : 0.6));
    p.setX(i, p.getX(i) * (1 - (kind === 'bag' ? 0.05 : 0.02) * Math.cos(v * 1.5)));
    if (Math.abs(v) > 0.98) p.setY(i, p.getY(i) + (Math.round((u + 1) * 13) % 2 ? 0.0018 : 0) * Math.sign(v));   // the cut edge zigzags
  }
  g.computeVertexNormals();
  return g;
}
/** Foil and tin; the ends of a can are bare metal, those of a tube a clear lid. */
function wrapper({ brand, shape: s }: Snack): Material | Material[] {
  const round = s === 'can' || s === 'tube', map = snackWrapper(brand);
  const side = new MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.16, metalness: s === 'can' ? 0.5 : s === 'tube' ? 0.05 : 0.32, roughness: s === 'can' ? 0.26 : s === 'tube' ? 0.42 : 0.3 });
  return round ? [side, new MeshStandardMaterial({ color: s === 'can' ? '#d3d6da' : '#e9e6df', metalness: s === 'can' ? 0.9 : 0, roughness: 0.25, side: DoubleSide })] : side;
}

/** It faces +x, down the hall: its own width runs along z. */
const W = VENDING.maxZ - VENDING.minZ, D = VENDING.maxX - VENDING.minX, H = 1.92;
/** The window is on the left as you face it, the panel on the right. */
const PANEL = 0.2, GLASS_W = W - PANEL - 0.1, LOW = SHELVES[SHELVES.length - 1] - 0.03;
const COLUMNS = 4, DEEP = 3;
const slot = (c: number) => GLASS_X + ((c + 0.5) / COLUMNS - 0.5) * GLASS_W;

export function VendingMachine() {
  const parts = useMemo(() => SNACKS.map((s) => ({ geometry: shape(s.shape), material: wrapper(s) })), []);
  const rows = useMemo(() => {
    const at = new Object3D(), put = (m: InstancedMesh, i: number, x: number, y: number, z: number) => { at.position.set(x, y, z); at.updateMatrix(); m.setMatrixAt(i, at.matrix); };
    const packets = parts.map((p, s) => {
      const m = new InstancedMesh(p.geometry, p.material, 2 * DEEP);
      for (let i = 0; i < 2 * DEEP; i++) put(m, i, slot((s % 2) * 2 + (i % 2)), SHELVES[s >> 1] + HEIGHT[SNACKS[s].shape] / 2 + 0.007, D / 2 - 0.12 - (i >> 1) * 0.11);
      return m;
    });
    // the wire spirals that push the packets forward
    const coil = new InstancedMesh(new TorusGeometry(0.05, 0.0022, 6, 24), M.steel, SHELVES.length * COLUMNS * 6);
    SHELVES.forEach((y, s) => { for (let i = 0; i < COLUMNS * 6; i++) put(coil, s * COLUMNS * 6 + i, slot(i % COLUMNS), y + 0.06, D / 2 - 0.07 - Math.floor(i / COLUMNS) * 0.055); });
    return [...packets, coil];
  }, [parts]);
  const falling = useRef<Mesh>(null);
  useFrame(() => {
    const m = falling.current, { having } = useSnacks.getState();
    if (!m) return;
    const t = having && having.snack < SNACKS.length ? (performance.now() - having.at) / 1000 / DROP_SECONDS : 2;
    m.visible = t < 1;
    if (!having || t >= 1) return;
    const top = SHELVES[having.snack >> 1] + 0.09, fall = Math.max(0, (t - 0.5) / 0.28);
    m.geometry = parts[having.snack].geometry; m.material = parts[having.snack].material;
    m.position.set(slot((having.snack % 2) * 2 + 1), Math.max(LOW + 0.03, top - (top - LOW) * fall * fall), D / 2 - 0.12 + 0.075 * smooth(t / 0.5));
    m.rotation.set(Math.min(1, fall) * 1.35, 0, Math.min(1, fall) * 0.25);
  });
  return (
    <group position={[(VENDING.minX + VENDING.maxX) / 2, 0, (VENDING.minZ + VENDING.maxZ) / 2]} rotation-y={Math.PI / 2}>
      {/* the cabinet, open at the front behind the glass */}
      <Box at={[0, H / 2, -D / 2 + 0.02]} size={[W, H, 0.04]} mat={M.black} />
      {[-1, 1].map((s) => <Box key={s} at={[s * (W / 2 - 0.025), H / 2, 0]} size={[0.05, H, D]} mat={M.black} />)}
      <Box at={[0, H - 0.1, 0]} size={[W - 0.1, 0.2, D]} mat={M.black} />
      <Box at={[0, LOW / 2, 0]} size={[W - 0.1, LOW, D]} mat={M.black} />
      <Box at={[W / 2 - 0.05 - PANEL / 2, (LOW + H - 0.2) / 2, 0]} size={[PANEL, H - 0.2 - LOW, D]} mat={M.black} />
      {/* inside: a pale back wall, lit shelves */}
      <mesh position={[GLASS_X, (LOW + H - 0.2) / 2, -D / 2 + 0.045]}><planeGeometry args={[GLASS_W, H - 0.2 - LOW]} /><meshBasicMaterial color="#d9d6cf" /></mesh>
      {SHELVES.map((y) => (
        <group key={y}>
          <Box at={[GLASS_X, y, -0.03]} size={[GLASS_W, 0.012, D - 0.12]} mat={M.steel} />
          <Box at={[GLASS_X, y - 0.004, D / 2 - 0.085]} size={[GLASS_W, 0.022, 0.008]} mat={M.soft} />
        </group>
      ))}
      <Box at={[GLASS_X, H - 0.206, D / 2 - 0.1]} size={[GLASS_W - 0.04, 0.012, 0.03]} mat={M.soft} />
      {rows.map((m, i) => <primitive key={i} object={m} />)}
      <mesh ref={falling} visible={false} />
      <mesh position={[GLASS_X, (LOW + H - 0.2) / 2, D / 2 - 0.006]}><planeGeometry args={[GLASS_W, H - 0.2 - LOW]} /><meshStandardMaterial color="#cfe0e6" transparent opacity={0.1} roughness={0.05} metalness={0.3} depthWrite={false} /></mesh>
      {/* the name along the top, the panel, the hatch */}
      <mesh position={[0, H - 0.1, D / 2 + 0.002]}><planeGeometry args={[W - 0.06, 0.16]} /><meshBasicMaterial map={vendingSign()} toneMapped={false} /></mesh>
      <mesh position={[W / 2 - 0.05 - PANEL / 2, 1.25, D / 2 + 0.002]}><planeGeometry args={[PANEL - 0.03, (PANEL - 0.03) * 2.5]} /><meshBasicMaterial map={vendingPanel()} toneMapped={false} /></mesh>
      <Box at={[GLASS_X, 0.36, D / 2 + 0.004]} size={[GLASS_W - 0.1, 0.2, 0.012]} mat={M.steel} />
      <Box at={[GLASS_X, 0.355, D / 2 + 0.009]} size={[GLASS_W - 0.14, 0.15, 0.012]} mat={M.black} />
      <Sheet at={[0, 0.012, 0.1]} size={[W + 0.5, D + 0.6]} mat={M.contact} turn={FLAT} />
    </group>
  );
}

/** The snack being eaten: it comes up into view, to the mouth and away for each bite, and gets shorter. Drawn after the camera
 *  is placed and over a cleared depth buffer, like the paper cup (DrinkCup). */
const inHand = () => [...SNACKS.map((s) => { const material = wrapper(s); [material].flat().forEach((m) => { m.transparent = true; }); return { geometry: shape(s.shape), material }; }), ...meals()];

export function SnackInHand() {
  const camera = useThree((s) => s.camera);
  const holder = useRef<Group>(null), piece = useRef<Mesh>(null);
  const parts = useMemo(inHand, []);
  useFrame(() => {
    const h = holder.current, m = piece.current, { having } = useSnacks.getState();
    if (!h || !m) return;
    const t = having ? ((performance.now() - having.at) / 1000 - DROP_SECONDS) / EAT_SECONDS : -1;
    h.visible = !!having && t > 0 && t < 1;
    if (!having || !h.visible) return;
    const drink = SNACKS[having.snack]?.shape === 'can', up = Math.min(smooth(t / 0.16), smooth((1 - t) / 0.16));
    const bite = Math.max(...BITES.map((b) => 1 - smooth(Math.abs(t - b) / 0.085)));
    const left = drink ? 1 : 1 - 0.27 * BITES.filter((b) => t > b).length;
    h.position.copy(camera.position); h.quaternion.copy(camera.quaternion);
    m.geometry = parts[having.snack].geometry; m.material = parts[having.snack].material;
    m.scale.y = left;
    m.position.set(0.06 - 0.045 * bite, -0.42 + 0.27 * up + 0.05 * bite - (1 - left) * 0.05, -0.34 + 0.08 * bite);
    m.rotation.set((drink ? 0.7 : -0.35) * bite, 0.25 * (1 - bite), -0.12);
  }, 0);
  useLayoutEffect(() => { if (piece.current) piece.current.renderOrder = 1001; }, []);
  return (
    <group ref={holder} visible={false}>
      <mesh position={[0, 0, -0.2]} frustumCulled={false} renderOrder={1000} onBeforeRender={(gl) => gl.clearDepth()}>
        <planeGeometry args={[0.001, 0.001]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
      <mesh ref={piece} frustumCulled={false} />
    </group>
  );
}
