/** Finishes out on the street: like the garden's they go blue and dim as it gets dark. */
import { Color, MeshStandardMaterial } from 'three';

const all: { m: MeshStandardMaterial; day: Color }[] = [];
export function under(m: MeshStandardMaterial, day = '#ffffff', bright = 1) { all.push({ m, day: new Color(day).multiplyScalar(bright) }); return m; }
export const street = (color: string, roughness = 0.8, metalness = 0) => under(new MeshStandardMaterial({ color, roughness, metalness }), color);
const dusk = new Color('#7680a0');
/** `dark`: 0 by day to 1 at night. */
export function nightfall(dark: number) { const tint = new Color('#ffffff').lerp(dusk, dark); all.forEach(({ m, day }) => m.color.copy(day).multiply(tint)); }
