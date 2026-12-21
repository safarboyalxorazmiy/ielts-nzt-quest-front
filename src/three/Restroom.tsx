/** The restrooms. One door in the hall's far wall opens into a lobby (walnut battens, a bench, plants, a lit ceiling ring);
 *  inside it two doors lead on to the men's and the women's. Those mirror each other: a floating stone vanity with four
 *  basins under a backlit mirror that really reflects, four full-height walnut cubicles with wall-hung toilets, and a light
 *  over each cubicle door, green when it is free and red when it is bolted. The men's has urinals, the women's a powder bench.
 *  Other candidates come and go, each to their own. Nothing past the hall is drawn while its door is shut. */
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import { CanvasTexture, ExtrudeGeometry, type Group, LatheGeometry, type Material, type Mesh, MeshBasicMaterial, Shape, SRGBColorSpace, Vector2 } from 'three';
import { ASSETS } from './assets';
import { DoorLeaf, wallPieces } from './Doors';
import { M, slab, textures } from './finishes';
import { Invigilator, walkers } from './Invigilator';
import { BASINS, COUNTER_DEPTH, COUNTERS, DOORS, HALL, LOBBY, LOBBY_BENCH, LOBBY_PLANTER, POWDER_BENCH, REST, RESTROOMS, STALLS, TOWERS, URINALS, type Restroom as RoomDef } from './layout';
import { Box, Corners, FLAT, Sheet, type P3 } from './shapes';
import { Mirror, Reflection } from './Mirror';
import { pose } from './pose';
import { Prop } from './Prop';
import { setEcho } from './sound';
import { rest, useToilet, visitorDoor, washing } from './toilet';
import { wordOfTheBreak } from './words';

const D = REST.z1 - REST.z0, CZ = (REST.z0 + REST.z1) / 2, H = REST.height;
const ENTRY = DOORS[LOBBY.door];
const WALL = 0.3, LEDGE = 0.2, CUBICLE_H = 2.4;
const near = (x: number, z: number, r: number, visitor = true) => {
  if (visitor && Math.hypot(pose.x - x, pose.z - z) < r) return true;
  for (const w of walkers) if (Math.hypot(w.x - x, w.z - z) < r) return true;
  return false;
};
const inRoom = (i: number) => pose.z > REST.z0 - 0.1 && pose.x > RESTROOMS[i].x0 && pose.x < RESTROOMS[i].x1;

const Rod = ({ at, r, len, mat, turn }: { at: P3; r: number; len: number; mat: Material; turn?: P3 }) =>
  <mesh position={at} rotation={turn} material={mat}><cylinderGeometry args={[r, r, len, 14]} /></mesh>;

function drawn(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  return t;
}
/** The usual figure, `h` pixels tall, standing on (x, y). */
function figure(g: CanvasRenderingContext2D, x: number, y: number, h: number, woman: boolean) {
  const k = h / 100;
  g.beginPath(); g.arc(x, y - 88 * k, 11 * k, 0, Math.PI * 2); g.fill();
  if (woman) {
    g.beginPath(); g.moveTo(x - 9 * k, y - 73 * k); g.lineTo(x + 9 * k, y - 73 * k); g.lineTo(x + 24 * k, y - 28 * k); g.lineTo(x - 24 * k, y - 28 * k); g.closePath(); g.fill();
  } else { g.beginPath(); g.roundRect(x - 17 * k, y - 73 * k, 34 * k, 42 * k, 7 * k); g.fill(); }
  for (const s of [-1, 1]) { g.beginPath(); g.roundRect(x + s * 7.5 * k - 5.5 * k, y - 34 * k, 11 * k, 34 * k, 4 * k); g.fill(); }
}
const FONT = 'system-ui, -apple-system, Arial, sans-serif';
/** White on near-black, like the building's other lit signs. */
const roomSign = (name: string) => drawn(640, 176, (g) => {
  g.fillStyle = '#101113'; g.fillRect(0, 0, 640, 176);
  g.fillStyle = '#fff6e8'; figure(g, 92, 150, 126, name === 'Women');
  g.font = `600 88px ${FONT}`; g.textBaseline = 'middle'; g.fillText(name, 176, 92);
});
const entrySign = () => drawn(896, 176, (g) => {
  g.fillStyle = '#101113'; g.fillRect(0, 0, 896, 176);
  g.fillStyle = '#fff6e8'; figure(g, 84, 150, 126, false); figure(g, 176, 150, 126, true);
  g.fillRect(248, 34, 3, 108);
  g.font = `600 84px ${FONT}`; g.textBaseline = 'middle'; g.fillText('Restrooms', 286, 92);
});
const flagSign = () => drawn(256, 256, (g) => {
  g.fillStyle = '#101113'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#fff6e8'; figure(g, 80, 206, 156, false); figure(g, 176, 206, 156, true);
});
/** A tall white figure on a clear ground, for the door itself. */
const doorFigure = (woman: boolean) => drawn(256, 512, (g) => { g.fillStyle = '#fff6e8'; figure(g, 128, 490, 460, woman); });
const washNotice = () => drawn(512, 200, (g) => {
  g.fillStyle = '#101113'; g.fillRect(0, 0, 512, 200);
  g.fillStyle = '#fff6e8'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `600 46px ${FONT}`; g.fillText('Please wash your hands', 256, 78);
  g.font = `400 30px ${FONT}`; g.fillStyle = '#b9b2a6'; g.fillText('Towels and dryer below', 256, 134);
});

