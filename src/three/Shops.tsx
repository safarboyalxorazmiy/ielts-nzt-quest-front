/** The shops across the road, to walk into: glass fronts, a counter with somebody behind it, tables and a menu; two closed shops
 *  between them; and the kiosk on the near pavement. */
import { useMemo } from 'react';
import { BoxGeometry, CylinderGeometry, DoubleSide, type Material, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, type Texture } from 'three';
import { Bake } from './Bake';
import { reflecting } from './cityAir';
import { street } from './cityLook';
import { M } from './finishes';
import { Many, SlidingDoor, snowMat } from './Garden';
import { CITY, COUNTER_Z, GROUND, KIOSK, SHOP_DEPTH, SHOP_DOORS, SHOP_TABLES, SHOP_WALL, SHOPS } from './layout';
import { Box, Corners, FLAT, type P3, Sheet } from './shapes';
import { adultsOnly, arches, coffeeDisc, kfcSign, kioskGoods, lettering, menuBoard, plate, stripes, window2 } from './shopSigns';

const G = GROUND, Z = CITY.shops, HIGH = 3.3, TOP = 5.3;
const lit = new Map<Texture, MeshBasicMaterial>();
const shown = (map: Texture, see = true) => { let m = lit.get(map); if (!m) lit.set(map, (m = new MeshBasicMaterial({ map, toneMapped: false, transparent: see }))); return m; };
const glass = reflecting(new MeshStandardMaterial({ color: '#cfdde4', transparent: true, opacity: 0.24, roughness: 0.03, metalness: 0.75, depthWrite: false, side: DoubleSide }), 1.1);
const std = (color: string, roughness = 0.7, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });

/** Each shop's own look: outside, then in. */
const LOOK: { front: Material; band: Material; wall: Material; floor: Material; counter: Material; top: Material; seat: Material }[] = [
  { front: street('#3a322c', 0.75), band: street('#1f2a26', 0.6), wall: std('#7c6550', 0.9), floor: M.oak, counter: M.walnut, top: M.paleStone, seat: std('#1f4a38', 0.8) },
  { front: street('#4a4b4d', 0.8), band: street('#7d1016', 0.5), wall: std('#cfc7b8', 0.9), floor: M.paleStone, counter: std('#8f1d1d', 0.5), top: M.darkStone, seat: std('#d9a016', 0.6) },
  { front: street('#d9d4cb', 0.85), band: street('#b30a25', 0.5), wall: std('#e2dcd2', 0.9), floor: M.darkStone, counter: std('#a30d24', 0.5), top: M.paleStone, seat: std('#a30d24', 0.6) },
];
const leg = new CylinderGeometry(0.03, 0.03, 0.72, 12), disc = new CylinderGeometry(0.38, 0.38, 0.03, 32), foot = new CylinderGeometry(0.2, 0.22, 0.02, 24), stool = new CylinderGeometry(0.17, 0.17, 0.05, 24), post = new CylinderGeometry(0.02, 0.02, 0.45, 10);
const shade = new CylinderGeometry(0.07, 0.17, 0.17, 24, 1, true), globe = new SphereGeometry(0.05, 14, 10), cord = new CylinderGeometry(0.004, 0.004, 0.9, 6);
const shadeMat = new MeshStandardMaterial({ color: '#1b1c1e', roughness: 0.5, metalness: 0.4, side: DoubleSide });

