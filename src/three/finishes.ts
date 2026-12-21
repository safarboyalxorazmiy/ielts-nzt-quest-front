/** The restrooms' finishes: stone, terrazzo, walnut, black metal, white ceramic and warm light. Everything is painted here
 *  and shared, so the whole suite of rooms draws with a handful of materials. Textures repeat by the metre: `slab` gives a
 *  box whose pattern keeps its real size on every face. */
import { AdditiveBlending, BoxGeometry, CanvasTexture, MeshBasicMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three';

/** The same speckles every time: a small seeded generator. */
function seeded(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D, rnd: () => number) => void, repeat = true): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!, seeded(w * 31 + h * 7 + 11));
  const t = new CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  textures.push(t);
  return t;
}
/** Every texture painted here, so they can be sent to the graphics card before the visitor walks in. */
export const textures: CanvasTexture[] = [];

/** Large-format stone, 1.2 m square: soft clouds, a few fine veins, one hairline joint. */
const stone = (base: string, cloud: string, vein: string, joint: string) => paint(512, 512, (g, rnd) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 46; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = 40 + rnd() * 120;
    // drawn at every wrap-around, so the edges meet
    for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
      const s = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      s.addColorStop(0, cloud); s.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = s; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
  g.strokeStyle = vein; g.lineWidth = 1;
  for (let i = 0; i < 7; i++) {
    let x = rnd() * 512, y = rnd() * 200;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 9; k++) { x += (rnd() - 0.4) * 60; y += 14 + rnd() * 24; g.lineTo(x, y); }
    g.stroke();
  }
  g.strokeStyle = joint; g.lineWidth = 2; g.strokeRect(0, 0, 512, 512);
});

const terrazzo = () => paint(1024, 1024, (g, rnd) => {
  g.fillStyle = '#bdb8af'; g.fillRect(0, 0, 1024, 1024);
  const chips = ['#e9e5dc', '#8f8a82', '#6b6660', '#c9a98a', '#a5786a', '#f4f1ea', '#9da3a4'];
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * 1024, y = rnd() * 1024, r = 2 + rnd() * rnd() * 11, n = 4 + Math.floor(rnd() * 3), a0 = rnd() * 6;
    g.fillStyle = chips[Math.floor(rnd() * chips.length)];
    g.beginPath();
    for (let k = 0; k < n; k++) { const a = a0 + (k / n) * Math.PI * 2, q = r * (0.6 + rnd() * 0.5); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.closePath(); g.fill();
  }
  g.strokeStyle = 'rgba(90,86,80,.55)'; g.lineWidth = 3; g.strokeRect(0, 0, 1024, 1024);
});

const grain = (g: CanvasRenderingContext2D, rnd: () => number, x0: number, w: number, h: number) => {
  for (let i = 0; i < w * 0.9; i++) {
    const x = x0 + rnd() * w;
    g.strokeStyle = rnd() > 0.5 ? `rgba(38,20,10,${0.05 + rnd() * 0.16})` : `rgba(206,158,112,${0.04 + rnd() * 0.1})`;
    g.lineWidth = 0.6 + rnd() * 1.4;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
  }
};
const walnut = () => paint(512, 512, (g, rnd) => { g.fillStyle = '#76502f'; g.fillRect(0, 0, 512, 512); grain(g, rnd, 0, 512, 512); });
/** Upright walnut battens on black felt, twelve to 60 cm. */
const slats = () => paint(512, 256, (g, rnd) => {
  g.fillStyle = '#100e0d'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 12; i++) {
    const x = (i * 512) / 12 + 5, w = 30;
    g.fillStyle = '#7d5533'; g.fillRect(x, 0, w, 256);
    g.save(); g.beginPath(); g.rect(x, 0, w, 256); g.clip(); grain(g, rnd, x, w, 256); g.restore();
    const s = g.createLinearGradient(x, 0, x + w, 0);
    s.addColorStop(0, 'rgba(255,220,180,.2)'); s.addColorStop(0.3, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,.5)');
    g.fillStyle = s; g.fillRect(x, 0, w, 256);
  }
});
/** Oak boards laid end to end, eight to 1.2 m, each its own shade. */
const planks = () => paint(1024, 1024, (g, rnd) => {
  for (let i = 0; i < 8; i++) {
    const cut = rnd() * 1024;
    for (const [y0, y1] of [[0, cut], [cut, 1024]]) {
      const k = 0.86 + rnd() * 0.22;
      g.fillStyle = `rgb(${Math.round(176 * k)},${Math.round(138 * k)},${Math.round(98 * k)})`;
      g.fillRect(i * 128, y0, 128, y1 - y0);
      g.save(); g.beginPath(); g.rect(i * 128, y0, 128, y1 - y0); g.clip(); grain(g, rnd, i * 128, 128, 1024); g.restore();
      g.fillStyle = 'rgba(40,24,12,.55)'; g.fillRect(i * 128, y0, 128, 2);
    }
    g.fillStyle = 'rgba(40,24,12,.55)'; g.fillRect(i * 128, 0, 2, 1024);
  }
});
/** Light or shade fading out from the bottom edge upwards, and from the middle outwards. */
const fade = () => paint(4, 128, (g) => {
  const s = g.createLinearGradient(0, 128, 0, 0);
  s.addColorStop(0, '#fff'); s.addColorStop(0.35, 'rgba(255,255,255,.38)'); s.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = s; g.fillRect(0, 0, 4, 128);
}, false);
const pool = () => paint(128, 128, (g) => {
  const s = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  s.addColorStop(0, '#fff'); s.addColorStop(0.5, 'rgba(255,255,255,.55)'); s.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = s; g.fillRect(0, 0, 128, 128);
}, false);

