export type SeatState = 'available' | 'mine' | 'reserved' | 'occupied' | 'unavailable';
export interface Seat { seat: number; state: SeatState; avatar?: number }
export interface Reservation { seat: number; state: 'held' | 'occupied'; sitting: number | null; avatar: number; expires_in: number }
export interface Room { seats: Seat[]; mine: Reservation | null; sitting: number | null; locked: boolean; ready: boolean; heartbeat: number }

export type Skill = 'listening' | 'reading' | 'writing' | 'speaking';
export interface Stage { skill: Skill; path: string; band: number | null; minutes: number; result?: string | null }
export interface Sitting { id: number; status: string; stages: Stage[]; next: Skill | null; overall: number | null; resumed?: boolean }
/** A full mock with all four sections done. */
export interface Finished { id: number; overall: number; bands: Partial<Record<Skill, number>>; at: string }
export interface FullMock {
  open: Sitting | null;
  recent: Finished[];
}

export interface User { id: number; email: string | null; name: string; onboarded: boolean; family_name?: string | null; photo_url?: string | null }
export interface Me { user: User; plan: { plan: 'free' | 'premium' | 'admin'; until: string | null } }

export type PlanName = 'month' | 'quarter' | 'year';
export interface Billing {
  prices: Record<PlanName, number>;
  days: Record<PlanName, number>;
  usd: Partial<Record<PlanName, number>>;
  providers: { payme?: boolean; click?: boolean; dodo?: boolean };
  payme_test: boolean;
  dodo_test: boolean;
  plan: Me['plan'];
}
export interface Order { id: number; state: 'new' | 'paid' | 'cancelled' | 'refunded' }
