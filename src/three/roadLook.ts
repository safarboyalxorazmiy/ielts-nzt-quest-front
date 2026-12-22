/** A real winter's road: wheel tracks worn wet and dark, grey slush between them and in the gutters, trodden snow on the pavements;
 *  and in the wet, the reflections of the shop fronts, their signs and the street lamps, worked out from where those are. */
import type { MeshStandardMaterial } from 'three';
import { CITY, CROSSING, GARDEN, LANES, SHOPS } from './layout';

export const night = { value: 0 };
const f = (n: number) => n.toFixed(3);
const NOISE = `
  float rh(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float rn(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(rh(i), rh(i + vec2(1, 0)), u.x), mix(rh(i + vec2(0, 1)), rh(i + vec2(1, 1)), u.x), u.y); }
  float rf(vec2 p) { return rn(p) * 0.5 + rn(p * 2.3 + 7.0) * 0.27 + rn(p * 5.1 + 3.0) * 0.15 + rn(p * 11.7) * 0.08; }
  uniform float night; varying vec3 vRoad, vReal; varying float vTurned;   // vRoad: the spot as if on the avenue outside the gate (Grid.tsx)
  vec3 fronts(vec3 at, vec3 r) {   // what the wet shows: the ray followed to the shop fronts
    if (r.z > -0.02) return vec3(0.0);
    float t = (${f(CITY.shops)} - at.z) / r.z; vec3 p = at + r * t; float y = p.y - at.y, e = 0.4 + t * 0.03; vec3 c = vec3(0.0);
    ${SHOPS.map((s, i) => `{ float w = smoothstep(${f(s.x0)} - e, ${f(s.x0)} + e, p.x) * (1.0 - smoothstep(${f(s.x1)} - e, ${f(s.x1)} + e, p.x)), bars = 0.75 + 0.25 * smoothstep(0.1, 0.3, abs(fract((p.x - ${f(s.x0)}) / 1.5) - 0.5));
      c += w * (vec3(${['0.62, 0.44, 0.28', '0.72, 0.64, 0.52', '0.72, 0.6, 0.54'][i]}) * bars * smoothstep(-0.2, 1.3, y) * (1.0 - smoothstep(2.5, 4.2, y)) + vec3(${['0.16, 0.26, 0.2', '0.4, 0.1, 0.05', '0.62, 0.05, 0.07'][i]}) * smoothstep(2.6, 4.2, y) * (1.0 - smoothstep(4.2, 6.4, y))); }`).join('\n    ')}
    return c;
  }
  float lamps(vec3 at, vec3 r, float z, float shift) {   // the nearest lamp of a row, one every fourteen metres
    float t = (6.5 - at.y) / max(r.y, 0.03); vec3 p = at + r * t; float dx = mod(p.x - shift + 7.0, 14.0) - 7.0, dz = p.z - z;
    return exp(-(dx * dx * 0.55 + dz * dz * 0.05) * 0.5) * step(0.03, r.y);
  }`;

