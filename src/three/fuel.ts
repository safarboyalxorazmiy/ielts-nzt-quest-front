/** Petrol for the visitor's cars: it goes as they drive, and is filled again by stopping at a station's pumps. With none left a car only crawls. */
import { create } from 'zustand';
import { useRoom } from '../exam/store';
import { pumpAt } from './places';
import { sfx } from './sound';

/** Metres on a full tank; how long filling it takes; and how fast an empty car still goes. */
export const TANK = { range: 14_000, seconds: 6, crawl: 5 };
export const tank = [0.7, 0.55];   // the two supercars; the others are looked into when they are first driven (burn)
export const useFuel = create<{ left: number; filling: boolean }>(() => ({ left: 1, filling: false }));
let told = 0;
/** The next `dt` of car `i`, which goes at `v`. */
export function burn(i: number, x: number, z: number, v: number, dt: number) {
  const { say } = useRoom.getState();
  tank[i] ??= 0.35 + ((i * 37) % 60) / 100;   // whatever its owner has left in it
  tank[i] = Math.max(0, tank[i] - (Math.abs(v) * dt) / TANK.range);
  const at = Math.abs(v) < 0.3 && pumpAt(x, z) >= 0; let { filling } = useFuel.getState();
  if (!at) filling = false;
  else if (!filling && tank[i] < 0.97) { filling = true; sfx.fuse(); }
  if (filling) { tank[i] = Math.min(1, tank[i] + dt / TANK.seconds); if (tank[i] >= 1) { filling = false; sfx.ding(); say('Full tank.'); } }
  const low = tank[i] === 0 ? 2 : tank[i] < 0.12 ? 1 : 0;
  if (low > told) say(low === 2 ? 'Out of petrol. The car only crawls: head for a petrol station, press M for the map.' : 'Petrol is low. Press M to find a station.');
  told = low;
  const left = Math.round(tank[i] * 100) / 100, s = useFuel.getState();
  if (s.left !== left || s.filling !== filling) useFuel.setState({ left, filling });
}
