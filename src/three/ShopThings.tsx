/** Life inside the three shops: trays with half-eaten meals, napkins, posters, plants, bins, and people sitting over their food. */
import { useFrame } from '@react-three/fiber';
import { Suspense, useMemo, useState } from 'react';
import { BoxGeometry, CylinderGeometry, LatheGeometry, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Bake } from './Bake';
import { M } from './finishes';
import { Many } from './Garden';
import { HumanAvatar } from './HumanAvatar';
import { CITY, COUNTER_Z, GROUND, SHOP_TABLES, SHOP_WALL, SHOPS, type Station } from './layout';
import { meals } from './meals';
import { abroad, pose } from './pose';
import { Box, type P3 } from './shapes';
import { foodPoster } from './shopSigns';

const T = GROUND + 0.765, std = (color: string, roughness = 0.6, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });
/** Who sits where: the shop's table (0–3 from the left), which side of it, and which of the figures. */
const GUESTS = [{ shop: 0, table: 0, side: 1, who: 1 }, { shop: 0, table: 0, side: -1, who: 4 }, { shop: 1, table: 3, side: -1, who: 3 }, { shop: 2, table: 1, side: 1, who: 7 }];
const table = (shop: number, n: number) => SHOP_TABLES[shop * 4 + n];
const stations: (Station & { who: number })[] = GUESTS.map((g, i) => ({ seat: 201 + i, x: table(g.shop, g.table).x, z: table(g.shop, g.table).z, rot: (g.side * Math.PI) / 2, side: g.side as 1 | -1, who: g.who }));

const tray = mergeGeometries([new BoxGeometry(0.4, 0.008, 0.28), ...[-1, 1].flatMap((s) => [new BoxGeometry(0.4, 0.02, 0.008).translate(0, 0.008, s * 0.138), new BoxGeometry(0.008, 0.02, 0.28).translate(s * 0.198, 0.008, 0)])])!;
const lathe = (...p: [number, number][]) => new LatheGeometry(p.map(([x, y]) => new Vector2(x, y)), 26);
const cup = lathe([0.0001, 0], [0.028, 0], [0.04, 0.115]), lid = lathe([0.042, 0.113], [0.043, 0.122], [0.036, 0.13], [0.0001, 0.13]), straw = new CylinderGeometry(0.003, 0.003, 0.1, 6).rotateZ(0.12).translate(0.008, 0.17, 0), band = lathe([0.0325, 0.035], [0.0385, 0.085]);
const box = new CylinderGeometry(0.05, 0.034, 0.09, 4, 1, true).rotateY(Math.PI / 4).scale(1, 1, 0.55).translate(0, 0.045, 0);
const fries = mergeGeometries(Array.from({ length: 16 }, (_, i) => new BoxGeometry(0.007, 0.085, 0.007).rotateZ(((i % 5) - 2) * 0.09).translate(((i % 6) - 2.5) * 0.0105, 0.08 + ((i * 7) % 5) * 0.006, ((i % 3) - 1) * 0.011)))!;
const napkins = new BoxGeometry(0.11, 0.09, 0.09), paper = new BoxGeometry(0.075, 0.03, 0.05), cake = new CylinderGeometry(0.048, 0.038, 0.05, 20), puff = new SphereGeometry(0.05, 18, 10, 0, 7, 0, Math.PI / 2).scale(1, 0.75, 1), saucer = lathe([0.0001, 0], [0.05, 0], [0.085, 0.012]);
const white = std('#f7f5ef', 0.5), red = std('#c5121f', 0.5), gold = std('#e0a93a', 0.7), brown = std('#7d4a24', 0.8), green = std('#14694a', 0.6), dark = std('#4b3a2e', 0.5), leaf = std('#3f6b3c', 0.8), pot = std('#d9d5cc', 0.7);
const frond = new SphereGeometry(1, 10, 8).scale(0.05, 0.3, 0.012).translate(0, 0.28, 0);