const std = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(o);
const lamp = (color: string) => new MeshBasicMaterial({ color, toneMapped: false });
const fades = fade(), pools = pool();
const veil = (map: CanvasTexture, color: string, opacity: number, light: boolean) =>
  new MeshBasicMaterial({ map, color, opacity, transparent: true, depthWrite: false, ...(light ? { blending: AdditiveBlending } : {}) });

export const M = {
  floor: std({ map: terrazzo(), color: '#c2beb8', roughness: 0.28 }),
  paleStone: std({ map: stone('#d3ccc0', 'rgba(255,250,240,.055)', 'rgba(140,120,96,.13)', 'rgba(120,110,96,.6)'), roughness: 0.42 }),
  darkStone: std({ map: stone('#3b3e42', 'rgba(130,136,142,.05)', 'rgba(210,214,218,.16)', 'rgba(16,17,18,.9)'), roughness: 0.34 }),
  roseStone: std({ map: stone('#b58f7e', 'rgba(255,226,208,.05)', 'rgba(255,240,230,.16)', 'rgba(96,66,54,.7)'), roughness: 0.4 }),
  walnut: std({ map: walnut(), roughness: 0.46 }),
  oak: std({ map: planks(), roughness: 0.5 }),
  skirting: std({ color: '#4a4643', roughness: 0.6 }),
  slats: std({ map: slats(), roughness: 0.6 }),
  ceiling: std({ color: '#e4e0d9', roughness: 0.95, emissive: '#35322d' }),
  black: std({ color: '#17181a', roughness: 0.42, metalness: 0.55 }),
  steel: std({ color: '#b9bdc1', roughness: 0.24, metalness: 0.95 }),
  ceramic: std({ color: '#f4f3f0', roughness: 0.12 }),
  shadowed: std({ color: '#a9a9a6', roughness: 0.3 }),
  frosted: std({ color: '#cfdadb', roughness: 0.5, transparent: true, opacity: 0.62 }),
  paper: std({ color: '#fbfaf6', roughness: 0.95 }),
  amber: std({ color: '#7a3d12', roughness: 0.12, transparent: true, opacity: 0.88 }),
  fabric: std({ color: '#8d2a30', roughness: 0.95 }),
  rose: std({ color: '#b86f68', roughness: 0.95 }),
  soil: std({ color: '#2c231b', roughness: 1 }),
  warm: lamp('#ffe3b8'),
  soft: lamp('#fff3df'),
  free: lamp('#3ddc84'),
  taken: lamp('#ff3b3f'),
  glow: veil(fades, '#ffcf93', 0.5, true),
  halo: veil(pools, '#ffd9a6', 0.55, true),
  shade: veil(fades, '#000000', 0.42, false),
  contact: veil(pools, '#000000', 0.5, false),
};

const slabs = new Map<string, BoxGeometry>();
/** A box whose texture repeats every `u` across by `v` up, in metres, on every face; 0 stretches it once over each face. */
export function slab(w: number, h: number, d: number, u = 0, v = u): BoxGeometry {
  const key = [w, h, d, u, v].map((n) => n.toFixed(3)).join();
  let g = slabs.get(key);
  if (!g) {
    g = new BoxGeometry(w, h, d);
    if (u) {
      const uv = g.getAttribute('uv');
      // faces in order: +x, -x (d by h), +y, -y (w by d), +z, -z (w by h), four corners each
      const across = [d, d, w, w, w, w], up = [h, h, d, d, h, h];
      for (let i = 0; i < 24; i++) { const f = Math.floor(i / 4); uv.setXY(i, (uv.getX(i) * across[f]) / u, (uv.getY(i) * up[f]) / v); }
    }
    slabs.set(key, g);
  }
  return g;
}