/** The inside of a cubicle door: a word to take back to the exam, a new one each visit. */
function wordCard(i: number): CanvasTexture {
  const w = wordOfTheBreak(i);
  return drawn(640, 800, (g) => {
    g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, 640, 800);
    g.fillStyle = '#c4141d'; g.fillRect(0, 0, 640, 14);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = '#c4141d'; g.font = `700 28px ${FONT}`; g.fillText('WORD OF THE BREAK', 48, 92);
    let size = 84;
    do g.font = `800 ${size}px ${FONT}`; while (g.measureText(w.word).width > 544 && (size -= 4) > 40);
    g.fillStyle = '#17181a'; g.fillText(w.word, 48, 204);
    g.fillStyle = '#7b756b'; g.font = `italic 400 32px ${FONT}`; g.fillText(w.kind, 48, 258);
    const wrap = (text: string, y: number, step: number) => {
      let line = '';
      for (const part of text.split(' ')) { if (g.measureText(`${line} ${part}`).width > 544) { g.fillText(line, 48, y); y += step; line = part; } else line = line ? `${line} ${part}` : part; }
      g.fillText(line, 48, y); return y + step;
    };
    g.fillStyle = '#17181a'; g.font = `500 40px ${FONT}`; const y = wrap(w.means, 346, 54);
    g.fillStyle = '#5c574f'; g.font = `italic 400 34px ${FONT}`; wrap(`“${w.example}”`, y + 36, 48);
    g.fillStyle = '#a9a294'; g.font = `600 26px ${FONT}`; g.fillText('NZT48', 48, 756);
  });
}

/** A plan with a straight back at z = 0 and a round front at z = len. */
function dee(width: number, len: number): Shape {
  const r = width / 2, s = new Shape();
  s.moveTo(-r, 0); s.lineTo(-r, len - r); s.absarc(0, len - r, r, Math.PI, 0, true); s.lineTo(r, 0); s.closePath();
  return s;
}
/** That plan given a height, standing on y = 0, narrowing towards the foot by `foot` (1: straight sides). */
function deeSolid(width: number, len: number, height: number, foot = 1): ExtrudeGeometry {
  const g = new ExtrudeGeometry(dee(width, len), { depth: height, steps: 8, curveSegments: 28, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3 });
  g.rotateX(Math.PI / 2); g.translate(0, height, 0);   // the shape's y becomes z
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const t = Math.max(0, Math.min(1, p.getY(i) / height)), k = foot + (1 - foot) * Math.sqrt(1 - (1 - t) ** 2);
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}
const SHAPES = {
  bowl: deeSolid(0.37, 0.54, 0.3, 0.5),
  seat: deeSolid(0.375, 0.5, 0.018),
  lid: deeSolid(0.37, 0.495, 0.022),
  urinal: deeSolid(0.34, 0.3, 0.62, 0.72),
  basin: new LatheGeometry([[0, 0], [0.13, 0], [0.17, 0.03], [0.2, 0.12], [0.203, 0.13], [0.193, 0.13], [0.16, 0.045], [0.12, 0.024], [0, 0.02]].map(([x, y]) => new Vector2(x, y)), 48),
};

