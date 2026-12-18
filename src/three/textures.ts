/** Everything written or patterned in the room is painted here, so there are no image files to licence or download. */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import type { SeatState } from '../api/types';

const cache = new Map<string, CanvasTexture>();

function paint(key: string, width: number, height: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  let t = cache.get(key);
  if (!t) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    draw(c.getContext('2d')!);
    t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    cache.set(key, t);
  }
  return t;
}

const FONT = '"Arial Narrow", "Roboto Condensed", Arial, sans-serif';
export const label = (seat: number) => String(seat).padStart(2, '0');

export const STATUS: Record<SeatState, { word: string; color: string }> = {
  available: { word: 'Free', color: '#1c8a4a' },
  mine: { word: 'Yours', color: '#2563c9' },
  reserved: { word: 'Reserved', color: '#b06f00' },
  occupied: { word: 'In use', color: '#c4252f' },
  unavailable: { word: 'Closed', color: '#73777d' },
};

export function floorTiles(): CanvasTexture {
  const t = paint('floor', 512, 512, (g) => {
    g.fillStyle = '#c9c9c4';
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        g.fillStyle = (x + y) % 2 ? '#eceae5' : '#efede9';
        g.fillRect(x * 256 + 2, y * 256 + 2, 252, 252);
        for (let i = 0; i < 420; i++) {
          g.fillStyle = `rgba(120,118,110,${0.02 + ((i * 7919) % 13) / 400})`;
          g.fillRect(x * 256 + 2 + ((i * 97 + x * 31) % 250), y * 256 + 2 + ((i * 193 + y * 57 + i * i) % 250), 2, 2);
        }
      }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** The plate on the wall above a station: the big red number and whether it is free. */
export const wallPlate = (seat: number, state: SeatState) =>
  paint(`plate:${seat}:${state}`, 384, 260, (g) => {
    g.fillStyle = '#fcfcfa';
    g.fillRect(0, 0, 384, 260);
    g.strokeStyle = '#d2d5d9';
    g.lineWidth = 5;
    g.strokeRect(2.5, 2.5, 379, 255);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#c4141d';
    g.font = `800 150px ${FONT}`;
    g.fillText(label(seat), 192, 106);
    g.fillStyle = STATUS[state].color;
    g.fillRect(5, 200, 374, 54);
    g.fillStyle = '#fff';
    g.font = `700 38px ${FONT}`;
    g.fillText(STATUS[state].word.toUpperCase(), 192, 229);
  });

export const tabNumber = (seat: number) =>
  paint(`tab:${seat}`, 160, 128, (g) => {
    g.fillStyle = '#fbfbf9';
    g.fillRect(0, 0, 160, 128);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#c4141d';
    g.font = `700 96px ${FONT}`;
    g.fillText(label(seat), 80, 68);
  });

export type Screen = 'idle' | 'busy' | 'ready' | 'off';

/** The monitor model's UVs follow glTF (v runs down), so these textures are not flipped. */
export const screen = (kind: Screen) => {
  const t = paintScreen(kind);
  t.flipY = false;
  return t;
};

const paintScreen = (kind: Screen) =>
  paint(`screen:${kind}`, 512, 294, (g) => {
    if (kind === 'off') {
      g.fillStyle = '#0b0d10';
      g.fillRect(0, 0, 512, 294);
      return;
    }
    g.fillStyle = kind === 'busy' ? '#eef0f3' : '#0f2038';
    g.fillRect(0, 0, 512, 294);
    g.textAlign = 'center';
    if (kind === 'busy') {
      g.fillStyle = '#1d232c';
      g.fillRect(0, 0, 512, 30);
      g.fillStyle = '#8c949f';
      for (let i = 0; i < 11; i++) g.fillRect(26, 52 + i * 19, i % 4 === 3 ? 140 : 215, 7);
      for (let i = 0; i < 6; i++) {
        g.strokeStyle = '#9aa2ad';
        g.strokeRect(280, 52 + i * 34, 205, 22);
      }
      return;
    }
    g.fillStyle = '#fff';
    g.font = `700 54px ${FONT}`;
    g.fillText('NZT48', 256, 106);
    g.font = `400 26px ${FONT}`;
    g.fillStyle = '#b9c7dc';
    g.fillText('IELTS Mock Examination', 256, 146);
    g.fillStyle = kind === 'ready' ? '#2f7cf0' : '#22385c';
    g.fillRect(156, 188, 200, 52);
    g.fillStyle = '#fff';
    g.font = `700 24px ${FONT}`;
    g.fillText(kind === 'ready' ? 'Start Exam' : 'Take a seat', 256, 222);
  });

export const sign = () =>
  paint('sign', 1024, 256, (g) => {
    g.fillStyle = '#12233d';
    g.fillRect(0, 0, 1024, 256);
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    g.font = `700 84px ${FONT}`;
    g.fillText('NZT48 EXAMINATION ROOM', 512, 116);
    g.fillStyle = '#b9c7dc';
    g.font = `400 46px ${FONT}`;
    g.fillText('Silence, please. Tests in progress.', 512, 196);
  });


export const doorSign = () =>
  paint('door-sign', 512, 128, (g) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#c4141d';
    g.fillRect(0, 0, 512, 12);
    g.fillStyle = '#12233d';
    g.font = `800 62px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('SPEAKING TEST', 256, 70);
  });

export const boothSign = () =>
  paint('booth-sign', 1024, 256, (g) => {
    g.fillStyle = '#c4141d';
    g.fillRect(0, 0, 1024, 256);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 6;
    g.strokeRect(10, 10, 1004, 236);
    g.fillStyle = '#ffffff';
    g.font = `800 92px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('SPEAKING  ROOM', 460, 134);
    // arrow
    g.save();
    g.translate(880, 128);
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(-60, -34); g.lineTo(30, -34); g.lineTo(30, -58); g.lineTo(80, 0); g.lineTo(30, 58); g.lineTo(30, 34); g.lineTo(-60, 34); g.closePath(); g.fill();
    g.restore();
  });
