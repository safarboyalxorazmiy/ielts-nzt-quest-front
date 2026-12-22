/** What can be done at each of the city's businesses: what is on offer, what it would cost (the visitor's money never runs out), and what it does for the visitor. */
import { create } from 'zustand';
import { useRoom } from '../exam/store';
import { calm, useCoffee } from './coffee';
import { useDay } from './day';
import { MONEY_WORDS, WORDS } from './wordList';
import type { Kind } from './places';
import { useSnacks } from './snacks';
import { sfx } from './sound';
import { useWater } from './water';

/** `does`: what the buyer gets, in words; `act`: gives it, once it is paid for. */
export interface Offer { name: string; does: string; price: number; act(): void; last?: boolean }   // last: the card closes after it
export interface Service { title: string; line: string; offers: Offer[] }

const say = (text: string) => useRoom.getState().say(text);
const water = (n: number) => { const w = useWater.getState(); w.tick(); w.add(n); sfx.sip(); };
const food = (n: number) => { sfx.crunch(); useSnacks.getState().feed(n); };
/** After training, the visitor is quicker on their feet for a while. */
export const FIT = { for: 5 * 60_000, by: 0.35 };
let fitUntil = 0;
export const fitness = (now = performance.now()) => (now < fitUntil ? FIT.by : 0);
/** The screen goes dark while they sleep. */
export const useSleep = create<{ asleep: boolean }>(() => ({ asleep: false }));
const sleep = (until: number) => () => {
  useSleep.setState({ asleep: true });
  setTimeout(() => { useDay.getState().wake(until); useSnacks.getState().feed(1); water(0.4); calm(); }, 1100);
  setTimeout(() => { useSleep.setState({ asleep: false }); say(until < 12 ? 'Good morning! You slept well.' : 'You wake up as the lights come on.'); }, 2300);
};
const read = (book: typeof WORDS) => () => useDesk.setState({ book, word: Math.floor(Math.random() * 1e6) });

export const SERVICES: Partial<Record<Kind, Service>> = {
  market: { title: 'Supermarket', line: 'Take what you need to the till.', offers: [
    { name: 'Water, 1.5 L', does: 'Fills most of your water', price: 5_000, act: () => water(0.7) }, { name: 'Somsa', does: 'A good meal of energy', price: 12_000, act: () => food(0.45) },
    { name: 'Apples', does: 'Some energy, some water', price: 9_000, act: () => { food(0.2); water(0.12); } }, { name: 'Chocolate', does: 'Quick energy', price: 14_000, act: () => food(0.28) },
  ] },
  pharmacy: { title: 'Pharmacy', line: 'How can I help?', offers: [
    { name: 'Vitamin C', does: 'A little energy', price: 24_000, act: () => food(0.18) }, { name: 'Rehydration salts', does: 'Fills your water to the top', price: 8_000, act: () => water(1) },
    { name: 'Herbal calming tea', does: 'Stops a racing heart after too much coffee', price: 16_000, act: () => { calm(); sfx.sip(); say('Your heart slows down.'); } },
  ] },
  bank: { title: 'Bank', line: 'Your account has no limit. Would you like something to read?', offers: [
    { name: 'Money words for IELTS', does: 'A free leaflet for Writing and Speaking, a word at a time', price: 0, act: read(MONEY_WORDS) },
  ] },
  gym: { title: 'Gym', line: 'Train here and you walk and run faster for five minutes.', offers: [
    { name: 'One session', does: 'A third faster for five minutes. Uses some water and energy', price: 50_000, last: true, act: () => {
      [0, 420, 840, 1260].forEach((ms) => setTimeout(() => sfx.exhale(), ms));
      setTimeout(() => { fitUntil = performance.now() + FIT.for; const w = useWater.getState(); w.tick(); w.add(-0.15); useSnacks.getState().tick(); useSnacks.getState().spend(0.12); say('Great session. You are faster for five minutes.'); }, 1700);
    } },
  ] },
  hotel: { title: 'Hotel', line: 'We have a room for you.', offers: [
    { name: 'Sleep until morning', does: 'Wake at 9:00, full of energy', price: 350_000, last: true, act: sleep(9) }, { name: 'Rest until evening', does: 'Wake at 19:00, full of energy', price: 220_000, last: true, act: sleep(19) },
  ] },
  books: { title: 'Bookshop', line: 'New in: IELTS words with examples.', offers: [
    { name: 'IELTS word book', does: 'Read it here, a word at a time', price: 45_000, act: read(WORDS) },
  ] },
};
/** The counter the visitor is at: its card is open. `word`: a page of `book`, while they read it. */
export const useDesk = create<{ kind: Kind | null; name: string; word: number | null; book: typeof WORDS; open(kind: Kind, name: string): void; close(): void; buy(i: number): void }>((set, get) => ({
  kind: null, name: '', word: null, book: WORDS,
  open(kind, name) { sfx.click(); set({ kind, name, word: null }); },
  close() { set({ kind: null, word: null }); },
  buy(i) {
    const { kind } = get(), o = kind && SERVICES[kind]?.offers[i];
    if (!o || useSnacks.getState().having || useCoffee.getState().at !== null) return;
    if (o.price) sfx.till();
    if (o.last) set({ kind: null });
    o.act();
  },
}));