export function wintry(m: MeshStandardMaterial, kind: 'road' | 'pavement') {
  m.customProgramCacheKey = () => `wintry-${kind}`;   // or three takes the two for one and the same
  m.onBeforeCompile = (s) => {
    s.uniforms.night = night;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 lay; varying vec3 vRoad, vReal; varying float vTurned;').replace('#include <project_vertex>', '#include <project_vertex>\nvReal = (modelMatrix * vec4(transformed, 1.0)).xyz; vRoad = vec3(lay.x, vReal.y, lay.y); vTurned = lay.z;');
    const cover = kind === 'road' ? `
        float lane = min(min(abs(vRoad.z - ${f(LANES[0].z)}), abs(vRoad.z - ${f(LANES[1].z)})), min(abs(vRoad.z - ${f(LANES[2].z)}), abs(vRoad.z - ${f(LANES[3].z)})));
        float wander = (rn(vRoad.xx * 0.11 + floor(vRoad.z / 3.2)) - 0.5) * 0.5, track = 1.0 - smoothstep(0.16, 0.5, abs(lane + wander * 0.4 - 0.78));
        float gutter = smoothstep(1.3, 0.1, min(${f(CITY.kerb)} - vRoad.z, vRoad.z - ${f(CITY.farKerb)}));
        float n = rf(vRoad.xz * vec2(0.9, 2.1)), wide = rf(vRoad.xz * 0.17 + 4.0);
        float slush = smoothstep(0.46, 0.92, n * 0.75 + wide * 0.42 - track * 0.42 + gutter * 0.42) * mix(0.62, 0.95, gutter);
        slush *= 1.0 - 0.75 * (1.0 - smoothstep(${f(CROSSING.width / 2)}, ${f(CROSSING.width / 2 + 1.5)}, abs(vRoad.x - ${f(CROSSING.x)}))) * (1.0 - gutter * 0.5);
        float wet = clamp(track * 0.75 + smoothstep(0.36, 0.68, wide) * 0.5 + gutter * 0.3, 0.0, 1.0) * (1.0 - slush);
        vec3 snowy = mix(vec3(0.44, 0.44, 0.45), vec3(0.8, 0.83, 0.88), smoothstep(0.35, 0.75, n + gutter * 0.25));` : `
        float n = rf(vRoad.xz * 1.6), wide = rf(vRoad.xz * 0.28 + 11.0);
        float edge = max(smoothstep(1.5, 0.0, ${f(GARDEN.z0)} - vRoad.z) * step(${f(CITY.kerb)}, vRoad.z), smoothstep(1.2, 0.0, min(abs(vRoad.z - ${f(CITY.kerb)}), abs(vRoad.z - ${f(CITY.farKerb)}))));
        float gate = 1.0 - smoothstep(1.4, 2.6, abs(vRoad.x - ${f(CROSSING.x)}));
        float slush = smoothstep(0.6, 0.86, n * 0.62 + wide * 0.46 + edge * 0.42 * (1.0 - gate) - gate * 0.08) * 0.88;
        float wet = smoothstep(0.32, 0.72, rf(vRoad.xz * 0.5 + 31.0)) * 0.75 * (1.0 - slush);
        float track = 0.0;
        vec3 snowy = mix(vec3(0.62, 0.62, 0.63), vec3(0.82, 0.84, 0.88), smoothstep(0.4, 0.7, n + edge * 0.2));`;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        ${cover}
        diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.45 * wet), snowy * mix(vec3(1.0), vec3(0.36, 0.41, 0.56), night), slush);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(mix(roughnessFactor, 0.16, wet), 0.95, slush);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 level = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        normal = normalize(mix(normal, level, wet * 0.8));
        float bx = dFdx(slush * n), by = dFdy(slush * n); vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
        vec3 slope = (cross(py, normal) * bx + cross(normal, px) * by) / max(1e-5, dot(cross(px, py), normal));
        normal = normalize(normal - slope * 0.045 * smoothstep(26.0, 4.0, length(vViewPosition)));`)
      .replace('#include <opaque_fragment>', `
        vec3 look = normalize(vReal - cameraPosition), wn = normalize(vec3((rn(vRoad.xz * 6.1) - 0.5) * 0.035, 1.0, (rn(vRoad.xz * 6.1 + 50.0) - 0.5) * 0.05)), r = reflect(look, wn); if (vTurned > 0.5) r = vec3(r.z, r.y, -r.x);
        float sheen = wet * (0.05 + 0.95 * pow(1.0 - max(dot(-look, wn), 0.0), 4.0));
        vec3 glow = fronts(vRoad, r) * mix(0.12, 1.0, night) + vec3(1.0, 0.8, 0.52) * night * 1.5 * (lamps(vRoad, r, ${f(CITY.kerb - 1.2)}, 0.0) + lamps(vRoad, r, ${f(CITY.farKerb + 1.2)}, 3.0));
        outgoingLight += glow * min(1.0, sheen * 1.6 + wet * 0.03) * ${kind === 'road' ? '1.0' : '0.4'};
        #include <opaque_fragment>`);
  };
  m.needsUpdate = true;
  return m;
}
