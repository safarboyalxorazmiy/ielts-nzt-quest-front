/** The entrance lobby off the hall, with glass doors to the street, a staircase and two lifts; the lounge above it; and the roof
 *  terrace over the exam room, deep in snow, looking out on the town. */
import { Lamp } from './Lamps';
import { useFrame } from '@react-three/fiber';
import { Suspense, useMemo, useRef, useState } from 'react';
import { BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, type Group, type Material, type Mesh, MeshBasicMaterial, MeshStandardMaterial, SRGBColorSpace } from 'three';
import { ASSETS } from './assets';
import { NZT_WIDE, nztSign } from './kit';
import { wallPieces } from './Doors';
import { M } from './finishes';
import { SlidingDoor, snowMat } from './Garden';
import { BRICK, brick } from './photo';
import { cabAt, CENTER, ENTRANCE, ENTRY_SHELL, EXAM_SHELL, FRONT_DOOR, LIFT_BUTTONS, LIFT_PANEL, type LiftButton, LIFTS, SHAFT, SOFAS, STAIRS, TERRACE, TERRACE_DOOR, UP } from './layout';
import { lettering } from './shopSigns';
import { aimed, updateLifts } from './lifts';
import { pose } from './pose';
import { Prop } from './Prop';
import { Box, FLAT, Sheet, type P3 } from './shapes';

const E = ENTRANCE, CX = (E.x0 + E.x1) / 2, CZ = (E.z0 + E.z1) / 2, W = E.x1 - E.x0, D = E.z1 - E.z0;
const TOP = UP + 2.7;   // the lounge's ceiling
const wallMat = new MeshStandardMaterial({ color: '#e6e1d6', roughness: 0.95 });
const glassMat = new MeshStandardMaterial({ color: '#dbe8f2', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.2, depthWrite: false, side: DoubleSide });

interface Hole { at: number; width: number; height: number; sill?: number }
/** A wall with holes in it, along x (or along z when `turned`), standing at `y`; holes with a sill are glazed. */
function Wall({ at, from, to, y, h, thick, holes = [], turned = false, mat = wallMat, glaze = true, u }: { at: number; from: number; to: number; y: number; h: number; thick: number; holes?: Hole[]; turned?: boolean; mat?: Material; glaze?: boolean; u?: [number, number] }) {
  const pieces = wallPieces(holes.map((o) => ({ x: o.at, z: 0, width: o.width, height: o.height, open: false })), from, to, h);
  const put = (a: number, b: number): P3 => (turned ? [at, b, a] : [a, b, at]), size = (w: number, k: number, t = thick): P3 => (turned ? [t, k, w] : [w, k, t]);
  return (
    <group position={[0, y, 0]}>
      {pieces.map(([a, b, w, k], i) => <Box key={i} at={put(a, b)} size={size(w, k)} mat={mat} u={u?.[0]} v={u?.[1]} />)}
      {holes.map((o) => o.sill !== undefined && (
        <group key={o.at}>
          <Box at={put(o.at, o.sill / 2)} size={size(o.width, o.sill)} mat={mat} u={u?.[0]} v={u?.[1]} />
          {glaze && <Glazing at={put(o.at, (o.sill + o.height) / 2)} width={o.width} height={o.height - o.sill} turned={turned} />}
        </group>
      ))}
    </group>
  );
}
function Glazing({ at, width, height, turned }: { at: P3; width: number; height: number; turned: boolean }) {
  const n = Math.max(1, Math.round(width / 1.3));
  return (
    <group position={at} rotation-y={turned ? Math.PI / 2 : 0}>
      {Array.from({ length: n + 1 }, (_, i) => <Box key={i} at={[-width / 2 + 0.02 + ((width - 0.04) * i) / n, 0, 0]} size={[0.05, height, 0.08]} mat={M.black} />)}
      {[-1, 1].map((s) => <Box key={s} at={[0, s * (height / 2 - 0.02), 0]} size={[width, 0.05, 0.082]} mat={M.black} />)}
      <mesh material={glassMat}><planeGeometry args={[width, height]} /></mesh>
    </group>
  );
}

