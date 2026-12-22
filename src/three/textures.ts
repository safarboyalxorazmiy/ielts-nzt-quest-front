/** Everything written or patterned in the room is painted here, so there are no image files to licence or download. */
import type { Brand } from './snacks';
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

/** The snack machine's wrappers: each brand in its own colours, painted here (no logo files are shipped). */
/** What is printed on each packet, drawn at 256 x 384 and painted twice as fine. */
export const snackWrapper = (brand: Brand) => {
  const SCRIPT = '"Snell Roundhand", "Brush Script MT", "Segoe Script", cursive';
  const map = paint(`snack:${brand}`, 768, 1152, (g) => {
    g.scale(3, 3);
    let seed = brand.length * 77 + 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const fill = (...stops: string[]) => { const f = g.createLinearGradient(0, 0, 0, 384); stops.forEach((c, i) => f.addColorStop(i / Math.max(1, stops.length - 1), c)); g.fillStyle = f; g.fillRect(0, 0, 256, 384); };
    const glow = (x: number, y: number, r: number, color: string) => { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, color); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); };
    const word = (s: string, y: number, px: number, color: string, o: { font?: string; tilt?: number; edge?: string; max?: number; x?: number; shade?: boolean; wide?: number } = {}) => {
      g.save(); g.translate(o.x ?? 128, y); g.rotate(o.tilt ?? 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = o.font ? o.font.replace('PX', `${px}px`) : `900 ${px}px ${FONT}`;
      if (o.shade) { g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 9; g.shadowOffsetX = 4; g.shadowOffsetY = 6; }
      if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = o.wide ?? px / 6; g.lineJoin = 'round'; g.strokeText(s, 0, 0, o.max ?? 236); g.shadowColor = 'transparent'; }
      g.fillStyle = color; g.fillText(s, 0, 0, o.max ?? 236); g.restore();
    };
    const small = (s: string, y: number, color = 'rgba(255,255,255,.9)', px = 9, x = 128) => word(s, y, px, color, { font: `600 PX Arial, sans-serif`, x });
    const oval = (x: number, y: number, a: number, b: number, color: string | CanvasGradient, tilt = 0) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, a, b, tilt, 0, 7); g.fill(); };
    const cast = (on = true) => { g.shadowColor = on ? 'rgba(60,20,0,.5)' : 'transparent'; g.shadowBlur = on ? 10 : 0; g.shadowOffsetY = on ? 6 : 0; };
    /** A potato crisp: bent, blistered, browned at the rim. */
    const crisp = (x: number, y: number, r: number, tilt: number) => {
      g.save(); g.translate(x, y); g.rotate(tilt); cast();
      const f = g.createLinearGradient(-r, -r * 0.6, r, r * 0.6); f.addColorStop(0, '#fff0b0'); f.addColorStop(0.45, '#f6d36b'); f.addColorStop(0.7, '#e5b041'); f.addColorStop(1, '#f9dd84');
      g.fillStyle = f; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 6.283, q = r * (1 + 0.035 * Math.sin(a * 5 + x) + 0.02 * Math.sin(a * 9)); g.lineTo(Math.cos(a) * q, Math.sin(a) * q * 0.66); } g.closePath(); g.fill(); cast(false);
      g.strokeStyle = 'rgba(176,112,24,.65)'; g.lineWidth = 1.6; g.stroke(); g.clip();
      for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * r; oval(Math.cos(a) * d, Math.sin(a) * d * 0.66, 0.8 + rnd() * 2.6, 0.6 + rnd() * 1.6, rnd() > 0.5 ? 'rgba(255,250,215,.55)' : 'rgba(180,116,30,.3)', rnd()); }
      g.restore();
    };
    const tortilla = (x: number, y: number, r: number, tilt: number) => {
      g.save(); g.translate(x, y); g.rotate(tilt); cast();
      const f = g.createLinearGradient(-r, -r, r, r); f.addColorStop(0, '#ffc04a'); f.addColorStop(0.5, '#ee8a1c'); f.addColorStop(1, '#c95a0c'); g.fillStyle = f;
      g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r * 0.62, -r * 0.1, r, r * 0.72); g.quadraticCurveTo(0, r * 0.56, -r, r * 0.72); g.quadraticCurveTo(-r * 0.5, -r * 0.1, 0, -r); g.fill(); cast(false); g.clip();
      for (let i = 0; i < 110; i++) oval((rnd() - 0.5) * r * 2, (rnd() - 0.5) * r * 2, 0.5 + rnd() * 1.7, 0.5 + rnd() * 1.4, rnd() > 0.6 ? 'rgba(190,40,8,.65)' : 'rgba(255,214,110,.5)');
      g.restore();
    };
    /** The packet's own light and creases, so that it does not look like a flat print. */
    const foil = (crimp: boolean) => {
      for (let i = 0; i < 16; i++) { const top = i % 2, x = 10 + rnd() * 236, l = 26 + rnd() * 60, dx = (rnd() - 0.5) * 30, y = top ? 14 : 370, e = top ? y + l : y - l; const f = g.createLinearGradient(0, y, 0, e); f.addColorStop(0, i % 3 ? 'rgba(255,255,255,.34)' : 'rgba(0,0,0,.3)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + 3, y); g.lineTo(x + dx, e); g.fill(); }
      const e = g.createLinearGradient(0, 0, 256, 0); e.addColorStop(0, 'rgba(0,0,0,.42)'); e.addColorStop(0.13, 'rgba(0,0,0,0)'); e.addColorStop(0.24, 'rgba(255,255,255,.2)'); e.addColorStop(0.34, 'rgba(255,255,255,0)'); e.addColorStop(0.86, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = e; g.fillRect(0, 0, 256, 384);
      if (crimp) for (const y of [0, 368]) { g.fillStyle = 'rgba(235,238,242,.45)'; g.fillRect(0, y, 256, 16); for (let x = 0; x < 256; x += 4) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, y, 1.6, 16); } }
    };
    /** Beads of water on a cold can. */
    const cold = () => { for (let i = 0; i < 240; i++) { const x = rnd() * 256, y = rnd() * 384, r = 0.5 + rnd() ** 3 * 2.6; oval(x, y + r * 0.35, r, r * 1.1, 'rgba(0,0,0,.18)'); oval(x, y, r, r, 'rgba(255,255,255,.16)'); oval(x - r * 0.3, y - r * 0.35, r * 0.35, r * 0.35, 'rgba(255,255,255,.8)'); } };
    const sideways = (draw: () => void) => { g.save(); g.translate(128, 192); g.rotate(-Math.PI / 2); draw(); g.restore(); };
    const line = (s: string, x: number, y: number, font: string, color: string, max: number) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font; g.fillStyle = color; g.fillText(s, x, y, max); };
    switch (brand) {
      case 'Lay’s': {
        fill('#ffe14f', '#fdc910', '#f2a900'); glow(128, 120, 150, 'rgba(255,250,200,.85)');
        const sun = g.createRadialGradient(118, 96, 8, 128, 122, 92); sun.addColorStop(0, '#fff7b8'); sun.addColorStop(0.7, '#ffd21f'); sun.addColorStop(1, '#f5a800'); cast(); oval(128, 118, 84, 78, sun); cast(false);
        g.save(); g.translate(128, 124); g.rotate(-0.1); cast(); const r = g.createLinearGradient(0, -36, 0, 40); r.addColorStop(0, '#f03038'); r.addColorStop(1, '#a80f18'); g.fillStyle = r; g.beginPath(); g.moveTo(-116, 6); g.bezierCurveTo(-80, -48, 60, -50, 116, -18); g.bezierCurveTo(96, 34, -50, 52, -116, 6); g.fill(); cast(false); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.stroke(); g.restore();
        word('Lay’s', 122, 66, '#fff', { font: 'italic 900 PX Georgia, serif', tilt: -0.1, shade: true, max: 170 });
        word('CLASSIC', 214, 25, '#a3151d'); small('POTATO CHIPS', 234, '#7c1a12', 11);
        ([[70, 292, 40, 0.5], [190, 288, 42, -0.5], [96, 330, 42, -0.15], [168, 332, 40, 0.3], [130, 292, 46, 0.05]] as [number, number, number, number][]).forEach((c) => crisp(...c)); small('NET WT 40 g', 360, '#6b3b00', 9); foil(true); break;
      }
      case 'Doritos': {
        fill('#d4151b', '#a50d12', '#2a0505'); glow(128, 270, 150, 'rgba(255,120,20,.75)');
        for (let i = 0; i < 26; i++) { g.save(); g.translate(128, 276); g.rotate((i / 26) * 6.283); g.fillStyle = 'rgba(255,170,40,.1)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(230, -9); g.lineTo(230, 9); g.fill(); g.restore(); }
        g.save(); g.translate(128, 112); g.rotate(-0.06); cast(); g.fillStyle = '#101010'; g.beginPath(); g.moveTo(-116, 30); g.lineTo(-92, -34); g.lineTo(118, -30); g.lineTo(100, 34); g.fill(); cast(false); g.strokeStyle = '#ff8a14'; g.lineWidth = 3; g.stroke(); g.restore();
        word('Doritos', 112, 58, '#fff', { edge: '#d4151b', tilt: -0.06, max: 190, font: `italic 900 PX ${FONT}` }); word('NACHO CHEESE', 172, 24, '#ffc72c', { shade: true }); small('FLAVOURED TORTILLA CHIPS', 191, '#ffe9c0', 9);
        ([[74, 268, 44, -0.3], [186, 262, 44, 0.5], [92, 326, 40, 0.8], [172, 328, 42, -0.4], [130, 286, 52, 0.08]] as [number, number, number, number][]).forEach((c) => tortilla(...c)); small('NET WT 44 g', 360, '#fff', 9); foil(true); break;
      }
      case 'Snickers': fill('#4a2412', '#6a371d', '#3a1a0c'); sideways(() => {
        g.save(); cast(); g.fillStyle = '#c8102e'; g.beginPath(); g.moveTo(-160, -56); g.lineTo(170, -56); g.lineTo(160, 56); g.lineTo(-170, 56); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-155, -49); g.lineTo(162, -49); g.lineTo(153, 49); g.lineTo(-163, 49); g.fill(); cast(false); g.restore();
        line('SNICKERS', 0, 3, `italic 900 74px ${FONT}`, '#0a3f94', 296); line('PEANUTS · CARAMEL · NOUGAT · MILK CHOCOLATE', 0, 76, '700 10px Arial', '#f1d9b8', 300); line('50 g', 146, -76, '700 11px Arial', '#f1d9b8', 60); }); foil(true); break;
      case 'KitKat': fill('#e8141d', '#d10f18', '#a50a12'); sideways(() => {
        cast(); g.save(); g.rotate(-0.05); oval(0, -4, 150, 74, '#fff'); cast(false); oval(0, -4, 143, 67, '#e3131b'); oval(0, -4, 137, 61, '#fff'); g.restore();
        g.save(); g.rotate(-0.05); line('KitKat', 0, 0, `italic 900 88px ${FONT}`, '#dc0f18', 236); g.restore(); line('4 FINGER WAFER IN MILK CHOCOLATE', 0, 92, '700 11px Arial', '#ffe3da', 280); line('41.5 g', 146, -92, '700 11px Arial', '#ffe3da', 60); }); foil(true); break;
      case 'Oreo': {
        fill('#1a7fe0', '#0d5bb8', '#07367c'); glow(128, 250, 150, 'rgba(150,215,255,.6)');
        word('OREO', 94, 84, '#fff', { edge: '#07255c', wide: 15, shade: true, max: 208 }); small('CHOCOLATE SANDWICH COOKIES', 144, '#fff', 10);
        const cookie = (x: number, y: number, r: number) => {
          cast(); oval(x, y + r * 0.2, r, r * 0.94, '#17100d'); cast(false); oval(x, y + r * 0.13, r * 0.96, r * 0.92, '#f7f3ea'); const f = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r); f.addColorStop(0, '#5b463b'); f.addColorStop(0.6, '#33241d'); f.addColorStop(1, '#1b120e'); oval(x, y, r, r * 0.94, f);
          g.strokeStyle = 'rgba(12,7,5,.75)'; g.lineWidth = r * 0.05; for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.81); g.lineTo(x + Math.cos(a) * r * 0.96, y + Math.sin(a) * r * 0.9); g.stroke(); }
          g.beginPath(); g.ellipse(x, y, r * 0.52, r * 0.3, 0, 0, 7); g.stroke(); g.strokeStyle = 'rgba(130,105,90,.5)'; g.lineWidth = r * 0.02; g.beginPath(); g.ellipse(x, y + 1.4, r * 0.52, r * 0.3, 0, 0, 7); g.stroke(); word('OREO', y + 1, r * 0.36, '#120b08', { x }); word('OREO', y - 0.3, r * 0.36, 'rgba(110,86,72,.8)', { x });
          for (let i = 0; i < 12; i++) { const a = i * 0.5236; oval(x + Math.cos(a) * r * 0.68, y + Math.sin(a) * r * 0.62, r * 0.05, r * 0.05, 'rgba(12,7,5,.8)'); } };
        cookie(188, 222, 44); cookie(108, 272, 74); small('NET WT 36.8 g', 362, '#fff', 9); foil(true); break;
      }
      case 'Pringles': fill('#e3202a', '#d0141e', '#9d0b13'); glow(128, 120, 110, 'rgba(255,120,90,.6)');
        cast(); oval(128, 112, 47, 50, '#fbe3b6'); cast(false); g.fillStyle = '#3f1f10'; g.beginPath(); g.moveTo(128, 122); g.bezierCurveTo(110, 108, 84, 116, 76, 136); g.bezierCurveTo(96, 146, 118, 142, 128, 129); g.bezierCurveTo(138, 142, 160, 146, 180, 136); g.bezierCurveTo(172, 116, 146, 108, 128, 122); g.fill();
        g.strokeStyle = '#3f1f10'; g.lineWidth = 5; g.beginPath(); g.arc(128, 100, 42, Math.PI * 1.13, Math.PI * 1.87); g.stroke(); oval(112, 101, 4, 6, '#1a0f0a'); oval(144, 101, 4, 6, '#1a0f0a'); g.fillStyle = '#e3202a'; g.beginPath(); g.moveTo(128, 162); g.lineTo(100, 150); g.lineTo(100, 176); g.lineTo(128, 164); g.lineTo(156, 176); g.lineTo(156, 150); g.fill(); g.strokeStyle = '#ffd93b'; g.lineWidth = 2; g.stroke();
        word('Pringles', 214, 56, '#ffe14a', { max: 158, edge: '#5e060b', shade: true, font: 'italic 900 PX Georgia, serif' }); word('ORIGINAL', 256, 22, '#fff'); crisp(100, 310, 34, 0.3); crisp(154, 316, 34, -0.4); crisp(128, 300, 38, 0); small('NET WT 40 g', 356, '#fff', 9); break;
      case 'Coca-Cola': { const f = g.createLinearGradient(0, 0, 0, 384); f.addColorStop(0, '#d50008'); f.addColorStop(0.5, '#f4000c'); f.addColorStop(1, '#b80006'); g.fillStyle = f; g.fillRect(0, 0, 256, 384);
        g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-10, 276); g.bezierCurveTo(70, 206, 160, 330, 266, 246); g.lineTo(266, 262); g.bezierCurveTo(160, 352, 70, 232, -10, 296); g.fill(); g.fillStyle = 'rgba(190,196,204,.75)'; g.beginPath(); g.moveTo(-10, 300); g.bezierCurveTo(70, 238, 160, 356, 266, 268); g.lineTo(266, 272); g.bezierCurveTo(160, 364, 70, 246, -10, 306); g.fill();
        word('Coca-Cola', 158, 84, '#fff', { max: 172, font: `900 PX ${SCRIPT}`, tilt: -0.1 }); word('ORIGINAL TASTE', 204, 12, '#fff', { max: 120 }); small('330 ml', 350, '#fff', 11); cold(); break; }
      case 'Fanta': fill('#ffa21a', '#ff8200', '#e85f00'); glow(128, 280, 130, 'rgba(255,230,120,.7)');
        for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 0.8; g.beginPath(); g.arc(rnd() * 256, 200 + rnd() * 180, 1 + rnd() * 4, 0, 7); g.stroke(); }
        g.save(); g.translate(128, 142); g.rotate(-0.12); cast(); g.fillStyle = '#0a2f86'; g.beginPath(); g.moveTo(-84, 30); g.bezierCurveTo(-98, -44, -20, -62, 40, -54); g.bezierCurveTo(104, -44, 98, 36, 40, 48); g.bezierCurveTo(-10, 58, -72, 60, -84, 30); g.fill(); cast(false); g.restore();
        word('Fanta', 142, 72, '#fff', { max: 146, tilt: -0.12, edge: '#061c55', wide: 6 }); word('ORANGE', 206, 17, '#0a2f86');
        ([[94, 290, 42], [166, 298, 38]] as const).forEach(([x, y, r]) => { cast(); oval(x, y, r, r, '#f07800'); cast(false); oval(x, y, r * 0.92, r * 0.92, '#fff0cf'); for (let i = 0; i < 10; i++) { const a = i * 0.6283; g.fillStyle = i % 2 ? '#ffa229' : '#ff9410'; g.beginPath(); g.moveTo(x + Math.cos(a) * 3, y + Math.sin(a) * 3); g.arc(x, y, r * 0.86, a - 0.27, a + 0.27); g.fill(); } }); small('330 ml', 356, '#fff', 11); cold(); break;
    }
  });
  map.wrapS = RepeatWrapping;
  return map;
};
export const vendingSign = () => paint('vending:sign', 1024, 184, (g) => {
  g.fillStyle = '#c4141d'; g.fillRect(0, 0, 1024, 184);
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = `900 96px ${FONT}`; g.fillText('SNACKS', 44, 98);
  g.textAlign = 'right'; g.font = `700 40px ${FONT}`; g.fillText('FREE', 984, 100, 380);
});
export const vendingPanel = () => paint('vending:panel', 200, 500, (g) => {
  g.fillStyle = '#24272b'; g.fillRect(0, 0, 200, 500);
  g.fillStyle = '#0d1a14'; g.fillRect(18, 18, 164, 84);
  g.fillStyle = '#7fd99a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 30px ${FONT}`; g.fillText('CHOOSE', 100, 46); g.fillText('A SNACK', 100, 78);
  g.font = `700 28px ${FONT}`;
  '123456789C0E'.split('').forEach((k, i) => { const x = 22 + (i % 3) * 54, y = 126 + Math.floor(i / 3) * 54; g.fillStyle = '#c9cdd2'; g.beginPath(); g.roundRect(x, y, 48, 46, 7); g.fill(); g.fillStyle = '#15181d'; g.fillText(k, x + 24, y + 24); });
  g.fillStyle = '#111'; g.beginPath(); g.roundRect(30, 368, 140, 104, 10); g.fill();
  g.strokeStyle = '#7fd99a'; g.lineWidth = 5; [16, 30, 44].forEach((r) => { g.beginPath(); g.arc(78, 420, r, -0.8, 0.8); g.stroke(); });
});

