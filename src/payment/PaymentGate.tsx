/** The full mock is a Premium feature: the same plans, prices and checkout as nzt48.uk/app/premium. */
import { useCallback, useEffect, useState } from 'react';
import { api, MAIN_URL } from '../api/client';
import type { Billing, PlanName } from '../api/types';
import { useSession } from '../auth/session';
import { useRoom } from '../exam/store';
import { methods, PaymentMethodSelector, PROVIDER, type Method } from './PaymentMethodSelector';
import { PaymentStatus } from './PaymentStatus';

export function PaymentGate({ seat }: { seat: number }) {
  const close = useRoom((s) => s.closePayGate);
  const load = useSession((s) => s.load);
  const [billing, setBilling] = useState<Billing | null>(null);
  const [plan, setPlan] = useState<PlanName>('month');
  const [method, setMethod] = useState<Method>('payme');
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<{ id: number; url: string } | null>(null);

  useEffect(() => {
    void api<Billing>('/v1/billing').then((r) => {
      if (!r.ok) return setError(r.message);
      setBilling(r.data);
      setMethod(methods(r.data)[0] ?? 'payme');
    });
  }, []);

  const paid = useCallback(async () => {
    await load();
    const room = useRoom.getState();
    await room.refresh();
    room.closePayGate();
    await useRoom.getState().choose(seat);
  }, [load, seat]);

  async function pay() {
    // Browsers only allow a new tab straight from a click, so it is opened before the order is made.
    const tab = window.open('', '_blank');
    setBusy(true);
    setError('');
    const r = await api<{ order: { id: number }; url: string }>('/v1/billing/checkout', { method: 'POST', body: { plan, provider: PROVIDER[method], lang: 'en' } });
    setBusy(false);
    if (!r.ok) {
      tab?.close();
      return setError(r.message);
    }
    if (tab) {
      tab.opener = null;
      tab.location.replace(r.data.url);
    }
    setOrder({ id: r.data.order.id, url: r.data.url });
  }

  const testing = billing && ((PROVIDER[method] === 'payme' && billing.payme_test) || (PROVIDER[method] === 'dodo' && billing.dodo_test));

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Premium">
      <section className="card pay">
        <p className="eyebrow">Premium</p>
        <h2>The full mock test needs Premium</h2>
        <p className="quiet">You can look round the room for free. To sit a full mock, choose a plan.</p>
        {order ? (
          <PaymentStatus order={order.id} url={order.url} onPaid={paid} onAgain={() => setOrder(null)} />
        ) : billing && methods(billing).length ? (
          <>
            <PaymentMethodSelector billing={billing} plan={plan} method={method} onPlan={setPlan} onMethod={setMethod} />
            {testing && <p className="error">Test mode: no real money is taken.</p>}
            <label className="agree">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              <span>I agree to the <a href={`${MAIN_URL}/terms#payments`} target="_blank" rel="noreferrer">payment terms</a></span>
            </label>
            <button className="primary" disabled={!agreed || busy} onClick={pay}>{busy ? 'Opening…' : 'Pay'}</button>
          </>
        ) : billing ? (
          <p>Payments aren’t available right now. Try <a href={`${MAIN_URL}/app/premium`} target="_blank" rel="noreferrer">the Premium page on nzt48.uk</a>.</p>
        ) : !error && <p className="quiet">Loading prices…</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="plain" onClick={close}>Back to the room</button>
      </section>
    </div>
  );
}
