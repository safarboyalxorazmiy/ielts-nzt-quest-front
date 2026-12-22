/** How far the loading has got (stage.tsx moves it on). Apart from the rest, so that the page's first code stays small. */
import { create } from 'zustand';

export const STAGE = { room: 0, hall: 1, people: 2, garden: 3, city: 4, rest: 5, crowd: 6, details: 7 } as const;
export const useStage = create<{ stage: number }>(() => ({ stage: 0 }));