/** One cubicle: walnut front with its door, a stone ledge hiding the cistern, a wall-hung toilet with the lid down. */
function Stall({ index }: { index: number }) {
  const { x, front, width, room } = STALLS[index];
  const leaf = useRef<Group>(null), light = useRef<Mesh>(null), angle = useRef(0);
  const visits = useToilet((s) => s.visits);
  const card = useMemo(() => new MeshBasicMaterial({ map: wordCard(visits + index), color: '#e8e2d6' }), [visits, index]);
  useEffect(() => () => { card.map?.dispose(); card.dispose(); }, [card]);
  const door = 0.86, post = (width - door) / 2, top = 2.28, depth = REST.z1 - front, back = REST.z1 - LEDGE;
  useFrame((_, delta) => {
    const mine = visitorDoor(useToilet.getState(), index);
    // Open only for someone going in or out (never just for the visitor looking), or for the visitor's own visit.
    const open = mine ? mine === 'open' : near(x, front, 0.62, false);
    angle.current += ((open ? -1.4 : 0) - angle.current) * Math.min(1, delta * 5);
    if (leaf.current) leaf.current.rotation.y = angle.current;
    let taken = mine === 'shut';
    for (const w of walkers) if (Math.abs(w.x - x) < width / 2 && w.z > front + 0.2) taken = true;
    if (light.current) light.current.material = taken ? M.taken : M.free;
  });
  const stone = room === 0 ? M.darkStone : M.roseStone;
  return (
    <group position={[x, 0, front]}>
      {/* the panel towards higher x: the room's own wall closes the last one */}
      {x + width / 2 < RESTROOMS[room].x1 - 0.1 && <Box at={[width / 2, CUBICLE_H / 2, depth / 2]} size={[0.05, CUBICLE_H, depth]} mat={M.walnut} u={0.9} />}
      {[-1, 1].map((s) => <Box key={s} at={[s * (width / 2 - post / 2), CUBICLE_H / 2, 0]} size={[post - 0.004, CUBICLE_H, 0.05]} mat={M.walnut} u={0.9} />)}
      {/* black stops behind the door's edges, so no light shows through the gaps */}
      {[-1, 1].map((s) => <Box key={s} at={[s * (door / 2 + 0.004), top / 2, 0.034]} size={[0.036, top, 0.014]} mat={M.black} />)}
      <Box at={[0, (top + CUBICLE_H) / 2, 0]} size={[door, CUBICLE_H - top, 0.05]} mat={M.black} />
      <Box at={[0, 0.04, -0.002]} size={[width, 0.08, 0.056]} mat={M.black} />
      <Box at={[0, CUBICLE_H + 0.015, 0]} size={[width, 0.03, 0.08]} mat={M.black} />
      <Box at={[0, CUBICLE_H + 0.034, 0]} size={[width, 0.008, 0.03]} mat={M.warm} />
      <mesh ref={light} position={[0, (top + CUBICLE_H) / 2, -0.028]} material={M.free} geometry={slab(0.34, 0.022, 0.008)} />
      <group ref={leaf} position={[-door / 2, 0, 0]}>
        <Box at={[door / 2, top / 2 + 0.045, 0]} size={[door - 0.012, top - 0.09, 0.04]} mat={M.walnut} u={0.9} />
        <Rod at={[door - 0.1, 1.08, -0.05]} r={0.011} len={0.42} mat={M.black} />
        {[0.92, 1.24].map((y) => <Rod key={y} at={[door - 0.1, y, -0.035]} r={0.007} len={0.04} mat={M.black} turn={[Math.PI / 2, 0, 0]} />)}
        {/* inside: the bolt, a coat hook and the word card */}
        <Box at={[door - 0.09, 1.05, 0.03]} size={[0.1, 0.034, 0.02]} mat={M.black} />
        <Rod at={[door / 2, 1.86, 0.05]} r={0.008} len={0.07} mat={M.black} turn={[Math.PI / 2 - 0.4, 0, 0]} />
        <Box at={[door / 2, 1.36, 0.023]} size={[0.43, 0.535, 0.008]} mat={M.black} />
        <mesh position={[door / 2, 1.36, 0.0285]} material={card}><planeGeometry args={[0.4, 0.5]} /></mesh>
      </group>

      <group position={[0, 0, depth]}>
        <Box at={[0, 0.575, -LEDGE / 2]} size={[width - 0.05, 1.15, LEDGE]} mat={stone} u={1.2} />
        <Box at={[0, 1.16, -LEDGE / 2 - 0.005]} size={[width - 0.05, 0.025, LEDGE + 0.02]} mat={M.black} />
        <Box at={[0, 1.18, -0.02]} size={[width - 0.1, 0.012, 0.012]} mat={M.warm} />
        <Sheet at={[0, 1.67, -0.004]} size={[width - 0.05, 1]} mat={M.glow} turn={[0, Math.PI, Math.PI]} />
        {/* the flush plate and its two buttons */}
        <Box at={[0, 0.98, -LEDGE - 0.006]} size={[0.25, 0.165, 0.012]} mat={M.black} />
        {[-0.045, 0.05].map((bx, i) => <Rod key={bx} at={[bx, 0.98, -LEDGE - 0.014]} r={i ? 0.03 : 0.042} len={0.008} mat={M.steel} turn={[Math.PI / 2, 0, 0]} />)}
      </group>
      <group position={[0, 0, back - front]} rotation-y={Math.PI}>
        <Sheet at={[0, 0.008, 0.3]} size={[0.75, 0.95]} mat={M.contact} turn={FLAT} />
        <mesh geometry={SHAPES.bowl} material={M.ceramic} position={[0, 0.12, 0]} />
        <mesh geometry={SHAPES.seat} material={M.ceramic} position={[0, 0.433, 0.035]} />
        <mesh geometry={SHAPES.lid} material={M.ceramic} position={[0, 0.462, 0.035]} />
        {/* paper on the wall to hand, a spare roll, a bin and the brush */}
        <group position={[width / 2 - 0.03, 0.72, 0.55]}>
          <Box at={[-0.012, 0.075, 0]} size={[0.02, 0.05, 0.16]} mat={M.black} />
          <Box at={[-0.07, 0.095, 0]} size={[0.13, 0.01, 0.16]} mat={M.black} />
          <Rod at={[-0.07, 0, 0]} r={0.055} len={0.11} mat={M.paper} turn={[Math.PI / 2, 0, 0]} />
        </group>
        <Rod at={[-width / 2 + 0.2, 0.15, 0.17]} r={0.095} len={0.3} mat={M.black} />
        <Rod at={[width / 2 - 0.17, 0.17, 0.12]} r={0.045} len={0.34} mat={M.black} />
      </group>
    </group>
  );
}

