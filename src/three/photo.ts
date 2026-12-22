/** Photographed surfaces (Poly Haven, CC0) for everything outside: brick, weathered boards and snow. */
import { MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, type Texture, TextureLoader } from 'three';
import { ASSETS } from './assets';

const loader = new TextureLoader();
const tile = (url: string, colour: boolean): Texture => {
  const t = loader.load(url);
  t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8;
  if (colour) t.colorSpace = SRGBColorSpace;
  return t;
};
const surface = (name: 'brick' | 'planks' | 'asphalt' | 'paving', roughness: number) => new MeshStandardMaterial({ map: tile(ASSETS.surface(name, 'color'), true), normalMap: tile(ASSETS.surface(name, 'normal'), false), roughness });

/** One tile is this many metres of wall. */
export const BRICK = 1.5;
export const brick = surface('brick', 0.95);
export const planks = surface('planks', 0.9);

export const asphalt = surface('asphalt', 0.82);
export const paving = surface('paving', 0.88);

const relief = { value: tile(ASSETS.surface('snow', 'normal'), false) };
/** How much the snow glitters: a lot in the sun, little at night. */
export const glitter = { value: 1 };
/** Gives a material the grain of real snow, laid over it by where it is in the world, so that it fits any shape without a seam. */
export function snowy(m: MeshStandardMaterial, depth = 0.55) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { relief, glitter, depth: { value: depth } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnow;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 lies = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          lies = instanceMatrix * lies;
        #endif
        vSnow = (modelMatrix * lies).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnow; uniform sampler2D relief; uniform float glitter, depth;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 wn = inverseTransformDirection(normal, viewMatrix), wt = pow(abs(wn), vec3(4.0)); wt /= wt.x + wt.y + wt.z;
        vec2 gx = texture2D(relief, vSnow.zy * 0.55).xy * 2.0 - 1.0, gy = texture2D(relief, vSnow.xz * 0.55).xy * 2.0 - 1.0, gz = texture2D(relief, vSnow.xy * 0.55).xy * 2.0 - 1.0;
        gy += (texture2D(relief, vSnow.zx * 0.13).xy * 2.0 - 1.0) * 1.2;
        vec3 bump = vec3(0.0, gx.y, gx.x) * wt.x + vec3(gy.x, 0.0, gy.y) * wt.y + vec3(gz.xy, 0.0) * wt.z;
        normal = normalize((viewMatrix * vec4(normalize(wn + bump * depth), 0.0)).xyz);
        diffuseColor.rgb *= clamp(1.0 + dot(bump, vec3(0.5, 0.35, 0.6)) * depth * 0.75, 0.6, 1.1);
        vec3 cell = floor(vSnow * 160.0); float pick = fract(sin(dot(cell, vec3(12.99, 78.23, 37.72))) * 43758.55);
        float turnTo = fract(pick * 917.0 + dot(normalize(vViewPosition), vec3(3.1, 5.7, 2.3)) * 2.0);
        totalEmissiveRadiance += vec3(0.9, 0.95, 1.0) * step(0.992, pick) * smoothstep(0.82, 1.0, turnTo) * glitter * smoothstep(7.0, 1.0, length(vViewPosition));`);
  };
  return m;
}
