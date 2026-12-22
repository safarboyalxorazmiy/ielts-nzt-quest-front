/** The inside of a bus, built only while the visitor is on it. Meanwhile Buses.tsx leaves the outside undrawn, and the
 *  street shows through every window. In the bus's own frame: +z ahead, -x the side with the doors. */
import { Suspense } from 'react';
import { BoxGeometry, CylinderGeometry, DoubleSide, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { street } from './cityLook';
import { Many } from './Garden';
import { HumanAvatar } from './HumanAvatar';
import type { Station } from './layout';
import { BUS_DOORS, FLOOR } from './ride';
import type { P3 } from './shapes';

const F = FLOOR, TOP = 2.86, HALF = 1.19, L0 = -5.8, L1 = 5.8, SILL = 1.28, HEAD = 2.46, DOOR = 0.56;
type Part = { p: P3; s: P3; r?: P3 };
const cube = new BoxGeometry(1, 1, 1), tube = new CylinderGeometry(0.017, 0.017, 1, 12);
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Part => ({ p: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], s: [x1 - x0, y1 - y0, z1 - z0] });
const wallMat = street('#d9dcda', 0.7), floorMat = street('#4a4f55', 0.85), black = street('#17191b', 0.5), seatMat = street('#1f7a4d', 0.85), shellMat = street('#c9cdcb', 0.5), yellow = street('#e9b418', 0.35);
const glow = new MeshBasicMaterial({ color: '#fff3dc', toneMapped: false }), pane = new MeshStandardMaterial({ color: '#b9ccd4', transparent: true, opacity: 0.08, roughness: 0.05, depthWrite: false, side: DoubleSide });
for (const m of [wallMat, floorMat, black, seatMat, shellMat, yellow]) { m.emissive.set('#ffffff'); m.emissive.multiply(m.color).multiplyScalar(0.18); }   // its own lamps, by night as well

/** The door side between the doors, and the other side from end to end. */
const cuts = [L0, ...BUS_DOORS.flatMap((d) => [d - DOOR, d + DOOR]), L1], runs: [number, number][] = [0, 2, 4].map((i) => [cuts[i], cuts[i + 1]]);
const pillars = Array.from({ length: 10 }, (_, i) => L0 + 0.04 + (i * (L1 - L0 - 0.08)) / 9);
const walls: Part[] = [
  box(HALF - 0.05, HALF, F, SILL, L0, L1), box(HALF - 0.05, HALF, HEAD, TOP, L0, L1), box(-HALF, -HALF + 0.05, HEAD, TOP, L0, L1),
  ...runs.map(([a, b]) => box(-HALF, -HALF + 0.05, F, SILL, a, b)),
  box(-HALF, HALF, F, 1.5, L0 - 0.04, L0), box(-HALF, HALF, HEAD - 0.1, TOP, L0 - 0.04, L0), box(-HALF, HALF, HEAD, TOP, L1, L1 + 0.04), box(-HALF, HALF, F, 1.12, L1, L1 + 0.04),
  box(-HALF, HALF, TOP, TOP + 0.04, L0, L1),
  // over the wheels
  ...[-2.355, 3.205].flatMap((z) => [-1, 1].map((s) => box(s > 0 ? 0.84 : -HALF, s > 0 ? HALF : -0.84, F, 1.02, z - 0.55, z + 0.55))),
];
const frames: Part[] = [
  ...pillars.map((z) => box(HALF - 0.06, HALF, SILL, HEAD, z - 0.04, z + 0.04)), ...pillars.filter((z) => !BUS_DOORS.some((d) => Math.abs(z - d) < DOOR + 0.1)).map((z) => box(-HALF, -HALF + 0.06, SILL, HEAD, z - 0.04, z + 0.04)),
  ...BUS_DOORS.flatMap((d) => [-DOOR, 0, DOOR].map((k) => box(-HALF - 0.02, -HALF + 0.04, F, HEAD, d + k - 0.035, d + k + 0.035))), ...BUS_DOORS.map((d) => box(-HALF - 0.02, -HALF + 0.04, F, F + 0.14, d - DOOR, d + DOOR)),
  ...[-1, 1].flatMap((s) => [L0, L1].map((z) => box(s > 0 ? HALF - 0.09 : -HALF, s > 0 ? HALF : -HALF + 0.09, F, TOP, z - 0.05, z + 0.05))),
  // the dashboard, and the screen that shuts off the driver
  box(-HALF, HALF, 1.0, 1.16, L1 - 0.5, L1), box(0.4, 0.44, F, TOP, 3.95, L1 - 0.3), box(0.42, HALF, F, TOP, 3.92, 3.96),
];
/** Pairs of seats; none in front of a door. */
const rows = [-5.15, -3.95, -3.0, -1.95, -0.95, 0.05, 1.05, 2.05], pairs = rows.flatMap((z) => [1, -1].filter((s) => s > 0 || !BUS_DOORS.some((d) => Math.abs(z - d) < DOOR + 0.35)).map((s) => ({ x: s * 0.74, z })));
const seats: Part[] = pairs.flatMap(({ x, z }) => [-0.21, 0.21].flatMap((k) => [box(x + k - 0.195, x + k + 0.195, F + 0.4, F + 0.47, z - 0.2, z + 0.23), { p: [x + k, F + 0.78, z - 0.25] as P3, s: [0.39, 0.66, 0.06] as P3, r: [-0.13, 0, 0] as P3 }]));
const shells: Part[] = pairs.flatMap(({ x, z }) => [box(x - 0.42, x + 0.42, F + 0.36, F + 0.4, z - 0.24, z + 0.24), box(x - 0.3, x - 0.25, F, F + 0.36, z - 0.05, z + 0.05), box(x + 0.25, x + 0.3, F, F + 0.36, z - 0.05, z + 0.05), { p: [x, F + 0.78, z - 0.292] as P3, s: [0.84, 0.68, 0.025] as P3, r: [-0.13, 0, 0] as P3 }]);
const stand = (x: number, z: number, y0 = F): Part => ({ p: [x, (y0 + TOP) / 2, z], s: [1, TOP - y0, 1] });
const poles: Part[] = [...[-4.6, -2.3, 0.75, 3.0].map((z) => stand(-0.36, z)), ...[-3.5, -1.45, 0.55, 2.6].map((z) => stand(0.34, z, F + 0.4)),
  ...[-0.36, 0.34].map((x) => ({ p: [x, 2.42, -0.6] as P3, s: [1, 8.4, 1] as P3, r: [Math.PI / 2, 0, 0] as P3 }))];