/** Water from the tap while the visitor washes. */
function Stream({ basin, at }: { basin: number; at: P3 }) {
  const ref = useRef<Mesh>(null);
  useFrame(() => { const t = useToilet.getState(); if (ref.current) ref.current.visible = t.basin === basin && washing(t); });
  return <mesh ref={ref} visible={false} position={at}><cylinderGeometry args={[0.007, 0.009, 0.19, 8]} /><meshStandardMaterial color="#d5ecfa" transparent opacity={0.7} roughness={0.08} /></mesh>;
}

/** The washbasins' wall, drawn as if facing it: x along the wall, z out into the room. */
function Vanity({ index, touch }: { index: number; touch: boolean }) {
  const room = RESTROOMS[index], c = COUNTERS[index], len = c.maxZ - c.minZ, cz = (c.minZ + c.maxZ) / 2, d = COUNTER_DEPTH;
  const top = 0.86, mirrorY = 1.66, mirrorH = 1.12, mirrorW = len - 0.1;
  const stone = index === 0 ? M.paleStone : M.darkStone;
  return (
    <group position={[room.side === -1 ? room.x0 : room.x1, 0, cz]} rotation-y={-room.side * (Math.PI / 2)}>
      {/* a stone top on walnut drawers, clear of the floor and lit from underneath */}
      <Box at={[0, top - 0.03, d / 2]} size={[len, 0.06, d]} mat={stone} u={1.2} />
      <Box at={[0, top - 0.21, d / 2 - 0.02]} size={[len - 0.04, 0.3, d - 0.06]} mat={M.walnut} u={0.9} />
      {[-1, 0, 1].map((k) => <Box key={k} at={[(k * len) / 4, top - 0.21, d - 0.045]} size={[0.006, 0.3, 0.012]} mat={M.black} />)}
      <Box at={[0, top - 0.072, d - 0.046]} size={[len - 0.04, 0.016, 0.012]} mat={M.black} />
      <Box at={[0, top - 0.366, d - 0.12]} size={[len - 0.2, 0.01, 0.02]} mat={M.warm} />
      <Sheet at={[0, 0.01, d / 2]} size={[len, d]} mat={M.contact} turn={FLAT} />
      <Sheet at={[0, 0.012, d - 0.05]} size={[len + 0.6, 1.1]} mat={M.halo} turn={FLAT} />
      <Box at={[0, top + 0.05, 0.012]} size={[len, 0.1, 0.024]} mat={stone} u={1.2} />

      {BASINS.map((b, i) => b.room === index && (
        <group key={i} position={[room.side * (b.z - cz), top, 0]}>
          <Sheet at={[0, 0.003, 0.32]} size={[0.56, 0.56]} mat={M.contact} turn={FLAT} />
          <mesh geometry={SHAPES.basin} material={M.ceramic} position={[0, 0.002, 0.32]} />
          <Rod at={[0, 0.026, 0.32]} r={0.022} len={0.006} mat={M.black} />
          {/* a tall black tap that arches over the bowl, with its lever */}
          <Rod at={[0, 0.15, 0.07]} r={0.014} len={0.3} mat={M.black} />
          <mesh position={[0, 0.3, 0.145]} rotation-y={Math.PI / 2} material={M.black}><torusGeometry args={[0.075, 0.012, 12, 28, Math.PI]} /></mesh>
          <Rod at={[0, 0.275, 0.22]} r={0.013} len={0.05} mat={M.black} />
          <Rod at={[0.04, 0.12, 0.07]} r={0.006} len={0.07} mat={M.black} turn={[0, 0, Math.PI / 2]} />
          <Stream basin={i} at={[0, 0.155, 0.22]} />
        </group>
      ))}
      {/* amber soap bottles between each pair, rolled towels in the middle */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.8, top, 0.2]}>
          <Rod at={[0, 0.075, 0]} r={0.034} len={0.15} mat={M.amber} />
          <Rod at={[0, 0.17, 0]} r={0.01} len={0.05} mat={M.black} />
          <Box at={[0, 0.198, 0.018]} size={[0.018, 0.012, 0.06]} mat={M.black} />
        </group>
      ))}
      {[[-0.055, 0.05], [0.055, 0.05], [0, 0.142]].map(([tx, ty]) => <Rod key={`${tx}`} at={[tx, top + ty, 0.2]} r={0.05} len={0.22} mat={M.paper} turn={[Math.PI / 2, 0, 0]} />)}

      {/* the mirror, standing off the wall in a black frame, with light spilling out all round it */}
      <Sheet at={[0, mirrorY, 0.004]} size={[mirrorW + 1.0, mirrorH + 0.95]} mat={M.halo} />
      <Box at={[0, mirrorY, 0.02]} size={[mirrorW + 0.05, mirrorH + 0.05, 0.012]} mat={M.warm} />
      <Box at={[0, mirrorY, 0.034]} size={[mirrorW + 0.024, mirrorH + 0.024, 0.02]} mat={M.black} />
      <Mirror width={mirrorW} height={mirrorH} position={[0, mirrorY, 0.046]} active={() => inRoom(index)} touch={touch} />
      {/* a globe lamp hanging at each end */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (len / 2 + 0.16), 0, 0.3]}>
          <Rod at={[0, (H + 2.02) / 2, 0]} r={0.005} len={H - 2.02} mat={M.black} />
          <Rod at={[0, 2.0, 0]} r={0.03} len={0.06} mat={M.black} />
          <mesh position={[0, 1.88, 0]} material={M.soft}><sphereGeometry args={[0.1, 24, 16]} /></mesh>
          <Sheet at={[0, 1.88, -0.29]} size={[1, 1]} mat={M.halo} />
        </group>
      ))}
    </group>
  );
}