const boards = new Map<string, CanvasTexture>();
function board(w: number, h: number, rows: [string, string][]): CanvasTexture {
  const key = JSON.stringify([w, h, rows]);
  let t = boards.get(key);
  if (!t) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d')!; g.fillStyle = '#17181a'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle';
    const k = h / rows.length;
    rows.forEach(([a, b], i) => {
      const y = k * (i + 0.5);
      g.fillStyle = '#d9a566'; g.font = `800 ${k * 0.56}px system-ui, Arial`; g.textAlign = a && b ? 'left' : 'center'; g.fillText(a, a && b ? w * 0.06 : w / 2, y);
      g.fillStyle = '#f3e6d3'; g.font = `600 ${k * 0.34}px system-ui, Arial`; g.textAlign = 'left'; g.fillText(b, w * 0.2, y, w * 0.76);
    });
    t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; boards.set(key, t);
  }
  return t;
}
const Board = ({ at, size, rows, turn, px = 640 }: { at: P3; size: [number, number]; rows: [string, string][]; turn: number; px?: number }) => (
  <mesh position={at} rotation-y={turn}><planeGeometry args={size} /><meshBasicMaterial map={board(px, Math.round((px * size[1]) / size[0]), rows)} toneMapped={false} /></mesh>
);

/** A flat sheet through four corners (low near, low far, high far, high near). */
function quad(a: P3, b: P3, c: P3, d: P3): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([...a, ...b, ...c, ...a, ...c, ...d]), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 4, 0, 4, 3, 0, 0, 4, 3, 0, 3]), 2));
  g.computeVertexNormals();
  return g;
}

const STEPS = 20;
const walnutSheet = M.walnut.clone(); walnutSheet.side = DoubleSide;
function Stairs() {
  const { x0, x1, z0, z1 } = STAIRS, w = x1 - x0, run = (z1 - z0) / STEPS, rise = UP / STEPS, X = x1 + 0.03;
  const slope = Math.atan2(UP, z1 - z0), len = Math.hypot(UP, z1 - z0), mid = (z0 + z1) / 2;
  const { rail } = useMemo(() => ({
    rail: quad([X, 0.12, z0], [X, UP, z1], [X, UP + 1, z1], [X, 1.12, z0]),
  }), [X, z0, z1]);
  // the side is filled in as two sheets: under the flight, and the store beneath the landing
  const store = useMemo(() => quad([X, 0, z1], [X, 0, E.z1], [X, UP - 0.05, E.z1], [X, UP - 0.05, z1]), [X, z1]);
  const flight = useMemo(() => quad([X, 0, z0], [X, 0, z1], [X, UP, z1], [X, 0.02, z0]), [X, z0, z1]);
  return (
    <group>
      {Array.from({ length: STEPS }, (_, i) => (
        <group key={i}>
          <Box at={[(x0 + x1) / 2, (i + 1) * rise - 0.025, z0 + (i + 0.5) * run]} size={[w, 0.05, run + 0.03]} mat={M.oak} u={1.2} />
          <Box at={[(x0 + x1) / 2, (i + 0.5) * rise - 0.02, z0 + i * run + 0.012]} size={[w, rise, 0.02]} mat={M.ceiling} />
          <Box at={[(x0 + x1) / 2, (i + 1) * rise - 0.057, z0 + i * run - 0.012]} size={[w - 0.1, 0.008, 0.012]} mat={M.warm} />
        </group>
      ))}
      <mesh geometry={flight} material={walnutSheet} /><mesh geometry={store} material={walnutSheet} />
      <mesh geometry={rail} material={glassMat} />
      <Box at={[X, UP / 2 + 1.14, mid]} size={[0.05, 0.05, len + 0.05]} mat={M.black} turn={[-slope, 0, 0]} />
      <Box at={[X, UP / 2 + 0.1, mid]} size={[0.06, 0.1, len]} mat={M.black} turn={[-slope, 0, 0]} />
      {/* upstairs: glass round the opening */}
      {[[X, (z0 + z1) / 2, z1 - z0, true], [(x0 + x1) / 2, z0 - 0.03, w, false]].map(([x, z, l, alongZ], i) => (
        <group key={i} position={[x as number, UP, z as number]} rotation-y={alongZ ? Math.PI / 2 : 0}>
          <mesh position={[0, 0.5, 0]} material={glassMat}><planeGeometry args={[l as number, 1]} /></mesh>
          <Box at={[0, 1.02, 0]} size={[(l as number) + 0.04, 0.04, 0.05]} mat={M.black} />
          <Box at={[0, 0.02, 0]} size={[l as number, 0.06, 0.06]} mat={M.black} />
        </group>
      ))}
    </group>
  );
}

