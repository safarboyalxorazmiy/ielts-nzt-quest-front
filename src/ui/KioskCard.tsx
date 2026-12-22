/** The kiosk's window: how old the visitor is, and then the packets on the shelf, to pick one from. */
import { useEffect } from 'react';
import { BRANDS, packLink } from '../three/packs';
import { PACK, som, useShop } from '../three/shop';

export function KioskCard() {
  const { kiosk, answer, buyPack, close } = useShop();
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
            <h2>Choose a packet</h2>
            <p className="quiet small">{PACK} cigarettes in each. Your pocket money has no limit.</p>
            <ul className="packs">
              {BRANDS.map((b, i) => (
                <li key={b.name}>
                  <button onClick={() => buyPack(i)} autoFocus={i === 0} aria-label={`${b.name} ${b.kind}, ${som(b.price)}`}>
                    <span className="pack3d" aria-hidden>
                      <i className="f" style={{ backgroundImage: `url(${packLink(i, 'front')})` }} /><i className="s" style={{ backgroundImage: `url(${packLink(i, 'side')})` }} /><i className="t" style={{ backgroundImage: `url(${packLink(i, 'top')})` }} />
                    </span>
                    <b>{b.name}</b><small>{b.kind} · {som(b.price)}</small>
                  </button>
                </li>
              ))}
            </ul>
            <p className="quiet small">Smoking kills. In the game it costs you energy.</p>
            <button className="plain" onClick={close}>Not now</button>
          </>
        )}
      </section>
    </div>
  );
}