const straps: Part[] = [-4, -3.2, -2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].flatMap((z) => [-0.36, 0.34].map((x) => box(x - 0.012, x + 0.012, 2.2, 2.42, z - 0.02, z + 0.02)));
const buttons: Part[] = [-2.3, 0.75, 3.0].map((z) => box(-0.39, -0.33, 1.5, 1.6, z - 0.03, z + 0.03));
const lamps: Part[] = [-0.62, 0.62].map((x) => box(x - 0.05, x + 0.05, TOP - 0.02, TOP - 0.004, L0 + 0.4, 3.6)), floor = [box(-HALF, HALF, F - 0.05, F, L0, L1)];
const glass: Part[] = [box(HALF - 0.02, HALF - 0.01, SILL, HEAD, L0, L1), box(-HALF + 0.01, -HALF + 0.02, F, HEAD, L0, L1)], red = new MeshBasicMaterial({ color: '#d3202a' });

/** Some of the other passengers: they look ahead. (An avatar sits 0.62 behind its station's middle, facing it.) */
const PASSENGERS: { avatar: number; at: Station }[] = ([[2, 0.95, 2.05], [5, 0.53, -0.95], [0, -0.95, 1.05], [7, 0.95, -3.0], [3, -0.95, -1.95]] as const).map(([avatar, x, z], i) => ({ avatar, at: { seat: 70 + i, x, z: z + 0.6, rot: Math.PI, side: 1 } }));

export function BusInside() {
  return (
    <group userData={{ live: true }}>
      <Many geometry={cube} material={floorMat} at={floor} /><Many geometry={cube} material={wallMat} at={walls} /><Many geometry={cube} material={black} at={frames} />
      <Many geometry={cube} material={seatMat} at={seats} /><Many geometry={cube} material={shellMat} at={shells} /><Many geometry={tube} material={yellow} at={poles} /><Many geometry={cube} material={black} at={straps} />
      <Many geometry={cube} material={red} at={buttons} /><Many geometry={cube} material={glow} at={lamps} /><Many geometry={cube} material={pane} at={glass} />
      <group position-y={F}>
        {PASSENGERS.map((p) => <Suspense key={p.avatar} fallback={null}><HumanAvatar station={p.at} avatar={p.avatar} headset={false} examiner /></Suspense>)}
      </group>
    </group>
  );
}