export const coffeeScreen = () => paint('coffee:screen', 480, 260, (g) => {
  g.fillStyle = '#0f1114'; g.fillRect(0, 0, 480, 260);
  g.strokeStyle = '#f3e6d3'; g.fillStyle = '#f3e6d3'; g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath(); g.roundRect(70, 112, 104, 82, [6, 6, 34, 34]); g.fill(); g.beginPath(); g.arc(178, 144, 22, -1.3, 1.3); g.stroke();
  g.lineWidth = 6; [96, 122, 148].forEach((x) => { g.beginPath(); g.moveTo(x, 94); g.bezierCurveTo(x - 12, 80, x + 12, 68, x, 52); g.stroke(); });
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `700 58px ${FONT}`; g.fillText('COFFEE', 236, 112); g.fillStyle = '#c99b6a'; g.font = `700 34px ${FONT}`; g.fillText('PRESS E', 238, 166);
});

export const cafeSign = () => paint('cafe:sign', 720, 192, (g) => {
  g.fillStyle = '#17181a'; g.fillRect(0, 0, 720, 192);
  g.fillStyle = '#f3e6d3'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 88px ${FONT}`; g.fillText('Café · Garden', 360, 100, 660);
});

export const wayOutSign = () => paint('hall:out', 1360, 192, (g) => {
  g.fillStyle = '#17181a'; g.fillRect(0, 0, 1360, 192);
  g.fillStyle = '#f3e6d3'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 88px ${FONT}`; g.fillText('Lifts · Stairs · Way out', 680, 100, 1280);
});