/** A pair of lift doors sliding apart along z, each with a tall narrow window. */
function LiftDoors({ x, y, z, open }: { x: number; y: number; z: number; open: () => number }) {
  const a = useRef<Group>(null), b = useRef<Group>(null);
  useFrame(() => { const d = open(), k = d * d * (3 - 2 * d) * 0.49; if (a.current) a.current.position.z = -0.25 - k; if (b.current) b.current.position.z = 0.25 + k; });
  const LOW = 0.62, HIGH = 1.92, WIDE = 0.2;
  return (
    <group position={[x, y, z]}>
      {[a, b].map((r, i) => (
        <group key={i} ref={r}>
          {[-1, 1].map((s) => <Box key={s} at={[0, 1.08, s * (0.25 - (0.5 - WIDE) / 4)]} size={[0.025, 2.16, (0.5 - WIDE) / 2]} mat={brushed} />)}
          <Box at={[0, LOW / 2, 0]} size={[0.025, LOW, WIDE]} mat={brushed} />
          <Box at={[0, (HIGH + 2.16) / 2, 0]} size={[0.025, 2.16 - HIGH, WIDE]} mat={brushed} />
          {[-1, 1].map((s) => <Box key={s} at={[0, (LOW + HIGH) / 2, s * (WIDE / 2 - 0.006)]} size={[0.032, HIGH - LOW, 0.012]} mat={M.black} />)}
          {[LOW, HIGH].map((h) => <Box key={h} at={[0, h, 0]} size={[0.032, 0.014, WIDE]} mat={M.black} />)}
          <mesh position={[0, (LOW + HIGH) / 2, 0]} rotation-y={Math.PI / 2} material={glassMat}><planeGeometry args={[WIDE, HIGH - LOW]} /></mesh>
        </group>
      ))}
    </group>
  );
}
/** Steel brushed upright. */
const brushed = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d')!; g.fillStyle = '#a9adb1'; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 900; i++) { const v = (i * 7919) % 100; g.fillStyle = v > 50 ? `rgba(255,255,255,${v / 1100})` : `rgba(30,34,40,${(50 - v) / 520})`; g.fillRect((i * 97.3) % 256, 0, 0.7, 64); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  return new MeshStandardMaterial({ map: t, metalness: 0.75, roughness: 0.36 });
})();

/** A round steel button with its sign; it lights up amber while `on`. */
const signs = new Map<string, [MeshStandardMaterial, MeshStandardMaterial]>();
function sign(id: string): [MeshStandardMaterial, MeshStandardMaterial] {
  let s = signs.get(id);
  if (!s) {
    const make = (lit: boolean) => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d')!; g.fillStyle = lit ? '#3a2408' : '#d5d8da'; g.fillRect(0, 0, 128, 128);
      g.strokeStyle = g.fillStyle = lit ? '#ffb648' : '#1b1d20'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round';
      if (lit) { g.beginPath(); g.arc(64, 64, 57, 0, 7); g.stroke(); }
      const tri = (x: number, y: number, dx: number, dy: number) => { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x - dx - dy, y - dy - dx); g.lineTo(x - dx + dy, y - dy + dx); g.closePath(); g.fill(); };
      if (id === 'up') tri(64, 62, 0, -20); else if (id === 'down') tri(64, 66, 0, 20);
      else if (id === 'open' || id === 'close') { const k = id === 'open' ? 1 : -1; tri(64 - 23, 64, -11 * k, 0); tri(64 + 23, 64, 11 * k, 0); g.fillRect(61, 40, 6, 48); }
      else if (id === 'bell') { g.beginPath(); g.moveTo(36, 84); g.quadraticCurveTo(46, 74, 46, 58); g.arc(64, 56, 18, Math.PI, 0); g.quadraticCurveTo(82, 74, 92, 84); g.closePath(); g.fill(); g.beginPath(); g.arc(64, 92, 7, 0, 7); g.fill(); }
      else { g.font = '700 74px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(id, 64, 68); }
      const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
      return new MeshStandardMaterial({ map: t, roughness: 0.35, metalness: lit ? 0 : 0.4, ...(lit ? { emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 1.6 } : {}) });
    };
    signs.set(id, (s = [make(false), make(true)]));
  }
  return s;
}
/** Faces +z. */
function Button({ at, id, r = 0.029, on, near }: { at: P3; id: string; r?: number; on: () => boolean; near?: () => boolean }) {
  const cap = useRef<Mesh>(null), ring = useRef<Mesh>(null);
  useFrame(() => { if (cap.current) { const lit = on(); cap.current.material = sign(id)[lit ? 1 : 0]; cap.current.position.z = lit ? 0.0107 : 0.0115; } if (ring.current) ring.current.visible = !!near?.(); });
  return (
    <group position={at}>
      <mesh rotation-x={Math.PI / 2} position={[0, 0, 0.004]} material={M.black}><cylinderGeometry args={[r + 0.005, r + 0.005, 0.008, 32]} /></mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, 0, 0.0055]} material={M.steel}><cylinderGeometry args={[r, r, 0.01, 32]} /></mesh>
      <mesh ref={cap}><circleGeometry args={[r * 0.96, 32]} /></mesh>
      <mesh ref={ring} position={[0, 0, 0.0118]} visible={false}><ringGeometry args={[r + 0.002, r + 0.006, 36]} /><meshBasicMaterial color="#ffd9a0" toneMapped={false} /></mesh>
    </group>
  );
}