/** The wall by the door: urinals between frosted dividers in the men's, a powder bench under round mirrors in the women's. */
function DoorSide({ index }: { index: number }) {
  if (index === 0) {
    return (
      <group position={[URINALS[1].x, 0, URINALS[1].z]} rotation-y={-Math.PI / 2}>
        <Box at={[0, 0.7, 0.05]} size={[2.6, 1.4, 0.1]} mat={M.darkStone} u={1.2} />
        <Box at={[0, 1.41, 0.055]} size={[2.6, 0.025, 0.12]} mat={M.black} />
        <Box at={[0, 1.428, 0.03]} size={[2.5, 0.01, 0.014]} mat={M.warm} />
        <Sheet at={[0, 1.93, 0.006]} size={[2.6, 1]} mat={M.glow} />
        {URINALS.map((_, i) => (i - 1) * 0.85).map((ux) => (
          <group key={ux} position={[ux, 0, 0.1]}>
            <mesh geometry={SHAPES.urinal} material={M.ceramic} position={[0, 0.5, 0]} />
            <mesh position={[0, 1.129, 0.13]} rotation-x={-Math.PI / 2} scale={[1, 0.8, 1]} material={M.shadowed}><circleGeometry args={[0.125, 32]} /></mesh>
            <Box at={[0, 1.27, 0.004]} size={[0.1, 0.1, 0.01]} mat={M.black} />
            <Rod at={[0, 1.27, 0.01]} r={0.012} len={0.006} mat={M.taken} turn={[Math.PI / 2, 0, 0]} />
            <Sheet at={[0, 0.008, 0.2]} size={[0.6, 0.6]} mat={M.contact} turn={FLAT} />
          </group>
        ))}
        {[-1.275, -0.425, 0.425, 1.275].map((dx) => <Box key={dx} at={[dx, 1.0, 0.29]} size={[0.016, 0.95, 0.4]} mat={M.frosted} />)}
      </group>
    );
  }
  const b = POWDER_BENCH, len = b.maxZ - b.minZ;
  return (
    <group position={[b.minX, 0, (b.minZ + b.maxZ) / 2]} rotation-y={Math.PI / 2}>
      <Box at={[0, 0.2, 0.24]} size={[len - 0.1, 0.22, 0.42]} mat={M.walnut} u={0.9} />
      <Box at={[0, 0.38, 0.25]} size={[len, 0.14, 0.5]} mat={M.rose} />
      <Box at={[0, 0.76, 0.05]} size={[len, 0.5, 0.1]} mat={M.rose} />
      {[-0.5, 0, 0.5].map((k) => <Box key={k} at={[k, 0.76, 0.101]} size={[0.008, 0.48, 0.004]} mat={M.black} />)}
      <Sheet at={[0, 0.008, 0.25]} size={[len + 0.3, 0.8]} mat={M.contact} turn={FLAT} />
      {[-0.52, 0.52].map((mx) => (
        <group key={mx} position={[mx, 1.62, 0]}>
          <Sheet at={[0, 0, 0.004]} size={[1.15, 1.15]} mat={M.halo} />
          <Rod at={[0, 0, 0.018]} r={0.335} len={0.02} mat={M.warm} turn={[Math.PI / 2, 0, 0]} />
          <mesh position={[0, 0, 0.03]} rotation-x={Math.PI / 2} material={M.steel}><cylinderGeometry args={[0.315, 0.315, 0.02, 56]} /></mesh>
        </group>
      ))}
    </group>
  );
}

/** Two black towers by the door: paper towels over a bin, and the hand dryer. */
function Towers({ index, notice }: { index: number; notice: Material }) {
  const b = TOWERS[index];
  return (
    <group position={[(b.minX + b.maxX) / 2, 0, b.minZ]}>
      {[-0.31, 0.31].map((x, i) => (
        <group key={x} position={[x, 0, 0]}>
          <Box at={[0, 0.85, 0.13]} size={[0.58, 1.5, 0.24]} mat={M.black} />
          <Box at={[0, i ? 1.12 : 1.2, 0.252]} size={[0.36, i ? 0.2 : 0.03, 0.006]} mat={i ? M.steel : M.paper} />
          <Box at={[0, i ? 1.0 : 0.62, 0.252]} size={[0.36, i ? 0.02 : 0.16, 0.006]} mat={i ? M.warm : M.steel} />
        </group>
      ))}
      <Sheet at={[0, 0.008, 0.2]} size={[1.5, 0.7]} mat={M.contact} turn={FLAT} />
      <mesh position={[0, 1.85, 0.012]} material={notice}><planeGeometry args={[0.72, 0.28]} /></mesh>
    </group>
  );
}

