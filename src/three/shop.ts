/** What pocket money buys out on the street: a coffee, something to eat, or a packet of cigarettes from the kiosk, which only
 *  sells them to somebody who says they are an adult. It is play money, and it never runs out; the cigarettes are kept in this browser. */
import { create } from 'zustand';
import { useRoom } from '../exam/store';
import { useCoffee } from './coffee';
import { useSnacks } from './snacks';
import { LIGHTERS } from './Lighter';
import { BRANDS } from './packs';
import { sfx } from './sound';
import { useWater } from './water';

export const PACK = 20;
/** What each shop sells, in the order of SHOPS. */
export const MENU = [{ what: 'a caffè latte', price: 38_000 }, { what: 'a Big Mac', price: 42_000 }, { what: 'fried chicken', price: 36_000 }];
/** 38 000 som, with a space between the thousands. */
export const som = (n: number) => `${String(n).replace(/\B(?=(\d{3})+$)/g, ' ')} som`;

const KEY = 'nzt.quest.pocket';
/** `brand`: the packet in the pocket (packs.ts); `left`: how many are in it; `spare`: the other packets, last put away first; `lighter`: the one to use, once one has been bought. */
interface Packet { brand: number; left: number }
interface Pocket extends Packet { spare: Packet[]; lighter: number | null }
const NONE: Pocket = { brand: 0, left: 0, spare: [], lighter: null };
function load(): Pocket {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Pocket> | null;
    if (p && typeof p.left === 'number' && BRANDS[p.brand ?? -1] && Array.isArray(p.spare)) return { brand: p.brand!, left: Math.min(PACK, p.left), spare: p.spare.filter((q) => q && BRANDS[q.brand] && q.left > 0), lighter: LIGHTERS[p.lighter ?? -1] ? p.lighter! : null };
  } catch { /* private window */ }
  return NONE;
}
interface Shopping extends Pocket {
  /** The kiosk's window: first the seller asks how old the visitor is, then sells. */
  kiosk: 'age' | 'sell' | null;
  adult: boolean;
  order(shop: number): boolean;
  ask(): void;
  answer(adult: boolean): void;
  buyPack(brand: number): void;
  buyLighter(kind: number): void;
  takeOne(): boolean;
  putBack(): void;
  close(): void;
}
/** All the cigarettes in somebody's pocket. */
export const cigarettes = (p: Pick<Pocket, 'left' | 'spare'>) => p.spare.reduce((n, q) => n + q.left, p.left);
export const useShop = create<Shopping>((set, get) => {
  const keep = (p: Partial<Pocket>) => { set(p); const { brand, left, spare, lighter } = get(); try { localStorage.setItem(KEY, JSON.stringify({ brand, left, spare, lighter })); } catch { /* private window */ } };
  const say = (text: string) => useRoom.getState().say(text);
  return {
    ...load(), kiosk: null, adult: false,
    order(shop) {
      if (useSnacks.getState().having || useCoffee.getState().at !== null || useWater.getState().sipping !== null) return false;   // one thing at a time
      sfx.till();
      if (shop === 0) useCoffee.getState().serve(); else useSnacks.getState().serve(shop - 1);
      return true;
    },
    ask() { sfx.click(); set({ kiosk: get().adult ? 'sell' : 'age' }); },
    answer(adult) { set({ adult, kiosk: adult ? 'sell' : null }); if (!adult) say('“Sorry, I can’t sell you those.”'); },
    buyPack(brand) {
      sfx.till();
      const s = get();
      // the one just chosen is the one to smoke from; one already begun is put away for later
      keep({ brand, left: PACK, spare: s.left ? [{ brand: s.brand, left: s.left }, ...s.spare] : s.spare });
    },
    buyLighter(lighter) { sfx.till(); keep({ lighter }); },
    takeOne() {
      const { left, spare } = get();
      if (left > 0) { keep({ left: left - 1 }); return true; }
      if (!spare.length) return false;
      keep({ brand: spare[0].brand, left: spare[0].left - 1, spare: spare.slice(1) });
      return true;
    },
    putBack() { keep({ left: get().left + 1 }); },
    close() { set({ kiosk: null }); },
  };
});
