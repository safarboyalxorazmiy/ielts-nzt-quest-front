/** The whole city, opened with M: drag it, zoom it, pick a place on it or from the list, and be shown the way there or go there by taxi. */
import { type PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BOATS } from '../three/helm';
import { headFor, pinAt, taxi, toggleMap, useMap, wayFrom } from '../three/journey';
import { loose, SUPERCARS } from '../three/layout';
import { type Group, GROUP_NAMES, lengthOf, type Sight, SIGHTS } from '../three/places';
import { abroad } from '../three/pose';
import { fetchLogos, logoOf, PILL, sheetUrl, spread, symbolOf, tile } from './logos';
import { arrow, drawLand, drawWay, TINT, type To } from './mapDrawing';

const GROUPS = Object.keys(GROUP_NAMES) as Group[], far = (d: number) => (d < 1000 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1)} km`);
const LEAST = 0.12, MOST = 6, START = 1.5;   // pixels to a metre
/** How large the tiles are at that scale. */
const sizeAt = (k: number) => Math.min(46, Math.max(16, 33 * k ** 0.45));
const Mark = ({ s }: { s: Sight }) => { const n = logoOf(s); if (s.group === 'center') return <svg className="mark pill" viewBox="-4 -4 56 56" aria-hidden="true"><g transform="rotate(-45 24 24)">{PILL.map(([d, c]) => <path key={c} d={d} fill={c} />)}</g></svg>; return n < 0 ? <svg className="mark" viewBox="-3 -3 30 30" style={{ background: TINT[s.group] }} aria-hidden="true"><path d={symbolOf(s)} /></svg> : <span className="mark" style={{ backgroundImage: `url(${sheetUrl()})`, backgroundPosition: `${(n / 9) * 100}% 0` }} />; };
export function BigMap() { return useMap((s) => s.open) ? <Open /> : null; }

function Open() {
  const canvas = useRef<HTMLCanvasElement>(null), target = useMap((s) => s.target);
  const [group, setGroup] = useState<Group | null>(null), [picked, pick] = useState<Sight | null>(target), [over, setOver] = useState<Sight | null>(null), [wide, setWide] = useState(false);
  const view = useRef({ x: abroad.x, z: abroad.z, k: START }), drag = useRef(new Map<number, { x: number; y: number }>()), moved = useRef(0), spots = useRef<{ s: Sight; x: number; y: number; size: number }[]>([]);
  const list = useMemo(() => SIGHTS.filter((s) => !group || s.group === group).map((s) => ({ s, d: Math.hypot(s.x - abroad.x, s.z - abroad.z) })).sort((a, b) => a.d - b.d), [group]);
  const way = useMemo(() => (picked ? wayFrom(picked) : []), [picked]);
  const at = useCallback((e: { clientX: number; clientY: number }) => { const r = canvas.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; }, []);
  const draw = useCallback(() => {
    const c = canvas.current, g = c?.getContext('2d'); if (!c || !g) return;
    const r = c.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1); if (c.width !== Math.round(r.width * dpr) || c.height !== Math.round(r.height * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); const { x: cx, z: cz, k } = view.current, to: To = (x, z) => [r.width / 2 + (x - cx) * k, r.height / 2 + (z - cz) * k], hw = r.width / 2 / k, hh = r.height / 2 / k;
    g.fillStyle = '#20242b'; g.fillRect(0, 0, r.width, r.height); drawLand(g, to, k, { x0: cx - hw, x1: cx + hw, z0: cz - hh, z1: cz + hh }); drawWay(g, to, way, 5);
    g.fillStyle = '#e9ebee'; for (const v of [...SUPERCARS.filter(loose), ...BOATS]) { const [x, y] = to(v.x, v.z); g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    const size = sizeAt(k), here = to(abroad.x, abroad.z);
    const pins = [...(picked ? [picked] : []), ...list.map((l) => l.s).filter((s) => s.id !== picked?.id)].map((s) => { const [x, y] = to(s.x, s.z); return { s, x, y, ax: x, ay: y, size: s === picked || s === over ? size * 1.18 : s.group === 'center' ? size * 1.1 : size }; })
      .filter((p) => p.x > -60 && p.y > -60 && p.x < r.width + 60 && p.y < r.height + 60);
    // the visitor's own arrow stays clear
    spread([{ x: here[0], y: here[1], size: 20, fixed: true }, ...pins]); spots.current = pins;
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 1.5; for (const p of pins) if (Math.hypot(p.x - p.ax, p.y - p.ay) > p.size * 0.6) { g.beginPath(); g.moveTo(p.ax, p.ay); g.lineTo(p.x, p.y); g.stroke(); g.beginPath(); g.arc(p.ax, p.ay, 2.5, 0, 7); g.fill(); }
    for (const p of [...pins].reverse()) tile(g, p.s, p.x, p.y, p.size, p.s === picked);
    // names, the picked one's first; one that would lie over another or over a tile is left out
    g.textBaseline = 'middle'; const taken = [...pins, { x: here[0], y: here[1], size: 22 }].map((p) => [p.x - p.size / 2, p.y - p.size / 2, p.x + p.size / 2, p.y + p.size / 2]), rank = (s: Sight) => (s === picked || s === over ? 0 : s.group === 'center' ? 1 : 2);
    for (const p of [...pins].sort((a, b) => rank(a.s) - rank(b.s))) {
      const n = rank(p.s); if (n === 2 && k < 0.8) continue;
      g.font = `${n < 2 ? 700 : 600} ${n < 2 ? 15 : 14}px system-ui, sans-serif`; const w = g.measureText(p.s.name).width, off = p.size / 2 + 7;
      const free = [[p.x + off, p.y], [p.x - off - w, p.y], [p.x - w / 2, p.y + off + 4], [p.x - w / 2, p.y - off - 4]].find(([x, y]) => !taken.some((o) => x - 2 < o[2] && x + w + 2 > o[0] && y - 9 < o[3] && y + 9 > o[1])) ?? (n ? null : [p.x + off, p.y]);
      if (!free) continue; const [x, y] = free; taken.push([x - 2, y - 9, x + w + 2, y + 9]);
      g.lineWidth = 4; g.strokeStyle = 'rgba(16,20,26,.9)'; g.lineJoin = 'round'; g.strokeText(p.s.name, x, y); g.fillStyle = '#fff'; g.fillText(p.s.name, x, y);
    }
    arrow(g, ...to(abroad.x, abroad.z), abroad.yaw, 1.9);
  }, [list, picked, over, way]);
  useEffect(() => { draw(); fetchLogos(draw); const o = new ResizeObserver(draw); o.observe(canvas.current!); return () => o.disconnect(); }, [draw]);
  const zoom = useCallback((by: number, x: number, y: number, w: number, h: number) => { const v = view.current, k = Math.min(MOST, Math.max(LEAST, v.k * by)); v.x += (x - w / 2) * (1 / v.k - 1 / k); v.z += (y - h / 2) * (1 / v.k - 1 / k); v.k = k; draw(); }, [draw]);
  useEffect(() => { const c = canvas.current!, wheel = (e: WheelEvent) => { e.preventDefault(); const p = at(e); zoom(Math.exp(-e.deltaY * 0.0016), p.x, p.y, p.w, p.h); }; c.addEventListener('wheel', wheel, { passive: false }); return () => c.removeEventListener('wheel', wheel); }, [zoom, at]);
  const under = (p: { x: number; y: number }) => { let best: Sight | null = null, d = 1; for (const q of spots.current) { const e = Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y)) / (q.size / 2 + 4); if (e < d) { d = e; best = q.s; } } return best; };
  const move = (e: PointerEvent) => {
    const p = at(e), was = drag.current.get(e.pointerId); if (!was) { setOver(under(p)); return; }
    const other = [...drag.current].find(([id]) => id !== e.pointerId)?.[1], v = view.current;
    if (other) zoom(Math.hypot(p.x - other.x, p.y - other.y) / Math.max(1, Math.hypot(was.x - other.x, was.y - other.y)), (p.x + other.x) / 2, (p.y + other.y) / 2, p.w, p.h);
    else { v.x -= (p.x - was.x) / v.k; v.z -= (p.y - was.y) / v.k; draw(); }
    moved.current += Math.hypot(p.x - was.x, p.y - was.y); drag.current.set(e.pointerId, p);
  };
  const up = (e: PointerEvent) => {
    if (!drag.current.delete(e.pointerId) || moved.current > 6 || e.type === 'pointercancel') return;
    const p = at(e), v = view.current; pick(under(p) ?? pinAt(v.x + (p.x - p.w / 2) / v.k, v.z + (p.y - p.h / 2) / v.k));
  };
  const choose = (s: Sight) => { pick(s); view.current = { x: s.x, z: s.z, k: Math.max(START, view.current.k) }; };
  const middle = (by: number) => { const r = canvas.current!.getBoundingClientRect(); zoom(by, r.width / 2, r.height / 2, r.width, r.height); };
  return (
    <div className={wide ? 'bigmap wide' : 'bigmap'} role="dialog" aria-modal="true" aria-label="City map">
      <canvas ref={canvas} className={over ? 'on' : ''} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); if (!drag.current.size) moved.current = 0; drag.current.set(e.pointerId, at(e)); }} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => setOver(null)} />
      <aside>
        <header><h2>City map</h2></header>
        <div className="kinds" role="group" aria-label="Show">
          <button aria-pressed={!group} onClick={() => setGroup(null)}>All</button>
          {GROUPS.map((g) => <button key={g} aria-pressed={group === g} onClick={() => setGroup(group === g ? null : g)}><i style={{ background: TINT[g] }} />{GROUP_NAMES[g]}</button>)}
        </div>
        {picked && (
          <section className="picked" aria-live="polite">
            <Mark s={picked} /><b>{picked.name}</b><p>{picked.what} · {far(lengthOf(way))}</p>
            <button className="primary" onClick={() => taxi(picked)}>Go there by taxi</button>
            <div>{target?.id === picked.id && target.x === picked.x ? <button className="plain" onClick={() => headFor(null)}>Stop showing the way</button> : <button className="plain" onClick={() => headFor(picked)}>Show me the way</button>}</div>
          </section>
        )}
        <ul>{list.map(({ s, d }) => <li key={s.id}><button aria-pressed={picked === s} onClick={() => choose(s)}><Mark s={s} /><span><b>{s.name}</b><small>{s.what}</small></span><em>{far(d)}</em></button></li>)}</ul>
      </aside>
      <nav><button className="shut list" aria-pressed={!wide} onClick={() => setWide(!wide)}>{wide ? 'Show list' : 'Hide list'}</button><button aria-label="Zoom in" onClick={() => middle(1.5)}>+</button><button aria-label="Zoom out" onClick={() => middle(1 / 1.5)}>−</button><button className="shut" onClick={() => toggleMap(false)}>Close</button></nav>
    </div>
  );
}
