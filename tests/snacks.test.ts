import { describe, expect, it, vi } from 'vitest';
import { FULL_FOR, GLASS_X, snackAt, SNACKS, spent, useSnacks } from '../src/three/snacks';
import { BREW_SECONDS, COFFEE, useCoffee } from '../src/three/coffee';
import { ARCH, CAFE, COFFEE_BAR, DOORS, LOBBY, REST, SHELVES, VENDING, walk } from '../src/three/layout';

describe('the snack machine', () => {
  it('is in the café, far from the speaking room and walled off from the restrooms', () => {
    for (const thing of [VENDING, COFFEE_BAR]) {
      expect(thing.minX).toBeGreaterThanOrEqual(CAFE.x0); expect(thing.maxX).toBeLessThan(CAFE.x1);
      for (const door of [DOORS[1], DOORS[LOBBY.door]]) expect(door.x - thing.maxX).toBeGreaterThan(6);
    }
    expect(CAFE.z1).toBeLessThan(REST.z0);
    expect(CAFE.x1).toBeLessThan(LOBBY.x0);
  });
  it('can be walked to from the hall, through the archway only', () => {
    DOORS[0].open = true;
    const go = (from: { x: number; z: number }, dx: number, dz: number, n = 200) => { let p = from; for (let i = 0; i < n; i++) p = walk(p, dx, dz); return p; };
    expect(go({ x: 0, z: ARCH.z }, -0.05, 0).x).toBeLessThan(VENDING.maxX + 0.4);
    expect(go({ x: CAFE.x1 - 0.6, z: CAFE.z0 + 3.9 }, 0.05, 0).x).toBeLessThan(CAFE.x1);
    expect(go({ x: (COFFEE_BAR.minX + COFFEE_BAR.maxX) / 2, z: ARCH.z }, 0, 0.05).z).toBeGreaterThan(COFFEE_BAR.minZ - 0.4);
  });
  it('gives what is looked at', () => {
    expect(SNACKS).toHaveLength(SHELVES.length * 2);
    const mid = (VENDING.minZ + VENDING.maxZ) / 2, eye = { x: VENDING.maxX + 1, y: 1.65, z: mid };
    // seen from in front, facing -x, the machine's left is towards +z
    SHELVES.forEach((y, i) => [GLASS_X - 0.15, GLASS_X + 0.15].forEach((a, side) => expect(snackAt(eye, { x: -1, y: y + 0.09 - eye.y, z: -a })).toBe(i * 2 + side)));
    expect(SNACKS[snackAt(eye, { x: -1, y: -3, z: 0.3 })].brand).toBe('Coca-Cola');
  });
  it('fills the bar once per snack, and the bar runs down again', () => {
    vi.useFakeTimers();
    useSnacks.setState({ level: 0.2, at: Date.now(), aim: 2, having: null });
    expect(useSnacks.getState().take()).toBe(true);
    expect(useSnacks.getState().take()).toBe(false);
    vi.advanceTimersByTime(4000);
    expect(useSnacks.getState().level).toBeCloseTo(0.55, 1);
    expect(useSnacks.getState().having).toBeNull();
    expect(spent(1, FULL_FOR / 2)).toBeCloseTo(0.5);
    vi.useRealTimers();
  });
  it('makes one coffee at a time, never while a snack is being eaten, and it fills the bar', () => {
    vi.useFakeTimers();
    useSnacks.setState({ level: 0.1, at: Date.now(), aim: 0, having: null });
    expect(useCoffee.getState().make()).toBe(true);
    expect(useCoffee.getState().make()).toBe(false);
    vi.advanceTimersByTime(BREW_SECONDS * 1000 + 2500);
    expect(useSnacks.getState().level).toBeCloseTo(0.1 + COFFEE, 1);
    useSnacks.getState().take();
    expect(useCoffee.getState().make()).toBe(false);
    vi.advanceTimersByTime(5000);
    vi.useRealTimers();
  });
});