function Room({ room, index, touch, notice }: { room: RoomDef; index: number; touch: boolean; notice: Material }) {
  const W = room.x1 - room.x0, CX = (room.x0 + room.x1) / 2;
  const men = index === 0;
  const accent = men ? M.darkStone : M.roseStone;
  const left = room.side === -1 ? accent : M.paleStone, right = room.side === -1 ? M.paleStone : accent;
  const lanes = [-1, 0, 1].map((k) => CX + k * 1.75);
  return (
    <group>
      <Box at={[CX, -0.049, CZ]} size={[W, 0.1, D]} mat={M.floor} u={1.6} />
      <Box at={[CX, H + 0.05, CZ]} size={[W, 0.1, D]} mat={M.ceiling} />
      <Box at={[room.x0 - 0.05, H / 2, CZ]} size={[0.1, H, D]} mat={left} u={1.2} />
      <Box at={[room.x1 + 0.05, H / 2, CZ]} size={[0.1, H, D]} mat={right} u={1.2} />
      <Box at={[CX, H / 2, REST.z1 + 0.05]} size={[W + 0.2, H, 0.1]} mat={accent} u={1.2} />
      <Corners x0={room.x0} x1={room.x1} z0={REST.z0} z1={REST.z1} />
      {/* light washing down the basins' wall from a slot in the ceiling, and up from behind the cubicles */}
      <Box at={[(room.side === -1 ? room.x0 : room.x1) - room.side * 0.07, H - 0.006, CZ]} size={[0.05, 0.01, D - 0.1]} mat={M.warm} />
      <Sheet at={[(room.side === -1 ? room.x0 : room.x1) - room.side * 0.004, H - 0.5, CZ]} size={[D, 1]} mat={M.glow} turn={[Math.PI, room.side * (Math.PI / 2), 0]} />
      <Sheet at={[CX, H - 0.3, REST.z1 - 0.004]} size={[W, 0.6]} mat={M.glow} turn={[0, Math.PI, 0]} />
      {/* slim lights set in black channels, front to back */}
      {lanes.map((x) => (
        <group key={x} position={[x, H - 0.012, REST.z0 + 2.1]}>
          <Box at={[0, 0, 0]} size={[0.12, 0.024, 3.3]} mat={M.black} />
          <Box at={[0, -0.011, 0]} size={[0.06, 0.008, 3.2]} mat={M.soft} />
        </group>
      ))}

      {STALLS.map((s, i) => s.room === index && <Stall key={i} index={i} />)}
      <Vanity index={index} touch={touch} />
      <DoorSide index={index} />
      <Towers index={index} notice={notice} />
    </group>
  );
}