function Sign({ shop }: { shop: number }) {
  const y = G + (HIGH + TOP) / 2, z = Z + 0.24;
  if (shop === 0) return (
    <>
      <mesh position={[0, y, z]} material={shown(lettering('STARBUCKS', '#ffffff', 14))}><planeGeometry args={[7.4, 1.16]} /></mesh>
      <group position={[-5, y + 0.35, z + 0.08]}>
        <mesh rotation-x={Math.PI / 2} position={[0, 0, -0.05]} material={M.black}><cylinderGeometry args={[1.02, 1.02, 0.1, 48]} /></mesh>
        <mesh position={[0, 0, 0.004]} material={shown(coffeeDisc())}><circleGeometry args={[1, 48]} /></mesh>
      </group>
    </>
  );
  if (shop === 1) return (
    <>
      <mesh position={[1.2, y - 0.02, z]} material={shown(lettering('McDonald’s', '#ffffff', 0, 800))}><planeGeometry args={[7, 1.1]} /></mesh>
      {/* the arches stand up over the edge of the roof */}
      {[0, 0.03, 0.06, 0.09, 0.12].map((d) => <mesh key={d} position={[-4.6, y + 0.7, z - 0.06 + d]} material={shown(arches())}><planeGeometry args={[3.1, 2.7]} /></mesh>)}
    </>
  );
  return (
    <>
      <mesh position={[0, y + 0.1, z + 0.06]} material={shown(kfcSign(), false)}><planeGeometry args={[4.6, 1.72]} /></mesh>
      <Box at={[0, y + 0.1, z]} size={[4.7, 1.82, 0.1]} mat={M.black} />
      {[-1, 1].map((s) => <mesh key={s} position={[s * 4.3, y, z]} material={shown(stripes(), false)}><planeGeometry args={[3.6, 1.1]} /></mesh>)}
    </>
  );
}

