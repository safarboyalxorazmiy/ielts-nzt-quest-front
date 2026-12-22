/** The garden's fir trees. Each is a scanned tree of half a million needles (Poly Haven, CC0), snowed on and photographed from
 *  eight sides by scripts/build_firs.py; here a card turns to the visitor and shows the two nearest photographs. */
import { useLoader } from '@react-three/fiber';
import { useMemo } from 'react';
import { Color, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, ShaderMaterial, TextureLoader, Vector3 } from 'three';
import { ASSETS } from './assets';
import { CITY_FIRS, FIRS, GROUND } from './layout';

/** Width to height of the three trees, as photographed. */
const SHAPES = [0.6747, 0.6211, 0.8353];
/** Seen from afar over the fence: the edge of a wood. */
const WOOD = [[-16.5, 7.5, 7.5], [-18.5, 3, 8.4], [-17, -1.5, 6.4], [-19.5, -6, 8.8], [-17.2, -9, 7], [-18.6, -14, 8.2], [-16.8, -19, 6.8]].map(([x, z, h]) => ({ x, z, h }));
export const firTint = { value: new Color('#ffffff') };

export function Firs() {
  const map = useLoader(TextureLoader, ASSETS.firs);
  const mesh = useMemo(() => {
    map.anisotropy = 4;   // read as raw numbers: the colours are stored already multiplied by how solid the tree is there
    const all = [...FIRS, ...WOOD, ...CITY_FIRS], g = new PlaneGeometry(1, 1).translate(0, 0.5, 0);
    g.setAttribute('tree', new InstancedBufferAttribute(new Float32Array(all.flatMap((_, i) => [i % 3, (i * 2.4) % 6.283])), 2));
    const m = new InstancedMesh(g, new ShaderMaterial({
      uniforms: { map: { value: map }, tint: firTint },
      vertexShader: `attribute vec2 tree; varying vec2 vUv; varying float vTree, vView;
        void main() {
          vec3 at = instanceMatrix[3].xyz; float w = length(instanceMatrix[0].xyz), h = length(instanceMatrix[1].xyz);
          vec2 to = normalize(cameraPosition.xz - at.xz);
          vec3 p = at + vec3(to.y, 0.0, -to.x) * position.x * w + vec3(0.0, position.y * h, 0.0);
          vUv = uv; vTree = tree.x; vView = mod(atan(to.x, to.y) + tree.y, 6.2831853) / 6.2831853 * 8.0;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 tint; varying vec2 vUv; varying float vTree, vView;
        vec4 view(float k, vec2 dx, vec2 dy) { return textureGrad(map, vec2((mod(k, 8.0) + clamp(vUv.x, 0.004, 0.996)) / 8.0, (2.0 - vTree + clamp(vUv.y, 0.003, 0.997)) / 3.0), dx, dy); }
        void main() {
          vec2 dx = dFdx(vUv) / vec2(8.0, 3.0), dy = dFdy(vUv) / vec2(8.0, 3.0);
          float k = floor(vView + 0.0001);
          vec4 c = mix(view(k, dx, dy), view(k + 1.0, dx, dy), smoothstep(0.4, 0.6, fract(vView)));
          if (c.a < 0.32) discard;
          gl_FragColor = vec4(pow(min(c.rgb / c.a, 1.0), vec3(2.2)) * tint, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }), all.length);
    all.forEach((f, i) => m.setMatrixAt(i, new Matrix4().makeScale(f.h * SHAPES[i % 3], f.h, 1).setPosition(new Vector3(f.x, GROUND - 0.04, f.z))));
    m.frustumCulled = false;
    return m;
  }, [map]);
  return <primitive object={mesh} />;
}
