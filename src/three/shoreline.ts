/** What stands on the beach and along the water, and where the still boats lie. Plain numbers. */
import { type Box, LAKE, OBSTACLES, PIERS, shoreX } from './layout';

/** Sunbeds in pairs, each pair under a parasol. */
export const SUNBEDS = [300, 312, 324, 336, 348, 396, 408, 420, 432].flatMap((z, i) => [0, 1].map((r) => ({ x: shoreX(z) - 17 - r * 7, z: z + r * 3, open: (i + r) % 4 !== 3, hue: (i + r) % 3 })));
export const TOWER = { x: shoreX(372) - 12, z: 380 }, NET = { x: shoreX(364) - 26, z: 362 }, BAR = { x: 562, z: 386 };
/** Yachts that stay where they are: tied up at the marina, and at anchor; `s` their size. */
export const MOORED = [{ x: 602.5 + 14, z: PIERS[0].maxZ + 11, yaw: Math.PI, s: 0.95 }, { x: 628, z: PIERS[0].maxZ + 11.6, yaw: Math.PI, s: 1 }, { x: 640, z: PIERS[0].maxZ + 11, yaw: Math.PI, s: 0.9 }, { x: 727, z: 600, yaw: 0.7, s: 1.25 }, { x: 690, z: 640, yaw: 2.4, s: 1.05 }, { x: 716, z: 356, yaw: -0.5, s: 1.3 }];
/** Sailing boats going slowly round and round. */
export const SAILS = [{ x: 705, z: 352, r: 46, w: 0.021 }, { x: 742, z: 100, r: 52, w: -0.017 }, { x: 790, z: 640, r: 70, w: 0.014 }, { x: 700, z: -160, r: 44, w: 0.022 }];
export const LAKE_BENCHES = Array.from({ length: 10 }, (_, i) => { const a = 0.35 + (i / 10) * Math.PI * 2; return { x: LAKE.x + Math.cos(a) * (LAKE.a + 8.4), z: LAKE.z + Math.sin(a) * (LAKE.b + 8.4), turn: Math.PI / 2 - a + Math.PI }; }).filter((b) => Math.abs(b.x - LAKE.x) > 8);
const post = (x: number, z: number, r: number, d = r): Box => ({ minX: x - r, maxX: x + r, minZ: z - d, maxZ: z + d });
OBSTACLES.push(...SUNBEDS.flatMap((b) => [-1.1, 1.1].map((o) => post(b.x, b.z + o, 1, 0.36))), post(TOWER.x, TOWER.z, 1.2), post(NET.x, NET.z - 4.5, 0.08), post(NET.x, NET.z + 4.5, 0.08), post(BAR.x, BAR.z, 2, 3.4), ...LAKE_BENCHES.map((b) => post(b.x, b.z, 0.6)));