function ShopFront({ shop }: { shop: number }) {
  const s = SHOPS[shop], look = LOOK[shop], d = SHOP_DOORS[shop], w = s.x1 - s.x0, side = (w - d.width) / 2, deep = SHOP_DEPTH, back = Z - deep;
  const panes = 4, tables = SHOP_TABLES.filter((t) => t.x > s.x0 && t.x < s.x1);
  const lamps = Array.from({ length: 5 }, (_, i): P3 => [((i - 2) / 5) * (w - 1), G + 2.35, COUNTER_Z + 0.1 - Z]);
  const spread = <T,>(f: (t: { x: number; z: number }) => T[]) => tables.flatMap(f);
  return (
    <group>
      <group position={[d.x, 0, 0]}>
        {/* the building */}
        {[-1, 1].map((k) => <Box key={k} at={[k * (w / 2 - SHOP_WALL / 2), G + TOP / 2, Z - deep / 2]} size={[SHOP_WALL, TOP, deep]} mat={look.front} />)}
        <Box at={[0, G + TOP / 2, back - 2]} size={[w, TOP, 4]} mat={look.front} />
        <Box at={[0, G + (HIGH + TOP) / 2, Z - 0.05]} size={[w + 0.1, TOP - HIGH, 0.5]} mat={look.band} />
        <Box at={[0, G + TOP - 0.05, back / 2 + Z / 2 - 2]} size={[w + 0.2, 0.2, deep + 4.3]} mat={snowMat} />
        <Sign shop={shop} />
        {/* the glass, either side of the door */}
        {[-1, 1].map((k) => {
          const mid = k * (d.width / 2 + side / 2 - SHOP_WALL / 2), wide = side - SHOP_WALL;
          return (
            <group key={k} position={[mid, 0, Z - SHOP_WALL / 2]}>
              <mesh position={[0, G + (HIGH + 0.35) / 2, 0]} material={glass}><planeGeometry args={[wide, HIGH - 0.35]} /></mesh>
              <Box at={[0, G + 0.17, 0]} size={[wide, 0.34, 0.2]} mat={look.front} />
              {Array.from({ length: panes + 1 }, (_, i) => <Box key={i} at={[(i / panes - 0.5) * wide, G + HIGH / 2, 0]} size={[0.07, HIGH, 0.12]} mat={M.black} />)}
              <Box at={[0, G + 2.62, 0]} size={[wide, 0.05, 0.1]} mat={M.black} />
            </group>
          );
        })}
        <Box at={[0, G + (d.height + HIGH) / 2 + 0.06, Z - SHOP_WALL / 2]} size={[d.width, HIGH - d.height - 0.1, 0.12]} mat={M.black} />
        <Box at={[0, G + 0.012, Z + 0.55]} size={[d.width, 0.02, 0.9]} mat={M.black} />
        {/* inside: lit by its own lamps, so the sun's shadows are left out */}
        <group userData={{ lit: true }}>
        <group position={[0, G + 0.012, 0]}><Corners x0={-w / 2 + SHOP_WALL} x1={w / 2 - SHOP_WALL} z0={COUNTER_Z} z1={Z - SHOP_WALL} /></group>
        <Sheet at={[0, G + 1.5, back + 0.7]} size={[w - 0.8, 1.1]} mat={M.glow} />
        {tables.map((t) => <Sheet key={t.x} at={[t.x - d.x, G + 0.02, t.z]} size={[2, 1.5]} mat={M.contact} turn={FLAT} />)}
        <Box at={[0, G - 0.01, Z - deep / 2]} size={[w - 0.4, 0.03, deep]} mat={look.floor} u={1.2} />
        <Box at={[0, G + HIGH + 0.02, Z - deep / 2]} size={[w - 0.4, 0.05, deep]} mat={M.ceiling} />
        <Box at={[0, G + HIGH / 2, back + 0.03]} size={[w - 0.5, HIGH, 0.06]} mat={look.wall} />
        {[-1, 1].map((k) => <Box key={k} at={[k * (w / 2 - SHOP_WALL - 0.02), G + HIGH / 2, Z - deep / 2]} size={[0.04, HIGH, deep - 0.3]} mat={look.wall} />)}
        {[-0.3, 0, 0.3].map((k) => <Box key={k} at={[k * w, G + HIGH - 0.02, Z - 2.3]} size={[0.16, 0.03, 3.4]} mat={M.soft} />)}
        <mesh position={[0, G + 2.62, back + 0.36]} material={shown(menuBoard(shop), false)}><planeGeometry args={[6.4, 1.2]} /></mesh>
        <Box at={[0, G + 2.62, back + 0.3]} size={[6.5, 1.3, 0.1]} mat={M.black} />
        <Box at={[0, G + 0.5, COUNTER_Z - 0.32]} size={[w - 0.7, 1, 0.58]} mat={look.counter} u={0.8} />
        <Box at={[0, G + 1.02, COUNTER_Z - 0.32]} size={[w - 0.66, 0.05, 0.68]} mat={look.top} u={1.2} />
        {[-1.3, 1.3].map((x) => <group key={x} position={[x, G + 1.05, COUNTER_Z - 0.4]}><Box at={[0, 0.12, 0]} size={[0.05, 0.22, 0.05]} mat={M.black} /><Box at={[0, 0.27, -0.02]} size={[0.36, 0.25, 0.025]} mat={M.black} turn={[0.25, 0, 0]} /></group>)}
        {/* a glass case of food, and the machines behind */}
        <group position={[-w / 2 + 2.2, G + 1.05, COUNTER_Z - 0.32]}>
          <mesh position={[0, 0.2, 0]} material={glass}><boxGeometry args={[1.7, 0.4, 0.5]} /></mesh>
          <Box at={[0, 0.41, 0]} size={[1.74, 0.02, 0.54]} mat={M.steel} /><Box at={[0, 0.395, 0]} size={[1.6, 0.012, 0.05]} mat={M.soft} />
          {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[-0.68 + (i % 5) * 0.34, 0.05 + (i > 4 ? 0.17 : 0), 0.02]} scale={[1, 0.6, 0.8]}><sphereGeometry args={[0.09, 14, 10]} /><meshStandardMaterial color={['#b5732f', '#8a4a22', '#d7a558'][i % 3]} roughness={0.7} /></mesh>)}
          <Box at={[0, 0.2, 0.02]} size={[1.6, 0.01, 0.42]} mat={M.steel} />
        </group>
        <Box at={[0, G + 0.45, back + 0.45]} size={[w - 0.8, 0.9, 0.5]} mat={M.steel} />
        {[-3.4, -2.3, 2.3, 3.4].map((x) => <group key={x} position={[x, G + 0.9, back + 0.45]}><Box at={[0, 0.26, 0]} size={[0.62, 0.52, 0.42]} mat={M.black} /><Box at={[0, 0.3, 0.212]} size={[0.5, 0.2, 0.01]} mat={M.steel} /><Box at={[0.18, 0.46, 0.216]} size={[0.1, 0.03, 0.008]} mat={M.warm} /></group>)}
        </group>
      </group>
      <group userData={{ lit: true }}>
      <Many geometry={cord} material={M.black} at={useMemo(() => lamps.map(([x, y, z]) => ({ p: [d.x + x, y + 0.5, Z + z] as P3 })), [])} />
      <Many geometry={shade} material={shadeMat} at={useMemo(() => lamps.map(([x, y, z]) => ({ p: [d.x + x, y, Z + z] as P3 })), [])} />
      <Many geometry={globe} material={M.warm} at={useMemo(() => lamps.map(([x, y, z]) => ({ p: [d.x + x, y - 0.06, Z + z] as P3 })), [])} />
      <Many geometry={disc} material={look.top} at={useMemo(() => spread((t) => [{ p: [t.x, G + 0.75, t.z] as P3 }]), [])} />
      <Many geometry={leg} material={M.black} at={useMemo(() => spread((t) => [{ p: [t.x, G + 0.38, t.z] as P3 }]), [])} />
      <Many geometry={foot} material={M.black} at={useMemo(() => spread((t) => [{ p: [t.x, G + 0.02, t.z] as P3 }]), [])} />
      <Many geometry={stool} material={look.seat} at={useMemo(() => spread((t) => [-1, 1].map((k) => ({ p: [t.x + k * 0.6, G + 0.47, t.z] as P3 }))), [])} />
      <Many geometry={post} material={M.black} at={useMemo(() => spread((t) => [-1, 1].map((k) => ({ p: [t.x + k * 0.6, G + 0.23, t.z] as P3 }))), [])} />
      </group>
      <group userData={{ live: true }}><SlidingDoor door={d} inside={d.z + 0.12} /></group>
    </group>
  );
}