export function ShopThings() {
  const [near, setNear] = useState(false);
  useFrame(() => { const now = pose.level === 0 && abroad.z < CITY.kerb + 4; if (now !== near && (now || abroad.z > CITY.kerb + 9)) setNear(now); });
  const food = useMemo(() => meals(), []);
  const at = useMemo(() => {
    const put = (shops: number[], list: { shop: number; table: number; dx: number; dz: number; r?: number }[], y = 0) => list.filter((q) => shops.includes(q.shop)).map((q) => { const t = table(q.shop, q.table); return { p: [t.x + q.dx, T + y, t.z + q.dz] as P3, r: [0, q.r ?? 0, 0] as P3 }; });
    const places = [...GUESTS.map((g) => ({ shop: g.shop, table: g.table, dx: g.side * 0.17, dz: g.shop ? 0 : 0.02, r: (g.side * Math.PI) / 2 })), { shop: 1, table: 0, dx: 0.02, dz: 0.05, r: 0.3 }, { shop: 2, table: 3, dx: -0.06, dz: 0, r: -0.2 }];
    const off = (dx: number, dz: number) => places.map((q) => ({ ...q, dx: q.dx + dx, dz: q.dz + dz, r: (q.r ?? 0) + dx * 4 }));
    const all = SHOPS.flatMap((_, shop) => [0, 1, 2, 3].map((n) => ({ shop, table: n, dx: 0, dz: -0.27 })));
    return { trays: put([1, 2], places), cups: put([0, 1, 2], off(0.07, -0.08)), straws: put([1, 2], off(0.07, -0.08)), boxes: put([1, 2], off(-0.09, -0.07)), burger: put([1], off(0, 0.06), 0.045), chicken: put([2], off(0.0, 0.06), 0.045), saucers: put([0], off(-0.06, 0.12)), cakes: put([0], off(-0.06, 0.12), 0.036), puffs: put([0], off(-0.06, 0.12), 0.06), napkins: put([0, 1, 2], all, 0.045), papers: put([0, 1, 2], all, 0.095) };
  }, []);
  const posters = useMemo(() => SHOPS.map((_, i) => new MeshBasicMaterial({ map: foodPoster(i), color: '#d8d4cc' })), []);
  const fronds = useMemo(() => SHOPS.flatMap((s) => Array.from({ length: 14 }, (_, i) => ({ p: [s.x1 - 0.8, GROUND + 0.42, COUNTER_Z + 0.55] as P3, r: [0.35 + (i % 4) * 0.16, i * 2.4, 0] as P3, s: [1, 0.8 + (i % 5) * 0.13, 1] as P3 }))), []);
  return (
    <group userData={{ lit: true }}>
      <Bake>
      <Many geometry={tray} material={dark} at={at.trays} />
      <Many geometry={cup} material={white} at={at.cups} /><Many geometry={band} material={green} at={at.cups.slice(0, 2)} /><Many geometry={lid} material={white} at={at.cups} /><Many geometry={straw} material={red} at={at.straws} />
      <Many geometry={box} material={red} at={at.boxes} /><Many geometry={fries} material={gold} at={at.boxes} />
      {[at.burger, at.chicken].map((where, k) => where.map((q, i) => <mesh key={`${k}:${i}`} geometry={food[k].geometry} material={food[k].material} position={q.p} rotation={k ? [Math.PI / 2, 0, 0.5] : q.r} scale={k ? 0.9 : 0.85} />))}
      <Many geometry={saucer} material={white} at={at.saucers} /><Many geometry={cake} material={brown} at={at.cakes} /><Many geometry={puff} material={brown} at={at.puffs} />
      <Many geometry={napkins} material={M.steel} at={at.napkins} /><Many geometry={paper} material={white} at={at.papers} />
      <Many geometry={frond} material={leaf} at={fronds} />
      {SHOPS.map((s, i) => (
        <group key={s.name}>
          {[-1, 1].map((k) => { const x = k < 0 ? s.x0 + SHOP_WALL + 0.06 : s.x1 - SHOP_WALL - 0.06; return <group key={k} position={[x, GROUND + 1.75, CITY.shops - 1.75]} rotation-y={(-k * Math.PI) / 2}><Box at={[0, 0, -0.006]} size={[1.28, 1.58, 0.03]} mat={M.black} /><mesh position={[0, 0, 0.012]} material={posters[i]}><planeGeometry args={[1.2, 1.5]} /></mesh></group>; })}
          {/* the bin with a shelf for trays, by the door, and a plant by the counter */}
          <group position={[(s.x0 + s.x1) / 2 + 1.75, GROUND, CITY.shops - 0.75]}><Box at={[0, 0.55, 0]} size={[0.55, 1.1, 0.5]} mat={dark} /><Box at={[0, 0.86, -0.252]} size={[0.34, 0.16, 0.01]} mat={M.black} /><Box at={[0, 1.12, 0]} size={[0.6, 0.03, 0.54]} mat={M.steel} /></group>
          <mesh position={[s.x1 - 0.8, GROUND + 0.22, COUNTER_Z + 0.55]} material={pot}><cylinderGeometry args={[0.2, 0.15, 0.42, 28]} /></mesh>
        </group>
      ))}
      </Bake>
      {near && stations.map((q) => <Suspense key={q.seat} fallback={null}><group position={[0, GROUND, 0]}><HumanAvatar station={q} avatar={q.who} headset={false} examiner /></group></Suspense>)}
    </group>
  );
}
