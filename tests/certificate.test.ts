import { describe, expect, it } from 'vitest';
import { certificateOf, cefr, LEGAL } from '../src/exam/certificate';
import { useRoom } from '../src/exam/store';

const mock = { id: 7, overall: 6.5, bands: { listening: 7, reading: 6.5, writing: 6, speaking: 6 }, at: '2026-12-22T23:50:00' };

describe('the certificate', () => {
  it('prints the learner, the day the server wrote down, and every band', () => {
    const c = certificateOf({ id: 131, name: ' Aziza ', family_name: 'Mirzayeva' }, mock);
    expect(c).toMatchObject({ first: 'AZIZA', family: 'MIRZAYEVA', candidate: 'UZ000131', date: '22/DEC/2026', overall: '6.5', level: 'B2', number: '26UZ000131MCK007A' });
    expect(c.bands).toEqual([['Listening', '7.0'], ['Reading', '6.5'], ['Writing', '6.0'], ['Speaking', '6.0']]);
  });
  it('copes with an account that has no family name', () => expect(certificateOf({ id: 1, name: 'Ali' }, mock).family).toBe(''));
  it('gives the CEFR level of a band', () => expect([9, 8.5, 7, 5.5, 4, 3, 2].map(cefr)).toEqual(['C2', 'C2', 'C1', 'B2', 'B1', 'A2', 'A1']));
  it('says it is not the official one', () => expect(LEGAL).toMatch(/not an official IELTS/));
  it('puts a finished mock’s result up once', () => {
    useRoom.getState().finished(mock); expect(useRoom.getState().result).toEqual(mock);
    useRoom.getState().closeResult(); useRoom.getState().finished({ ...mock }); expect(useRoom.getState().result).toBeNull();
  });
});