function Lift({ i }: { i: number }) {
  const lift = LIFTS[i], cab = useRef<Group>(null), [shown, setShown] = useState<[string, number]>(['', lift.pos]);
  useFrame(() => {
    if (cab.current) cab.current.position.y = lift.pos * UP;
    const arrow = lift.pos === lift.target ? '' : lift.target ? '▲' : '▼', floor = lift.pos < 0.5 ? 0 : 1;
    if (arrow !== shown[0] || floor !== shown[1]) setShown([arrow, floor]);
  });
  const text: [string, string][] = [[`${shown[1]}${shown[0]}`, '']];
  const x0 = SHAFT.minX + 0.14, x1 = SHAFT.maxX - 0.08, cx = (x0 + x1) / 2, w = x1 - x0, d = 1.5, P = LIFT_PANEL;
  const lit = (id: LiftButton) => lift.pos !== lift.target && id === String(lift.target);
  return (
    <group>
      {[0, 1].map((level) => (
        <group key={level}>
          <LiftDoors x={SHAFT.minX + 0.07} y={level * UP} z={lift.z} open={() => (Math.abs(lift.pos - level) < 0.001 ? lift.door : 0)} />
          <Board at={[SHAFT.minX - 0.012, level * UP + 2.36, lift.z]} size={[0.34, 0.17]} rows={text} turn={-Math.PI / 2} px={128} />
          <group position={[SHAFT.minX - 0.008, level * UP + 1.12, lift.z - 0.72]} rotation-y={-Math.PI / 2}>
            <Box at={[0, 0, 0]} size={[0.12, 0.26, 0.014]} mat={brushed} />
            <Button at={[0, 0, 0.007]} r={0.036} id={level ? 'down' : 'up'} on={() => lift.target === level && (lift.pos !== level || lift.door > 0)} />
          </group>
        </group>
      ))}
      <group ref={cab} position={[0, 0, lift.z]}>
        <Box at={[cx, 0.005, 0]} size={[w, 0.03, d]} mat={M.darkStone} u={1} />
        <Box at={[cx, 2.42, 0]} size={[w, 0.04, d]} mat={M.ceiling} />
        <Box at={[cx, 2.395, 0]} size={[w - 0.3, 0.012, d - 0.3]} mat={M.soft} />
        {/* the back is a window, over a low panel, looking out through the shaft at the snow */}
        <Box at={[x1 - 0.02, 0.2, 0]} size={[0.04, 0.4, d]} mat={M.walnut} u={0.9} />
        <Box at={[x1 - 0.02, 2.3, 0]} size={[0.04, 0.2, d]} mat={brushed} />
        {[-1, 1].map((s) => <Box key={s} at={[x1 - 0.02, 1.3, s * (d / 2 - 0.06)]} size={[0.05, 1.82, 0.08]} mat={brushed} />)}
        <Box at={[x1 - 0.02, 0.41, 0]} size={[0.06, 0.03, d - 0.08]} mat={brushed} />
        <mesh position={[x1 - 0.02, 1.31, 0]} rotation-y={-Math.PI / 2} material={glassMat}><planeGeometry args={[d - 0.2, 1.78]} /></mesh>
        <mesh material={M.steel} position={[x1 - 0.09, 0.95, 0]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.017, 0.017, d - 0.3, 14]} /></mesh>
        {[-1, 1].map((s) => <Box key={s} at={[cx, 1.2, s * (d / 2 - 0.02)]} size={[w, 2.4, 0.04]} mat={M.walnut} u={0.9} />)}
        <mesh material={M.steel} position={[cx, 0.95, d / 2 - 0.09]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.017, 0.017, w - 0.3, 14]} /></mesh>
        {/* the buttons */}
        <group position={[P.x, P.y, P.off - 0.007]}>
          <Box at={[0, 0, 0]} size={[0.24, 0.62, 0.016]} mat={brushed} />
          <Board at={[0, 0.205, 0.0095]} size={[0.17, 0.11]} rows={text} turn={0} px={160} />
          {LIFT_BUTTONS.map((b) => <Button key={b.id} at={[b.x, b.y, 0.008]} id={b.id} on={() => lit(b.id)} near={() => aimed.button === b.id && pose.branch === null && cabAt(pose.x, pose.z) === i} />)}
        </group>
        {/* the front, on either side of the doors and over them */}
        {[-1, 1].map((s) => <Box key={s} at={[x0 + 0.03, 1.2, s * 0.625]} size={[0.04, 2.4, 0.25]} mat={brushed} />)}
        <Box at={[x0 + 0.03, 2.28, 0]} size={[0.04, 0.24, 1]} mat={brushed} />
        <Board at={[x0 + 0.056, 2.28, 0]} size={[0.3, 0.15]} rows={text} turn={Math.PI / 2} px={128} />
        <LiftDoors x={x0 + 0.0} y={0} z={0} open={() => lift.door} />
      </group>
    </group>
  );
}

