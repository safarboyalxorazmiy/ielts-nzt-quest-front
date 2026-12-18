const at = (p: string) => `${import.meta.env.BASE_URL}assets/exam-center/${p}`;

export const ASSETS = {
  station: at('furniture/station.glb'),
  computer: at('computers/computer.glb'),
  headphones: at('headphones/headphones.glb'),
  /** Poly Haven (CC0) props, made web-sized: see docs/3d-asset-investigation.md. */
  armchair: at('props/armchair.glb'),
  plant: at('props/plant.glb'),
  wallClock: at('props/wall-clock.glb'),
  coveredCar: at('props/covered-car.glb'),
  streetLamp: at('props/street-lamp.glb'),
  /** A snowy town square at night: Poly Haven's "Blaubeuren Church Square" (CC0), tone-mapped, seen through the window. */
  winterTown: at('environment/winter-town.jpg'),
  avatar: (i: number) => at(`characters/avatar-${i}.glb`),
  /** Avatars 0–3 are women, 4–7 men; each sex has its own seated motion capture. */
  sitting: (i: number) => at(`animations/sit-${i < 4 ? 'f' : 'm'}.glb`),
};
