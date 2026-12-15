const at = (p: string) => `${import.meta.env.BASE_URL}assets/exam-center/${p}`;

export const ASSETS = {
  station: at('furniture/station.glb'),
  computer: at('computers/computer.glb'),
  headphones: at('headphones/headphones.glb'),
  avatar: (i: number) => at(`characters/avatar-${i}.glb`),
  /** Avatars 0–3 are women, 4–7 men; each sex has its own seated motion capture. */
  sitting: (i: number) => at(`animations/sit-${i < 4 ? 'f' : 'm'}.glb`),
};
