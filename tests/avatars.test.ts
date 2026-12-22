/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import store from '../src/exam/store.ts?raw';
import { OTHERS, PLAYER_AVATAR } from '../src/three/assets';

const scene = import.meta.glob<string>('../src/three/*.tsx', { query: '?raw', import: 'default', eager: true });

describe('the player’s character', () => {
  it('belongs to nobody else', () => {
    expect(PLAYER_AVATAR).toBeGreaterThanOrEqual(OTHERS);
    const used: number[] = [];
    for (const code of Object.values(scene))
      for (const m of code.matchAll(/avatar=\{(\d+)\}/g)) used.push(+m[1]);
    for (const m of store.match(/FAKE_TAKEN: [^=]+= \{([^}]+)\}/)![1].matchAll(/: (\d+)/g)) used.push(+m[1]);
    for (const n of store.match(/EXAMINERS = \[([^\]]+)\]/)![1].split(',')) used.push(+n);
    expect(used.length).toBeGreaterThan(12);
    expect(used).not.toContain(PLAYER_AVATAR);
  });
});
