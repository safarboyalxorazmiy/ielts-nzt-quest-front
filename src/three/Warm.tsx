/** Makes ready what is not on show yet: the rooms behind the doors, the street seen from inside. Their shaders are compiled in the
 *  background, and their pictures sent to the graphics card a few at a time, so that opening a door costs nothing. */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { type Material, type Mesh, type Object3D, Texture } from 'three';
import { STAGE, useStage } from './stages';

const BUDGET = 4, BATCH = 24;   // milliseconds of a frame; how many things' shaders are asked for in one
export function Warm() {
  const { gl, scene, camera } = useThree(), stage = useStage((s) => s.stage);
  const pictures = useRef<Texture[]>([]), things = useRef<Object3D[]>([]), done = useRef(new WeakSet<object>()), left = useRef(0), next = useRef(0);
  useEffect(() => { left.current = stage >= STAGE.details ? 12 : 1; next.current = 0; }, [stage]);   // things go on arriving for a while after the last stage
  useFrame((_, delta) => {
    next.current -= delta;
    if (left.current > 0 && next.current <= 0) {
      left.current--; next.current = 2.5;
      scene.traverse((o) => {
        const m = (o as Mesh).material as Material | Material[] | undefined;
        if (!m || done.current.has(o)) return;
        done.current.add(o); things.current.push(o);
        for (const one of Array.isArray(m) ? m : [m]) for (const v of Object.values(one)) if (v instanceof Texture && !v.isRenderTargetTexture && v.image && !done.current.has(v)) { done.current.add(v); pictures.current.push(v); }
      });
    }
    const until = performance.now() + BUDGET;
    if (things.current.length) {
      // compile() only ever walks through what it is given: here, the next few things
      const some = things.current.splice(0, BATCH), few = { traverse: (f: (o: Object3D) => void) => some.forEach(f), traverseVisible: () => undefined } as unknown as Object3D;
      gl.compile(few, camera, scene);
    }
    while (pictures.current.length && performance.now() < until) gl.initTexture(pictures.current.pop()!);
  });
  return null;
}