/** The lobby: the two doors ahead in a wall of walnut battens, a bench on the left, a planter on the right. */
function Lobby({ signs }: { signs: { rooms: Material[]; figures: Material[] } }) {
  const W = LOBBY.x1 - LOBBY.x0, dz = LOBBY.z1 - LOBBY.z0, cx = (LOBBY.x0 + LOBBY.x1) / 2, cz = (LOBBY.z0 + LOBBY.z1) / 2, h = LOBBY.height;
  const doors = RESTROOMS.map((r) => DOORS[r.door]);
  const ahead = useMemo(() => wallPieces(doors, LOBBY.x0, LOBBY.x1, h), []);   // eslint-disable-line react-hooks/exhaustive-deps
  const behind = useMemo(() => RESTROOMS.map((r) => wallPieces([DOORS[r.door]], r.x0, r.x1, H)), []);
  const bench = LOBBY_BENCH, box = LOBBY_PLANTER;
  return (
    <group>
      <Box at={[cx, -0.049, cz]} size={[W, 0.1, dz]} mat={M.floor} u={1.6} />
      <Box at={[cx, h + 0.05, cz]} size={[W, 0.1, dz]} mat={M.ceiling} />
      <Box at={[LOBBY.x0 - 0.05, h / 2, cz]} size={[0.1, h, dz]} mat={M.paleStone} u={1.2} />
      <Box at={[LOBBY.x1 + 0.05, h / 2, cz]} size={[0.1, h, dz]} mat={M.paleStone} u={1.2} />
      <Corners x0={LOBBY.x0} x1={LOBBY.x1} z0={LOBBY.z0} z1={LOBBY.z1} />
      {ahead.map(([x, y, w, ph], i) => <Box key={i} at={[x, y, LOBBY.z1 + WALL / 4]} size={[w, ph, WALL / 2]} mat={M.slats} u={0.6} />)}
      {behind.map((wall, r) => wall.map(([x, y, w, ph], i) => <Box key={`${r}:${i}`} at={[x, y, LOBBY.z1 + WALL * 0.75]} size={[w, ph, WALL / 2]} mat={M.paleStone} u={1.2} />))}
      {/* light grazing down the battens */}
      <Box at={[cx, h - 0.006, LOBBY.z1 - 0.07]} size={[W - 0.1, 0.01, 0.05]} mat={M.warm} />
      <Sheet at={[cx, h - 0.6, LOBBY.z1 - 0.004]} size={[W, 1.2]} mat={M.glow} turn={[Math.PI, 0, 0]} />
      {/* a ring of light overhead */}
      <mesh position={[cx, h - 0.16, cz - 0.1]} rotation-x={Math.PI / 2} material={M.black}><torusGeometry args={[0.72, 0.03, 12, 72]} /></mesh>
      <mesh position={[cx, h - 0.18, cz - 0.1]} rotation-x={Math.PI / 2} material={M.soft}><torusGeometry args={[0.72, 0.022, 12, 72]} /></mesh>
      {[0, 1, 2].map((k) => { const a = (k / 3) * Math.PI * 2; return <Rod key={k} at={[cx + Math.cos(a) * 0.72, h - 0.07, cz - 0.1 + Math.sin(a) * 0.72]} r={0.004} len={0.14} mat={M.black} />; })}

      {doors.map((d, i) => (
        <group key={i}>
          <DoorLeaf door={d} face={i === 0 ? M.darkStone : M.roseStone} isOpen={() => near(d.x, d.z + 0.15, 1.15)}>
            <mesh position={[d.width / 2 - 0.05, 1.42, -0.027]} rotation-y={Math.PI} material={signs.figures[i]}><planeGeometry args={[0.3, 0.6]} /></mesh>
          </DoorLeaf>
          <Box at={[d.x, 2.49, LOBBY.z1 - 0.02]} size={[0.98, 0.29, 0.03]} mat={M.black} />
          <mesh position={[d.x, 2.49, LOBBY.z1 - 0.037]} rotation-y={Math.PI} material={signs.rooms[i]}><planeGeometry args={[0.94, 0.26]} /></mesh>
        </group>
      ))}

      {/* the bench */}
      <group position={[bench.minX, 0, (bench.minZ + bench.maxZ) / 2]} rotation-y={Math.PI / 2}>
        <Box at={[0, 0.2, 0.25]} size={[1.6, 0.05, 0.42]} mat={M.walnut} u={0.9} />
        {[-0.65, 0.65].map((x) => <Box key={x} at={[x, 0.09, 0.25]} size={[0.04, 0.18, 0.4]} mat={M.black} />)}
        {[-0.425, 0.425].map((x) => <Box key={x} at={[x, 0.32, 0.26]} size={[0.84, 0.18, 0.48]} mat={M.fabric} />)}
        <Box at={[0, 0.68, 0.05]} size={[1.7, 0.44, 0.1]} mat={M.fabric} />
        <Sheet at={[0, 0.008, 0.26]} size={[2, 0.8]} mat={M.contact} turn={FLAT} />
      </group>
      {/* the planter */}
      <Box at={[(box.minX + box.maxX) / 2, 0.24, (box.minZ + box.maxZ) / 2]} size={[0.42, 0.48, box.maxZ - box.minZ]} mat={M.black} />
      <Box at={[(box.minX + box.maxX) / 2, 0.475, (box.minZ + box.maxZ) / 2]} size={[0.38, 0.02, box.maxZ - box.minZ - 0.04]} mat={M.soil} />
      <Suspense fallback={null}>
        {[0.32, 0.75, 1.18].map((z, i) => <Prop key={z} url={ASSETS.plant} position={[(box.minX + box.maxX) / 2, 0.2, box.minZ + z]} rotationY={i * 2.1} height={0.85 + (i % 2) * 0.2} />)}
      </Suspense>
    </group>
  );
}

/** Other candidates on a break: along the hall, through the lobby to their own door, into a cubicle, a wash at the basins,
 *  and back. They use the two cubicles furthest from the door; the visitor's are the nearer two. */
type Stop = { x: number; z: number; look?: number; wait?: number };
function route(stall: number, basin: number, outside: Stop[]): Stop[] {
  const s = STALLS[stall], b = BASINS[basin], d = DOORS[RESTROOMS[s.room].door];
  const lobbyIn: Stop[] = [{ x: ENTRY.x, z: HALL.z1 - 0.55 }, { x: ENTRY.x, z: LOBBY.z0 + 0.7 }, { x: d.x, z: LOBBY.z1 - 0.55 }, { x: d.x, z: REST.z0 + 0.65 }];
  return [
    ...outside, ...lobbyIn,
    { x: s.x, z: s.front - 0.5 }, { x: s.x, z: REST.z1 - 0.98, look: Math.PI, wait: 9 + (stall % 4) * 2 }, { x: s.x, z: s.front - 0.5 },
    { x: b.x - b.side * 0.68, z: b.z, look: b.side * (Math.PI / 2), wait: 4 },
    ...[...lobbyIn].reverse(),
  ];
}

