/** The counter of a shop or a business: what it offers and what each thing does, to be bought there. */
import { useEffect } from 'react';
import { som } from '../three/shop';
import { SERVICES, useDesk, useSleep } from '../three/services';

export function ServiceCard() {
  const { kind, name, word, book, buy, close } = useDesk(), asleep = useSleep((s) => s.asleep), s = kind && SERVICES[kind];
  useEffect(() => { if (!kind) return; const key = (e: KeyboardEvent) => { if (e.code === 'Escape') close(); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, [kind, close]);
  const w = word === null ? null : book[word % book.length];
  return (
    <>
      <div className={asleep ? 'turnround on' : 'turnround'} aria-hidden />
      {s && (
        <div className="modal" role="dialog" aria-modal="true" aria-label={name} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
          <section className="card service" key={w ? 'book' : 'desk'}>
            {w ? (
              <>
                <p className="quiet small">{kind === 'bank' ? 'Money words for IELTS' : 'Your IELTS word book'}</p><h2>{w[0]}</h2><p>{w[1]}</p><p className="quiet">“{w[2]}”</p>
                <button className="primary" autoFocus onClick={() => useDesk.setState({ word: word! + 1 })}>Next word</button><button className="plain" onClick={() => useDesk.setState({ word: null })}>{kind === 'bank' ? 'Put it back' : 'Close the book'}</button>
              </>
            ) : (
              <>
                <h2>{name}</h2><p className="quiet">{s.line}</p>
                <ul>{s.offers.map((o, i) => <li key={o.name}><button autoFocus={i === 0} onClick={() => buy(i)}><span><b>{o.name}</b><small>{o.does}</small></span><em>{o.price ? som(o.price) : 'Free'}</em></button></li>)}</ul>
                <button className="primary" onClick={close}>Done</button>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