function Terrace() {
  const T = TERRACE, w = EXAM_SHELL.maxX - EXAM_SHELL.minX, len = EXAM_SHELL.maxZ - EXAM_SHELL.minZ, cz = (EXAM_SHELL.minZ + EXAM_SHELL.maxZ) / 2;
  const runs: [number, number, number, boolean][] = [
    [EXAM_SHELL.minX + 0.12, cz, len, true], [0, EXAM_SHELL.minZ + 0.12, w, false], [0, EXAM_SHELL.maxZ - 0.08, w, false],
    [EXAM_SHELL.maxX - 0.12, (EXAM_SHELL.minZ + ENTRY_SHELL.minZ) / 2, ENTRY_SHELL.minZ - EXAM_SHELL.minZ, true],
  ];
  return (
    <group>
      <Box at={[0, UP - 0.09, cz]} size={[w - 0.1, 0.17, len - 0.1]} mat={snowMat} />
      {/* a swept path from the door, and boards round the tables */}
      <Box at={[2.6, UP + 0.004, TERRACE_DOOR.z]} size={[3.9, 0.02, 1.2]} mat={M.walnut} u={0.9} />
      {runs.map(([x, z, l, alongZ], i) => {
        const n = Math.round(l / 1.6), s = (h: number, t: number): P3 => (alongZ ? [t, h, l] : [l, h, t]);
        return (
          <group key={i} position={[x, UP, z]}>
            <Box at={[0, 0.2, 0]} size={s(0.42, 0.2)} mat={brick} u={BRICK} />
            <Box at={[0, 0.44, 0]} size={s(0.08, 0.28)} mat={snowMat} />
            <Box at={[0, 1.08, 0]} size={s(0.045, 0.05)} mat={M.black} />
            <Box at={[0, 1.112, 0]} size={s(0.022, 0.05)} mat={snowMat} />
            <mesh position={[0, 0.76, 0]} rotation-y={alongZ ? Math.PI / 2 : 0} material={glassMat}><planeGeometry args={[l, 0.6]} /></mesh>
            {Array.from({ length: n + 1 }, (_, k) => { const o = -l / 2 + 0.03 + ((l - 0.06) * k) / n; return <Box key={k} at={alongZ ? [0, 0.76, o] : [o, 0.76, 0]} size={[0.04, 0.62, 0.04]} mat={M.black} />; })}
          </group>
        );
      })}
      {/* two benches looking out over the town, with the snow still on them */}
      {[-2.2, 1.6].map((x) => (
        <group key={x} position={[x, UP, T.z0 + 1.5]}>
          <Box at={[0, 0.43, 0]} size={[1.7, 0.06, 0.45]} mat={M.walnut} u={0.9} />
          <Box at={[0, 0.72, 0.24]} size={[1.7, 0.36, 0.05]} mat={M.walnut} u={0.9} />
          <Box at={[0.35, 0.485, 0]} size={[0.96, 0.05, 0.4]} mat={snowMat} />
          {[-0.7, 0.7].map((k) => <Box key={k} at={[k, 0.21, 0.02]} size={[0.06, 0.42, 0.42]} mat={M.black} />)}
        </group>
      ))}
    </group>
  );
}