/** A closed shop in the gap between two others, narrower and set back a little. */
function Closed({ x0, x1, name, kind, ink, height, letters }: { x0: number; x1: number; name: string; kind: 'books' | 'pharmacy'; ink: string; height: number; letters?: string }) {
  const w = x1 - x0, z = Z - 0.6;
  return (
    <group position={[(x0 + x1) / 2, G, 0]}>
      <Box at={[0, height / 2, z - 5]} size={[w, height, 10]} mat={PALE} />
      <Box at={[0, height + 0.05, z - 5]} size={[w + 0.1, 0.2, 10.1]} mat={snowMat} />
      <Box at={[0, 1.55, z + 0.01]} size={[w - 0.7, 2.75, 0.06]} mat={M.black} />
      <mesh position={[0, 1.6, z + 0.05]} material={shown(window2(kind), false)}><planeGeometry args={[w - 0.9, 2.5]} /></mesh>
      <mesh position={[0, 1.6, z + 0.09]} material={glass}><planeGeometry args={[w - 0.9, 2.5]} /></mesh>
      {[-1, 0, 1].map((k) => <Box key={k} at={[(k * (w - 0.9)) / 3.2, 1.6, z + 0.08]} size={[0.06, 2.5, 0.05]} mat={M.black} />)}
      <mesh position={[0, 3.45, z + 0.03]} material={shown(lettering(name, ink, 6))}><planeGeometry args={[4, 0.62]} /></mesh>
      {letters && [0, 0.04, 0.08].map((d) => <mesh key={d} position={[0, height + 0.62, z - 0.3 + d]} material={shown(lettering(letters, '#ffffff', 4, 800))}><planeGeometry args={[w + 0.9, 1]} /></mesh>)}
    </group>
  );
}
const PALE = street('#cbbfae', 0.9);

