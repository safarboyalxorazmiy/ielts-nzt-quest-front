import { describe, expect, it } from 'vitest';
import { outcome } from '../src/exam/sections';

describe('back from a section', () => {
  it('shows its band as nzt48.uk writes it', () => {
    expect(outcome({ skill: 'listening', band: 2 })).toEqual({ title: 'Listening: band 2.0', note: null, row: null });
    expect(outcome({ skill: 'writing', band: 6.5 }).title).toBe('Writing: band 6.5');
  });
  it('never says it is still marking: without a band it says so and what to do', () => {
    for (const skill of ['listening', 'reading', 'writing'] as const) {
      const o = outcome({ skill, band: null });
      expect(JSON.stringify(o)).not.toMatch(/marking/i);
      expect(o.note).toBeTruthy();
    }
    expect(outcome({ skill: 'writing', band: null }).title).toBe('Writing: too short to mark');
  });
});
