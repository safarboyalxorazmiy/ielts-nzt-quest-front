import type { Billing, PlanName } from '../api/types';

export type Method = 'payme' | 'click' | 'visa' | 'mastercard';
export const PROVIDER: Record<Method, 'payme' | 'click' | 'dodo'> = { payme: 'payme', click: 'click', visa: 'dodo', mastercard: 'dodo' };
const NAMES: Record<Method, string> = { payme: 'Payme', click: 'CLICK', visa: 'Visa', mastercard: 'Mastercard' };
export const PLANS: Record<PlanName, string> = { month: '1 month', quarter: '3 months', year: '1 year' };

/** The methods the server says it can really take. */
export const methods = (b: Billing) => (Object.keys(NAMES) as Method[]).filter((m) => b.providers[PROVIDER[m]]);

export function price(b: Billing, plan: PlanName, method: Method): string {
  if (PROVIDER[method] === 'dodo') return b.usd[plan] ? `$${b.usd[plan]}` : '—';
  return `${b.prices[plan].toLocaleString('en-US').replaceAll(',', ' ')} so‘m`;
}

interface Props { billing: Billing; plan: PlanName; method: Method; onPlan(p: PlanName): void; onMethod(m: Method): void }

export function PaymentMethodSelector({ billing, plan, method, onPlan, onMethod }: Props) {
  return (
    <>
      <fieldset className="choices">
        <legend>Pay with</legend>
        {methods(billing).map((m) => (
          <label key={m}><input type="radio" name="method" checked={m === method} onChange={() => onMethod(m)} />{NAMES[m]}</label>
        ))}
      </fieldset>
      <fieldset className="choices plans">
        <legend>Premium for</legend>
        {(Object.keys(PLANS) as PlanName[]).map((p) => (
          <label key={p}>
            <input type="radio" name="plan" checked={p === plan} onChange={() => onPlan(p)} />
            <span>{PLANS[p]}</span>
            <b>{price(billing, p, method)}</b>
          </label>
        ))}
      </fieldset>
    </>
  );
}
