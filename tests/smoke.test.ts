import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useRoom } from '../src/exam/store';
import { ASHTRAY, inGarden, walk } from '../src/three/layout';
import { breathing, COSTS, drawing, LASTS, lightUp, OUT, PUFFS, smoke, TAKE, takeOut, updateSmoke } from '../src/three/smoke';
import { useShop } from '../src/three/shop';
import { useSnacks } from '../src/three/snacks';

beforeEach(() => { smoke.at = smoke.taking = null; useShop.setState({ brand: 0, left: 2, spare: [], lighter: 0 }); useSnacks.setState({ level: 0.6, at: Date.now() }); });

describe('a cigarette', () => {
  it('is taken out of the packet, and lit a moment later', () => {
    expect(takeOut(5)).toBe(true); expect(takeOut(5.5)).toBe(false); expect(useShop.getState().left).toBe(1); expect(smoke.at).toBeNull();
    updateSmoke(5 + TAKE.lit - 0.1, true); expect(smoke.at).toBeNull();
    updateSmoke(5.01 + TAKE.lit, true); expect(smoke.at).toBeCloseTo(5.01 + TAKE.lit); expect(smoke.taking).toBeNull();
  });
  it('goes back in the packet if the visitor steps inside before it is lit', () => {
    takeOut(0); updateSmoke(1, false); expect(useShop.getState().left).toBe(2); expect(smoke.taking).toBeNull();
  });
  it('is not there to take from an empty packet', () => { useShop.setState({ left: 0 }); expect(takeOut(0)).toBe(false); });
  it('is lit one at a time, and costs energy at the end', () => {
    expect(lightUp(10)).toBe(true); expect(lightUp(11)).toBe(false);
    updateSmoke(10 + LASTS - 1, true); expect(smoke.done).toBe(PUFFS.length); expect(smoke.at).toBe(10);
    updateSmoke(10 + LASTS, true); expect(smoke.at).toBeNull();
    expect(useSnacks.getState().level).toBeCloseTo(0.6 - COSTS, 2);
  });
  it('is put out indoors, before it costs anything', () => {
    const say = vi.spyOn(useRoom.getState(), 'say');
    lightUp(0); updateSmoke(5, false);
    expect(smoke.at).toBeNull(); expect(say).toHaveBeenCalledWith(expect.stringContaining('No smoking inside'));
    expect(useSnacks.getState().level).toBeCloseTo(0.6, 2);
  });
  it('is drawn on first and breathed out after', () => {
    expect(drawing(PUFFS[0] + 0.7)).toBeGreaterThan(0.9); expect(breathing(PUFFS[0] + 0.7)).toBe(false);
    expect(drawing(PUFFS[0] + OUT + 0.2)).toBe(0); expect(breathing(PUFFS[0] + OUT + 0.2)).toBe(true);
  });
  it('comes from an ashtray that stands outside and can be walked up to, not through', () => {
    expect(inGarden(ASHTRAY.x, ASHTRAY.z)).toBe(true);
    let at = { x: ASHTRAY.x, z: ASHTRAY.z - 2 };
    for (let i = 0; i < 100; i++) at = walk(at, 0, 0.04);
    expect(ASHTRAY.z - at.z).toBeGreaterThan(0.3); expect(ASHTRAY.z - at.z).toBeLessThan(0.8);
  });
});