/** What everything out on the street is lettered with. */
const nameSign = new MeshBasicMaterial({ map: lettering(CENTER.toUpperCase(), '#f3e6d3', 6), transparent: true, toneMapped: false });
/** The building at the street door: the lobby, the shell of the floor above, and the lift shaft. */
function Lobby() {
  const S = ENTRY_SHELL, H0 = UP - 0.4;   // the lobby's ceiling is the lounge's floor
  const front: Hole[] = [{ at: FRONT_DOOR.x, width: FRONT_DOOR.width, height: FRONT_DOOR.height }, { at: 5.72, width: 1.2, height: 2.3, sill: 0.5 }];
  const view: Hole[] = [{ at: 8.3, width: 5.6, height: 2.35, sill: 0.4 }];
  const west: Hole[] = [{ at: 2.3, width: 4.2, height: 2.3, sill: 0.95 }, { at: TERRACE_DOOR.z, width: TERRACE_DOOR.width, height: TERRACE_DOOR.height }];
  /** A tall window behind each lift, from the ground to the top of the ride. */
  const shaftHoles: Hole[] = LIFTS.map((l) => ({ at: l.z, width: 1.36, height: UP + 2.25, sill: 0.38 }));
  const liftHoles: Hole[] = LIFTS.map((l) => ({ at: l.z, width: 1, height: 2.16 }));
  return (
    <group>
      <Box at={[CX, -0.046, CZ]} size={[W, 0.1, D]} mat={M.floor} u={2} />
      <Box at={[(STAIRS.x1 + SHAFT.minX) / 2 + 0.1, H0 - 0.012, CZ - 0.6]} size={[0.07, 0.02, D - 2.4]} mat={M.soft} />
      <Box at={[(STAIRS.x1 + SHAFT.minX) / 2 - 1.0, H0 - 0.012, CZ - 0.6]} size={[0.07, 0.02, D - 2.4]} mat={M.soft} />
      {/* the floor between, open over the stairs and the lifts */}
      {([[STAIRS.x1, SHAFT.minX, E.z0, E.z1], [E.x0, STAIRS.x1, E.z0, STAIRS.z0], [E.x0, STAIRS.x1, STAIRS.z1, E.z1], [SHAFT.minX, E.x1, E.z0, SHAFT.minZ], [SHAFT.minX, E.x1, SHAFT.maxZ, E.z1]]).map(([a, b, c, d], i) => (
        <group key={i}>
          <Box at={[(a + b) / 2, UP - 0.225, (c + d) / 2]} size={[b - a, 0.35, d - c]} mat={M.ceiling} />
          <Box at={[(a + b) / 2, UP - 0.025, (c + d) / 2]} size={[b - a, 0.05, d - c]} mat={M.oak} u={1.2} />
        </group>
      ))}
      <Box at={[CX, TOP + 0.05, CZ]} size={[W, 0.1, D]} mat={M.ceiling} />

      {/* the walls, inside and then the bricks outside */}
      <Wall at={E.z0 - 0.13} from={E.x0} to={E.x1} y={0} h={UP} thick={0.26} holes={front} />
      <Wall at={E.z0 - 0.13} from={E.x0} to={E.x1} y={UP} h={TOP - UP} thick={0.26} holes={view} />
      <Wall at={S.minZ + 0.02} from={S.minX} to={S.maxX} y={-0.05} h={UP + 0.05} thick={0.04} holes={front.map((o) => ({ ...o, height: o.height + 0.05, sill: o.sill && o.sill + 0.05 }))} mat={brick} glaze={false} u={[BRICK, BRICK]} />
      <Wall at={S.minZ + 0.02} from={S.minX} to={S.maxX} y={UP} h={S.height - UP} thick={0.04} holes={view} mat={brick} glaze={false} u={[BRICK, BRICK]} />
      <Wall at={(4.24 + E.x0) / 2} from={E.z0} to={E.z1} y={0} h={UP - 0.18} thick={E.x0 - 4.24} turned />
      <Wall at={(S.minX + 0.04 + E.x0) / 2} from={E.z0} to={E.z1} y={UP} h={TOP - UP} thick={E.x0 - S.minX - 0.04} holes={west} turned />
      <Wall at={S.minX + 0.02} from={S.minZ} to={E.z1 + 0.3} y={UP - 0.2} h={S.height - UP + 0.2} thick={0.04} holes={west.map((o) => ({ ...o, height: o.height + 0.2, sill: o.sill && o.sill + 0.2 }))} turned mat={brick} glaze={false} u={[BRICK, BRICK]} />
      <Wall at={E.x1 + 0.13} from={E.z0} to={E.z1} y={0} h={TOP} thick={0.26} holes={shaftHoles} turned />
      <Wall at={S.maxX - 0.02} from={S.minZ} to={E.z1 + 0.3} y={-0.05} h={S.height + 0.05} thick={0.04} holes={shaftHoles.map((o) => ({ ...o, height: o.height + 0.05, sill: o.sill! + 0.05 }))} glaze={false} turned mat={brick} u={[BRICK, BRICK]} />
      <Wall at={E.z1 + 0.15} from={E.x0 - 0.4} to={E.x1 + 0.26} y={UP - 0.4} h={TOP - UP + 0.4} thick={0.3} />
      <Box at={[(S.minX + S.maxX) / 2, S.height + 0.04, (S.minZ + E.z1) / 2 + 0.1]} size={[S.maxX - S.minX + 0.2, 0.2, E.z1 - S.minZ + 0.4]} mat={snowMat} />

      {/* the front door, its canopy and mats */}
      <SlidingDoor door={FRONT_DOOR} inside={E.z0 + 0.05} />
      <Box at={[FRONT_DOOR.x, 2.62, S.minZ - 0.55]} size={[2.7, 0.08, 1.15]} mat={M.black} />
      <Box at={[FRONT_DOOR.x, 2.71, S.minZ - 0.55]} size={[2.66, 0.1, 1.1]} mat={snowMat} />
      <Box at={[FRONT_DOOR.x, 2.575, S.minZ - 0.55]} size={[1.6, 0.012, 0.07]} mat={M.warm} />
      <Box at={[FRONT_DOOR.x, -0.02, S.minZ - 0.5]} size={[1.8, 0.03, 0.9]} mat={M.black} />
      <Box at={[FRONT_DOOR.x, -0.043, E.z0 - 0.15]} size={[1.8, 0.1, 0.34]} mat={M.black} />
      <Box at={[FRONT_DOOR.x, 0.008, E.z0 + 0.75]} size={[1.8, 0.012, 1.1]} mat={M.black} />
      <Board at={[FRONT_DOOR.x, 2.62, E.z0 + 0.006]} size={[1.1, 0.24]} rows={[['Way out', '']]} turn={0} />

      <Stairs />
      <Board at={[E.x0 + 0.006, 1.75, -0.7]} size={[0.95, 0.5]} rows={[['1', 'Lounge · Roof'], ['0', 'Exam hall · Café']]} turn={Math.PI / 2} />

      {[0, 1].map((l) => <Wall key={l} at={SHAFT.minX + 0.03} from={SHAFT.minZ} to={SHAFT.maxZ} y={l * UP} h={l ? TOP - UP : H0} thick={0.06} holes={liftHoles} turned mat={M.darkStone} u={[1.2, 1.2]} />)}
      {[SHAFT.minZ, SHAFT.maxZ].map((z, i) => <Box key={z} at={[(SHAFT.minX + SHAFT.maxX) / 2, TOP / 2, z + (i ? -0.03 : 0.03)]} size={[SHAFT.maxX - SHAFT.minX, TOP, 0.06]} mat={M.darkStone} u={1.2} />)}
      <Box at={[(SHAFT.minX + SHAFT.maxX) / 2 + 0.05, TOP / 2, (SHAFT.minZ + SHAFT.maxZ) / 2]} size={[SHAFT.maxX - SHAFT.minX - 0.12, TOP, 0.08]} mat={M.shadowed} />
      <Sheet at={[(S.minX + S.maxX) / 2, 3.42, S.minZ - 0.012]} size={[4.2, 0.66]} mat={nameSign} turn={[0, Math.PI, 0]} />
      <Box at={[S.maxX - 1.45, 2.3, S.minZ - 0.05]} size={[2, 0.68, 0.1]} mat={M.black} /><Sheet at={[S.maxX - 1.45, 2.3, S.minZ - 0.11]} size={[0.44 * NZT_WIDE, 0.44]} mat={nztSign()} turn={[0, Math.PI, 0]} />
    </group>
  );
}