function Kiosk() {
  const K = KIOSK, w = K.maxX - K.minX, d = K.maxZ - K.minZ, x = (K.minX + K.maxX) / 2, z = (K.minZ + K.maxZ) / 2, body = useMemo(() => street('#2c4a44', 0.6), []);
  return (
    <group position={[x, G, z]}>
      <Box at={[0, 0.5, 0]} size={[w, 1, d]} mat={body} />
      <Box at={[-w / 2 + 0.04, 1.7, 0]} size={[0.08, 1.5, d]} mat={body} />
      {[-1, 1].map((k) => <Box key={k} at={[0, 1.7, k * (d / 2 - 0.04)]} size={[w, 1.5, 0.08]} mat={body} />)}
      <Box at={[0, 2.52, 0]} size={[w + 0.5, 0.16, d + 0.4]} mat={body} />
      <mesh material={snowMat} position={[0, 2.6, 0]} geometry={useMemo(() => new BoxGeometry(w + 0.44, 0.12, d + 0.34), [w, d])} />
      {/* the goods on the back wall and in the side windows, and the seller's hatch, facing the gate */}
      <mesh position={[-w / 2 + 0.1, 1.7, 0]} rotation-y={Math.PI / 2} material={shown(kioskGoods(), false)}><planeGeometry args={[d - 0.2, 1.44]} /></mesh>
      <mesh position={[0, 1.72, -d / 2 - 0.005]} rotation-y={Math.PI} material={shown(kioskGoods(), false)}><planeGeometry args={[w - 0.5, 1.1]} /></mesh>
      <Box at={[w / 2 + 0.08, 1.03, 0]} size={[0.42, 0.05, d]} mat={M.steel} />
      <mesh position={[w / 2 - 0.02, 1.98, 0]} rotation-y={Math.PI / 2} material={glass}><planeGeometry args={[d - 0.16, 0.85]} /></mesh>
      {[-1, 1].map((k) => <Box key={k} at={[w / 2 - 0.03, 1.75, k * (d / 2 - 0.06)]} size={[0.06, 1.45, 0.12]} mat={M.black} />)}
      <Box at={[w / 2 - 0.3, 2.42, 0]} size={[0.1, 0.03, d - 0.4]} mat={M.soft} />
      <mesh position={[w / 2 + 0.26, 2.52, 0]} rotation-y={Math.PI / 2} material={shown(lettering('KIOSK', '#ffffff', 16))}><planeGeometry args={[1.02, 0.16]} /></mesh>
      <mesh position={[w / 2 + 0.005, 0.68, 0.72]} rotation-y={Math.PI / 2} material={shown(adultsOnly())}><circleGeometry args={[0.17, 32]} /></mesh>
      <Sheet at={[0, 0.01, 0]} size={[w + 1.4, d + 1.4]} mat={M.contact} turn={FLAT} />
    </group>
  );
}

export function Shops() {
  return (
    <Bake>
      {SHOPS.map((s, i) => <ShopFront key={s.name} shop={i} />)}
      <Closed x0={-5} x1={0.5} name="BOOKS" kind="books" ink="#5a3216" height={7.4} letters="CENTRAL CITY" />
      <Closed x0={14.9} x1={20.4} name="PHARMACY" kind="pharmacy" ink="#0d7a4a" height={5.9} />
      <Closed x0={-24.6} x1={-19} name="BOOKS" kind="books" ink="#5a3216" height={5} />
      <Closed x0={33} x1={38.4} name="PHARMACY" kind="pharmacy" ink="#0d7a4a" height={5.4} />
      <Kiosk />
      <group position={[9.55, G, CITY.kerb + 1]}>
        <mesh position={[0, 1.35, 0]} material={M.steel}><cylinderGeometry args={[0.035, 0.035, 2.7, 14]} /></mesh>
        {[0, Math.PI].map((a) => <mesh key={a} position={[0, 2.5, a ? -0.045 : 0.045]} rotation-y={a} material={shown(plate('Apple Tree Street'), false)}><planeGeometry args={[1.35, 0.264]} /></mesh>)}
      </group>
    </Bake>
  );
}
