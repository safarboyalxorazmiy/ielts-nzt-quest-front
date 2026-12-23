import versions from './assetVersions.json';

/** A file's address. `?v=` changes with its contents, so browsers may keep it for good (public/_headers). */
export const at = (p: string) => `${import.meta.env.BASE_URL}assets/exam-center/${p}?v=${(versions as Record<string, string>)[p] ?? 0}`;

/** Characters 0 to 7 are everyone else: candidates, invigilators, examiners, people in the restroom. */
export const OTHERS = 8;
/** The player's own character, seen in mirrors. Nobody else is ever drawn with it. */
export const PLAYER_AVATAR = 8;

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
  /** The city bus, and the makes of car that drive by (roadRules.ts' MODELS): CC BY 4.0, see LICENSES/Traffic-CC-BY.txt. */
  bus: at('props/bus.glb'),
  car: (name: string) => at(`props/car-${name}.glb`),
  /** The two parked supercars: CC BY 4.0, see LICENSES/Supercars-CC-BY.txt. */
  /** The inside of a car from a car park (cabins.ts). */
  cabin: (name: 'tesla' | 'ghost' | 'mustang') => at(`props/cabin-${name}.glb`),
  supercar: (name: 'lamborghini' | 'ferrari') => at(`props/supercar-${name}.glb`),
  /** Photographed brick, boards and snow, and the fir trees: Poly Haven (CC0). */
  surface: (name: 'brick' | 'planks' | 'snow' | 'asphalt' | 'paving', what: 'color' | 'normal') => at(`environment/${name}-${what}.webp`),
  /** NZT's logo, the pill and the lettering, for the exam centers' fronts. */
  nzt: at('environment/nzt.webp'),
  firs: at('environment/firs.webp'),
  /** "Cat" by J-Toastie (CC BY 3.0, see LICENSES/Cat-CC-BY.txt). */
  cat: at('characters/cat.glb'),
  avatar: (i: number) => at(`characters/avatar-${i}.glb`),
  /** People out on the street, dressed for winter: 0–3 women, 4–7 men. Nobody wears anything on their head, so 3 and 6, whose own
   *  models did (a headscarf, a cap), are two of the avatars in a coat. */
  /** The shop assistant in a red waistcoat, from the Korzinka 3D demo. */
  clerk: at('characters/korzinka-clerk.glb'),
  korzinkaStore: at('korzinka/korzinka-store.glb'),
  korzinkaProducts: at('korzinka/korzinka-products.glb'),
  walker: (i: number) => at(i === 3 ? 'characters/avatar-0.glb' : i === 6 ? 'characters/avatar-7.glb' : `characters/walker-${i}.glb`),
  /** Avatars 0–3 are women, 4–7 men; each sex has its own seated motion capture. */
  sitting: (i: number) => at(`animations/sit-${i < 4 ? 'f' : 'm'}.glb`),
};
