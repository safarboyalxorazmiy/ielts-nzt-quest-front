/** The kiosk's window: how old the visitor is, and then the packets and lighters on the shelf, to pick from. */
import { useEffect } from 'react';
import { type LighterKind, LIGHTERS } from '../three/Lighter';
import { BRANDS, packLink } from '../three/packs';
import { PACK, som, useShop } from '../three/shop';

/** The order on the shelf. */
const SHELF = [6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5];
const have = (p: { brand: number; left: number; spare: { brand: number; left: number }[] }, i: number) => [p, ...p.spare].reduce((n, q) => n + (q.brand === i ? q.left : 0), 0);
function Drawing({ l }: { l: LighterKind }) {
  const id = `lt-${l.kind}`;
  return (
    <svg viewBox="0 0 60 104" width="44" height="76" aria-hidden>
      <defs><linearGradient id={id}><stop offset="0" stopColor="#000" stopOpacity=".32" /><stop offset=".22" stopColor="#fff" stopOpacity=".5" /><stop offset=".42" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".34" /></linearGradient></defs>
      {l.flip ? (
        <><rect x="8" y="10" width="44" height="86" rx="4" fill={l.colour} /><rect x="8" y="10" width="44" height="86" rx="4" fill={`url(#${id})`} /><path d="M8 42h44" stroke="#6f7378" strokeWidth="1.6" /><rect x="5" y="36" width="4" height="13" rx="1.5" fill="#85898e" /></>
      ) : (
        <><path d="M19 8h17v17H19z" fill="#b9bdc2" /><path d="M19 8h17v17H19z" fill={`url(#${id})`} /><circle cx="41" cy="14" r="6.5" fill="#4a4d52" /><circle cx="41" cy="14" r="2.4" fill="#a5a9ae" /><path d="M36 21h13l-2 5H36z" fill="#1d1e21" /><rect x="15" y="25" width="31" height="73" rx="8" fill={l.colour} /><rect x="15" y="25" width="31" height="73" rx="8" fill={`url(#${id})`} /><rect x="15" y="25" width="31" height="4" fill="#9a9ea3" /></>
      )}
    </svg>
  );
}

export function KioskCard() {
  const pocket = useShop(), { kiosk, answer, buyPack, buyLighter, lighter, close } = pocket;
  useEffect(() => {
    if (!kiosk) return;
    const key = (e: KeyboardEvent) => { if (e.code === 'Escape') close(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [kiosk, close]);
  if (!kiosk) return null;
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Kiosk" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <section className={kiosk === 'sell' ? 'card kiosk wide' : 'card kiosk'} key={kiosk}>
        {kiosk === 'age' ? (
          <>
            <h2>“Are you 18 or over?”</h2>
            <p className="quiet">The kiosk sells cigarettes to adults only.</p>
            <button className="primary" autoFocus onClick={() => answer(true)}>Yes, I am 18 or over</button>
            <button className="plain" onClick={() => answer(false)}>No</button>
          </>
        ) : (
          <>
            <h2>Choose a packet and a lighter</h2>
            <p className="quiet small">{PACK} cigarettes in each. Your pocket money has no limit.</p>
            <ul className="packs">
              {SHELF.map((i) => { const b = BRANDS[i], n = have(pocket, i); return (
                <li key={b.name}>
                  <button onClick={() => buyPack(i)} autoFocus={i === SHELF[0]} aria-label={`${b.name} ${b.kind}, ${som(b.price)}${n ? `, you have ${n} cigarettes` : ''}`}>
                    <span className="pack3d" aria-hidden>
                      <i className="f" style={{ backgroundImage: `url(${packLink(i, 'front')})` }} /><i className="s" style={{ backgroundImage: `url(${packLink(i, 'side')})` }} /><i className="t" style={{ backgroundImage: `url(${packLink(i, 'top')})` }} />
                    </span>
                    <b>{b.name}</b><small>{som(b.price)}</small>{n > 0 && <em>{n} in your pocket</em>}
                  </button>
                </li>
              ); })}
            </ul>
            <ul className="packs lighters">
              {LIGHTERS.map((l, i) => (
                <li key={i}>
                  <button onClick={() => buyLighter(i)} aria-pressed={lighter === i} aria-label={`${l.name} lighter, ${l.kind}, ${som(l.price)}${lighter === i ? ', in your pocket' : ''}`}>
                    <Drawing l={l} /><b>{l.name} <span>{l.kind}</span></b><small>{som(l.price)}</small>{lighter === i && <em>In your pocket</em>}
                  </button>
                </li>
              ))}
            </ul>
            <p className="quiet small">Smoking kills. In the game it costs you energy.</p>
            <button className="primary done" onClick={close}>Done</button>
          </>
        )}
      </section>
    </div>
  );
}