export function Upstairs() {
  useFrame((_, delta) => updateLifts(Math.min(delta, 0.05), pose.branch === null ? pose : { x: 1e6, z: 1e6, level: 0 }), -3);
  return (
    <group>
      <Lobby />
      <Lamp position={[8, 2.6, 2]} color="#ffe8c8" intensity={7} distance={9} />
      <Lamp position={[8, UP + 2.2, 2]} color="#ffdfb8" intensity={7} distance={9} />
      {/* the lifts */}
      {LIFTS.map((_, i) => <Lift key={i} i={i} />)}

      {/* the lounge */}
      <Box at={[7.9, UP + 0.008, 0.1]} size={[2.9, 0.014, 2]} mat={M.fabric} />
      <mesh position={[7.9, UP + 0.4, 0]} material={M.walnut}><cylinderGeometry args={[0.38, 0.38, 0.035, 44]} /></mesh>
      <mesh position={[7.9, UP + 0.2, 0]} material={M.black}><cylinderGeometry args={[0.03, 0.03, 0.4, 16]} /></mesh>
      <mesh position={[7.9, UP + 0.025, 0]} material={M.black}><cylinderGeometry args={[0.22, 0.23, 0.024, 36]} /></mesh>
      <Box at={[8.1, UP + 1.2, E.z1 - 0.02]} size={[3.2, 2.2, 0.04]} mat={M.slats} u={0.6} />
      <Box at={[8.1, UP + 2.3, E.z1 - 0.052]} size={[3.1, 0.012, 0.012]} mat={M.warm} />
      <Sheet at={[8.1, UP + 1.8, E.z1 - 0.044]} size={[3.2, 1]} mat={M.glow} turn={[Math.PI, 0, 0]} />
      {[7.2, 8.7].map((x) => <Box key={x} at={[x, TOP - 0.006, 2.4]} size={[0.06, 0.012, 5.4]} mat={M.soft} />)}
      <SlidingDoor door={TERRACE_DOOR} turned inside={E.x0 + 0.05} y={UP} />
      <Box at={[(4.5 + E.x0) / 2, UP - 0.012, TERRACE_DOOR.z]} size={[E.x0 - 4.44, 0.04, TERRACE_DOOR.width]} mat={M.black} />
      <Board at={[E.x0 + 0.006, UP + 2.45, TERRACE_DOOR.z]} size={[0.9, 0.2]} rows={[['Roof terrace', '']]} turn={Math.PI / 2} />
      <Suspense fallback={null}>
        {SOFAS.map((s) => <Prop key={s.x} url={ASSETS.armchair} position={[s.x, UP, s.z]} rotationY={s.turn} height={0.86} />)}
        <Prop url={ASSETS.plant} position={[E.x1 - 0.45, UP, E.z0 + 0.5]} height={1.3} />
        <Prop url={ASSETS.plant} position={[E.x1 - 0.5, 0, E.z1 - 0.5]} height={1.5} />
        <Prop url={ASSETS.plant} position={[E.x1 - 0.5, UP, E.z1 - 0.5]} rotationY={2} height={1.4} />
      </Suspense>
      <Sheet at={[8, UP + 0.012, 0]} size={[3, 1.6]} mat={M.contact} turn={FLAT} />
      <Terrace />
    </group>
  );
}
