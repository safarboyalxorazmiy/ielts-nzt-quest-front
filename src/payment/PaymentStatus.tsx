/** Waits for the server to say the order is paid. Only the payment company's callback to the server can do that:
 *  nothing on this page, and no address it is returned to, unlocks anything. */
import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Order } from '../api/types';

export function PaymentStatus({ order, url, onPaid, onAgain }: { order: number; url: string; onPaid(): void; onAgain(): void }) {
  const [state, setState] = useState<Order['state']>('new');

  useEffect(() => {
    if (state !== 'new') return;
    let live = true;
    const ask = async () => {
      const r = await api<{ order: Order }>(`/v1/billing/orders/${order}`);
      if (!live || !r.ok) return;
      setState(r.data.order.state);
      if (r.data.order.state === 'paid') onPaid();
    };
    const timer = setInterval(ask, 3000);
    window.addEventListener('focus', ask);
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener('focus', ask);
    };
  }, [order, state, onPaid]);

  return (
    <div aria-live="polite">
      {state === 'new' && (
        <>
          <p><b>Waiting for your payment.</b> Finish it in the payment tab; this page notices by itself.</p>
          <p className="quiet small">Order {order}. <a href={url} target="_blank" rel="noreferrer">Open the payment page</a></p>
        </>
      )}
      {state === 'paid' && <p><b>Payment confirmed.</b> Premium is on your account.</p>}
      {(state === 'cancelled' || state === 'refunded') && (
        <>
          <p className="error">This payment was {state}. Nothing was unlocked.</p>
          <button className="primary" onClick={onAgain}>Try again</button>
        </>
      )}
    </div>
  );
}
