/** The whole city, opened with M: drag it, zoom it, pick a place on it or from the list, and be shown the way there or go there by taxi. */
import { type PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BOATS } from '../three/helm';
import { headFor, pinAt, taxi, toggleMap, useMap, wayFrom } from '../three/journey';
import { SUPERCARS } from '../three/layout';
import { type Group, GROUP_NAMES, lengthOf, type Sight, SIGHTS } from '../three/places';
import { abroad } from '../three/pose';
import { arrow, drawLand, drawWay, TINT, type To } from './mapDrawing';

const GROUPS = Object.keys(GROUP_NAMES) as Group[], far = (d: number) => (d < 1000 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1)} km`);
const LEAST = 0.12, MOST = 4;
export function BigMap() { return useMap((s) => s.open) ? <Open /> : null; }

function Open() {
  const canvas = useRef<HTMLCanvasElement>(null), target = useMap((s) => s.target);
  const [group, setGroup] = useState<Group | null>(null), [picked, pick] = useState<Sight | null>(target), [over, setOver] = useState<Sight | null>(null);
  const view = useRef({ x: abroad.x, z: abroad.z, k: 0.55 }), drag = useRef(new Map<number, { x: number; y: number }>()), moved = useRef(0);
  const list = useMemo(() => SIGHTS.filter((s) => !group || s.group === group).map((s) => ({ s, d: Math.hypot(s.x - abroad.x, s.z - abroad.z) })).sort((a, b) => a.d - b.d), [group]);
  const way = useMemo(() => (picked ? wayFrom(picked) : []), [picked]);
  const at = useCallback((e: { clientX: number; clientY: number }) => { const r = canvas.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; }, []);
  const draw = useCallback(() => {
    const c = canvas.current, g = c?.getContext('2d'); if (!c || !g) return;
    const r = c.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1); if (c.width !== Math.round(r.width * dpr) || c.height !== Math.round(r.height * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); const { x: cx, z: cz, k } = view.current, to: To = (x, z) => [r.width / 2 + (x - cx) * k, r.height / 2 + (z - cz) * k], hw = r.width / 2 / k, hh = r.height / 2 / k;
    g.fillStyle = '#20242b'; g.fillRect(0, 0, r.width, r.height); drawLand(g, to, k, { x0: cx - hw, x1: cx + hw, z0: cz - hh, z1: cz + hh }); drawWay(g, to, way, 5);
    g.fillStyle = '#e9ebee'; for (const v of [...SUPERCARS, ...BOATS]) { const [x, y] = to(v.x, v.z); g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    g.textBaseline = 'middle'; const names: [number, number, number, number][] = [];
    const pins = [...list.map((l) => l.s).filter((s) => s !== picked && s !== over).reverse(), ...(over && over !== picked ? [over] : []), ...(picked ? [picked] : [])];
    for (const s of pins) { const [x, y] = to(s.x, s.z), big = s === picked || s === over; g.beginPath(); g.arc(x, y, big ? 10 : s.group === 'center' ? 8 : 6, 0, 7); g.fillStyle = s === picked ? '#f3c873' : TINT[s.group]; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); }
    // names, the picked one's first; one that would lie over another is left out
    for (const s of [...pins].reverse().sort((a, b) => Number(b.group === 'center') - Number(a.group === 'center')).sort((a, b) => Number(b === picked || b === over) - Number(a === picked || a === over))) {
      const big = s === picked || s === over; if (!big && s.group !== 'center' && k < 0.8) continue;
      g.font = `${big || s.group === 'center' ? 700 : 500} 13px system-ui, sans-serif`; const [x, y] = to(s.x, s.z), w = g.measureText(s.name).width, q: [number, number, number, number] = [x + 13, y - 9, x + 17 + w, y + 9];
      if (names.some((o) => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1])) continue; names.push(q);
      g.lineWidth = 4; g.strokeStyle = 'rgba(16,20,26,.9)'; g.lineJoin = 'round'; g.strokeText(s.name, x + 14, y); g.fillStyle = '#fff'; g.fillText(s.name, x + 14, y);
    }
    arrow(g, ...to(abroad.x, abroad.z), abroad.yaw, 1.6);
  }, [list, picked, over, way]);
  useEffect(() => { draw(); const o = new ResizeObserver(draw); o.observe(canvas.current!); return () => o.disconnect(); }, [draw]);
  const zoom = useCallback((by: number, x: number, y: number, w: number, h: number) => { const v = view.current, k = Math.min(MOST, Math.max(LEAST, v.k * by)); v.x += (x - w / 2) * (1 / v.k - 1 / k); v.z += (y - h / 2) * (1 / v.k - 1 / k); v.k = k; draw(); }, [draw]);
  useEffect(() => { const c = canvas.current!, wheel = (e: WheelEvent) => { e.preventDefault(); const p = at(e); zoom(Math.exp(-e.deltaY * 0.0016), p.x, p.y, p.w, p.h); }; c.addEventListener('wheel', wheel, { passive: false }); return () => c.removeEventListener('wheel', wheel); }, [zoom, at]);
  const under = (p: { x: number; y: number; w: number; h: number }) => { const v = view.current; let best: Sight | null = null, d = 18; for (const { s } of list) { const e = Math.hypot(p.w / 2 + (s.x - v.x) * v.k - p.x, p.h / 2 + (s.z - v.z) * v.k - p.y); if (e < d) { d = e; best = s; } } return best; };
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
  const choose = (s: Sight) => { pick(s); view.current = { x: s.x, z: s.z, k: Math.max(0.9, view.current.k) }; };
  const middle = (by: number) => { const r = canvas.current!.getBoundingClientRect(); zoom(by, r.width / 2, r.height / 2, r.width, r.height); };
  return (
    <div className="bigmap" role="dialog" aria-modal="true" aria-label="City map">
      <canvas ref={canvas} className={over ? 'on' : ''} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); if (!drag.current.size) moved.current = 0; drag.current.set(e.pointerId, at(e)); }} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => setOver(null)} />
      <aside>
        <header><h2>City map</h2></header>
        <div className="kinds" role="group" aria-label="Show">
          <button aria-pressed={!group} onClick={() => setGroup(null)}>All</button>
          {GROUPS.map((g) => <button key={g} aria-pressed={group === g} onClick={() => setGroup(group === g ? null : g)}><i style={{ background: TINT[g] }} />{GROUP_NAMES[g]}</button>)}
        </div>
        {picked && (
          <section className="picked" aria-live="polite">
            <b>{picked.name}</b><p>{picked.what} · {far(lengthOf(way))}</p>
            <button className="primary" onClick={() => taxi(picked)}>Go there by taxi</button>
            <div>{target?.id === picked.id && target.x === picked.x ? <button className="plain" onClick={() => headFor(null)}>Stop showing the way</button> : <button className="plain" onClick={() => headFor(picked)}>Show me the way</button>}</div>
          </section>
        )}
        <ul>{list.map(({ s, d }) => <li key={s.id}><button aria-pressed={picked === s} onClick={() => choose(s)}><i style={{ background: TINT[s.group] }} /><span><b>{s.name}</b><small>{s.what}</small></span><em>{far(d)}</em></button></li>)}</ul>
      </aside>
      <nav><button aria-label="Zoom in" onClick={() => middle(1.5)}>+</button><button aria-label="Zoom out" onClick={() => middle(1 / 1.5)}>−</button><button className="shut" onClick={() => toggleMap(false)}>Close</button></nav>
    </div>
  );
}
