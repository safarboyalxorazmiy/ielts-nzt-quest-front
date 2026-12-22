/** A real mirror: the room is drawn a second time from behind the glass, with the visitor in it. Only the mirror of the
 *  room the visitor is standing in works; the others, which nobody can see, cost nothing. */
import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { type Group, type PerspectiveCamera, PlaneGeometry } from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { ASSETS, PLAYER_AVATAR } from './assets';
import { buildPerson, posePerson } from './Invigilator';
import { MIRROR_LAYER } from './layers';
import { dressPlayer } from './playerLook';
import { pose } from './pose';
import { useToilet, washing } from './toilet';

/** Plain silvered glass: what it sees, a touch darker. (three.js's own shader blends with a tint that exaggerates contrast.) */
const GLASS = {
  name: 'MirrorGlass',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
  vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; void main() { vUv = textureMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse; varying vec4 vUv;
    void main() {
      gl_FragColor = vec4(texture2DProj(tDiffuse, vUv).rgb * vec3(0.90, 0.92, 0.92), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export function Mirror({ width, height, position, active, touch }: { width: number; height: number; position: [number, number, number]; active: () => boolean; touch: boolean }) {
  const camera = useThree((s) => s.camera);
  const glass = useMemo(() => {
    const across = touch ? 640 : 1280;
    const r = new Reflector(new PlaneGeometry(width, height), { textureWidth: across, textureHeight: Math.round((across * height) / width), clipBias: 0.003, shader: GLASS, multisample: touch ? 0 : 4 });
    return r;
  }, [width, height, touch]);
  useEffect(() => () => glass.dispose(), [glass]);
  useFrame(() => {
    glass.visible = active();
    // The mirror's own eye sees the visitor's body; their real one doesn't.
    const eye = (glass as unknown as { getReflectionCamera(c: unknown): PerspectiveCamera }).getReflectionCamera(camera);
    eye.layers.set(0); eye.layers.enable(MIRROR_LAYER);
  });
  return <primitive object={glass} position={position} />;
}

/** The visitor's body: walks, turns and washes with them, and only mirrors show it. */
export function Reflection() {
  const model = useGLTF(ASSETS.avatar(PLAYER_AVATAR));
  const person = useMemo(() => {
    const p = buildPerson(model.scene), undress = dressPlayer(p.body);
    p.body.traverse((o) => o.layers.set(MIRROR_LAYER));
    return { ...p, undress };
  }, [model]);
  useEffect(() => person.undress, [person]);
  const root = useRef<Group>(null);
  const amp = useRef(0), reach = useRef(0);
  useFrame((_, delta) => {
    const g = root.current; if (!g) return;
    const loo = useToilet.getState();
    g.visible = pose.z > 9 && loo.phase === 'idle';
    if (!g.visible) return;
    const k = Math.min(1, delta * 6);
    amp.current += (Math.min(1, pose.speed) - amp.current) * k;
    reach.current += ((washing(loo) ? 1 : 0) - reach.current) * k;
    // The eye is at the front of the head, so the body stands a little behind it.
    g.position.set(pose.x + Math.sin(pose.yaw) * 0.1, 0, pose.z + Math.cos(pose.yaw) * 0.1);
    g.rotation.y = pose.yaw + Math.PI;
    posePerson(g, person, pose.bob, amp.current, reach.current);
  });
  return <group ref={root} visible={false}><primitive object={person.body} /></group>;
}