export function Restroom({ touch }: { touch: boolean }) {
  const { gl, scene, camera } = useThree();
  const lobby = useRef<Group>(null), rooms = useRef<(Group | null)[]>([]);
  const seen = useRef(performance.now() + 2500);   // drawn for the first moments, so nothing has to be prepared at the door
  const signs = useMemo(() => {
    const lit = (map: CanvasTexture, transparent = false) => new MeshBasicMaterial({ map, transparent, toneMapped: false });
    return { rooms: RESTROOMS.map((r) => lit(roomSign(r.name))), figures: [lit(doorFigure(false), true), lit(doorFigure(true), true)], entry: lit(entrySign()), flag: lit(flagSign()), notice: lit(washNotice()) };
  }, []);
  useEffect(() => {
    // Shaders and textures are made ready now rather than with a stutter as the door first opens.
    textures.forEach((t) => gl.initTexture(t));
    void gl.compileAsync(scene, camera).catch(() => undefined);
    return () => setEcho(0);
  }, [gl, scene, camera]);
  useFrame(() => {
    const now = performance.now(), inside = pose.z > HALL.z1;
    if (inside || near(ENTRY.x, ENTRY.z + 0.15, 1.3)) seen.current = Math.max(seen.current, now + 1600);   // until the door has swung shut
    rest.shown = now < seen.current;
    if (lobby.current) lobby.current.visible = rest.shown;
    rooms.current.forEach((g, i) => { if (g) g.visible = rest.shown && !inRoom(1 - i); });
    const wet = inside && pose.x < RESTROOMS[1].x1 ? (pose.z > REST.z0 - 0.1 ? 0.34 : 0.18) : 0;
    if (wet !== echoed.current) { echoed.current = wet; setEcho(wet); }
  }, -3);
  const echoed = useRef(0);
  return (
    <group>
      {/* what the hall sees: the one door, the sign over it, and a flag sign readable from either end */}
      <DoorLeaf door={ENTRY} face={M.walnut} isOpen={() => near(ENTRY.x, ENTRY.z + 0.15, 1.3)}>
        <mesh position={[ENTRY.width / 2 - 0.17, 1.45, -0.027]} rotation-y={Math.PI} material={signs.figures[0]}><planeGeometry args={[0.19, 0.38]} /></mesh>
        <mesh position={[ENTRY.width / 2 + 0.07, 1.45, -0.027]} rotation-y={Math.PI} material={signs.figures[1]}><planeGeometry args={[0.19, 0.38]} /></mesh>
      </DoorLeaf>
      <Box at={[ENTRY.x, 2.5, HALL.z1 - 0.018]} size={[1.24, 0.27, 0.03]} mat={M.black} />
      <mesh position={[ENTRY.x, 2.5, HALL.z1 - 0.035]} rotation-y={Math.PI} material={signs.entry}><planeGeometry args={[1.2, 0.236]} /></mesh>
      <group position={[ENTRY.x + 0.95, 2.3, HALL.z1 - 0.2]}>
        <Box at={[0, 0, 0]} size={[0.03, 0.34, 0.34]} mat={M.black} />
        {[-1, 1].map((s) => <mesh key={s} position={[s * 0.017, 0, 0]} rotation-y={s * (Math.PI / 2)} material={signs.flag}><planeGeometry args={[0.31, 0.31]} /></mesh>)}
      </group>

      {/* a black sill in each doorway */}
      {[ENTRY, ...RESTROOMS.map((r) => DOORS[r.door])].map((d) => <Box key={`${d.x}:${d.z}`} at={[d.x, -0.045, d.z + WALL / 2]} size={[d.width, 0.1, WALL + 0.02]} mat={M.black} />)}

      {/* The lamps stay on whatever is drawn: a change in their number would make every material in the building rebuild. */}
      <pointLight position={[(LOBBY.x0 + LOBBY.x1) / 2, 1.9, (LOBBY.z0 + LOBBY.z1) / 2]} color="#ffdcb0" intensity={5} distance={5} decay={2} />
      {RESTROOMS.map((r) => <pointLight key={r.name} position={[(r.x0 + r.x1) / 2, 1.95, REST.z0 + 2.2]} color="#ffe6c8" intensity={6} distance={8} decay={2} />)}

      <group ref={lobby}><Lobby signs={signs} /></group>
      {RESTROOMS.map((r, i) => <group key={r.name} ref={(g) => { rooms.current[i] = g; }}><Room room={r} index={i} touch={touch} notice={signs.notice} /></group>)}
      <Suspense fallback={null}><Reflection /></Suspense>

      {/* avatars 0 to 3 are women, 4 to 7 men: each goes to their own restroom */}
      <Suspense fallback={null}>
        <Invigilator avatar={2} route={route(6, 5, [{ x: 2.2, z: 7.45 }, { x: 9.2, z: 7.45 }, { x: 11.1, z: 7.0, look: Math.PI / 2, wait: 4 }, { x: 8.0, z: 7.5 }])} />
      </Suspense>
      <Suspense fallback={null}>
        <Invigilator avatar={3} start={6} route={route(7, 7, [{ x: 7.6, z: 7.4, look: Math.PI, wait: 6 }, { x: 4.2, z: 7.45 }])} />
      </Suspense>
      <Suspense fallback={null}>
        <Invigilator avatar={4} start={5} route={route(2, 3, [{ x: 0.3, z: 7.4, look: Math.PI, wait: 5 }])} />
      </Suspense>
      <Suspense fallback={null}>
        <Invigilator avatar={7} start={9} route={route(3, 1, [{ x: 2.6, z: 7.45 }, { x: 6.0, z: 7.5 }, { x: 4.2, z: 7.4, wait: 3 }, { x: 0.6, z: 7.45 }])} />
      </Suspense>
    </group>
  );
}
