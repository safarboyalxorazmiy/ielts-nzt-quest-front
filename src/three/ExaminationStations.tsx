/** The fifteen stations. Furniture is instanced (one draw call per material for the whole room); only the screens,
 *  number plates and floor marks, which differ from station to station, are separate meshes. */
import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { InstancedMesh, Matrix4, Mesh, Object3D } from 'three';
import type { Seat, SeatState } from '../api/types';
import { ASSETS } from './assets';
import { BOOTH, STATIONS, type Station } from './layout';
import { chairs } from './pose';
import { screen, STATUS, tabNumber, wallPlate, type Screen } from './textures';

const HIDDEN = new Matrix4().makeScale(0, 0, 0);
const stationMatrix = (x: number, z: number, rot: number) => new Matrix4().makeRotationY(rot).setPosition(x, 0, z);
const DESKS = STATIONS.map((s) => stationMatrix(s.x, s.z, s.rot));
const SUPERVISOR = stationMatrix((BOOTH.minX + BOOTH.maxX) / 2, BOOTH.minZ + 0.7, 0);

/** The meshes of a model that match a name (or all of them), each with its place inside the model. */
function parts(scene: Object3D, match: (name: string) => boolean): Mesh[] {
  const found: Mesh[] = [];
  scene.updateMatrixWorld(true);
  for (const child of scene.children) if (match(child.name)) child.traverse((o) => (o as Mesh).isMesh && found.push(o as Mesh));
  return found;
}

function Instances({ mesh, matrices, hidden }: { mesh: Mesh; matrices: Matrix4[]; hidden?: boolean[] }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const at = new Matrix4();
    matrices.forEach((m, i) => ref.current!.setMatrixAt(i, hidden?.[i] ? HIDDEN : at.multiplyMatrices(m, mesh.matrixWorld)));
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.computeBoundingSphere();
  });
  return <instancedMesh ref={ref} args={[mesh.geometry, mesh.material, matrices.length]} castShadow receiveShadow />;
}

/** Chairs move, so their places are rewritten whenever one is pulled out or pushed in. */
function Chairs({ mesh }: { mesh: Mesh }) {
  const ref = useRef<InstancedMesh>(null);
  const seen = useRef(new Float32Array(15).fill(-1));
  const at = useMemo(() => new Matrix4(), []);
  useFrame(() => {
    let moved = false;
    for (let i = 0; i < 15; i++) {
      if (seen.current[i] === chairs[i]) continue;
      seen.current[i] = chairs[i];
      at.makeTranslation(0, 0, 0.62 + chairs[i] * 0.34).premultiply(DESKS[i]).multiply(mesh.matrixWorld);
      ref.current!.setMatrixAt(i, at);
      moved = true;
    }
    if (moved) {
      ref.current!.instanceMatrix.needsUpdate = true;
      ref.current!.computeBoundingSphere();
    }
  });
  return <instancedMesh ref={ref} args={[mesh.geometry, mesh.material, 15]} castShadow frustumCulled={false} />;
}

const screenFor: Record<SeatState, Screen> = { available: 'idle', mine: 'ready', reserved: 'idle', occupied: 'busy', unavailable: 'off' };

function Markings({ station, state, hot, face }: { station: Station; state: SeatState; hot: boolean; face: Mesh }) {
  const map = screen(screenFor[state]);
  return (
    <group position={[station.x, 0, station.z]} rotation-y={station.rot}>
      <mesh geometry={face.geometry}>
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.76, -0.372]} scale={hot ? 1.08 : 1}>
        <planeGeometry args={[0.56, 0.38]} />
        <meshBasicMaterial map={wallPlate(station.seat, state)} toneMapped={false} />
      </mesh>
      {/* a number tab standing on the divider, readable from the door */}
      <group position={[station.side * 0.641, 1.32, 0.24]} rotation-y={-station.side * (Math.PI / 2)}>
        {/* printed on both sides: one sheet seen from behind would read backwards */}
        {[0, Math.PI].map((turn) => (
          <mesh key={turn} rotation-y={turn}>
            <planeGeometry args={[0.2, 0.16]} />
            <meshBasicMaterial map={tabNumber(station.seat)} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.006, 0.66]}>
        <ringGeometry args={[hot ? 0.36 : 0.39, 0.45, 48]} />
        <meshBasicMaterial color={STATUS[state].color} transparent opacity={hot ? 0.95 : 0.4} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function ExaminationStations({ seats, hot, wearing }: { seats: Seat[]; hot: number | null; wearing: boolean[] }) {
  const furniture = useGLTF(ASSETS.station);
  const computer = useGLTF(ASSETS.computer);
  const audio = useGLTF(ASSETS.headphones);
  const gl = useThree((s) => s.gl);
  const model = useMemo(() => ({
    desk: parts(furniture.scene, (n) => n === 'desk'),
    partition: parts(furniture.scene, (n) => n === 'partition'),
    chair: parts(furniture.scene, (n) => n === 'chair'),
    computer: parts(computer.scene, (n) => n !== 'screen'),
    screen: parts(computer.scene, (n) => n === 'screen')[0],
    headphones: parts(audio.scene, (n) => n === 'headphones'),
  }), [furniture, computer, audio]);
  const withSupervisor = useMemo(() => [...DESKS, SUPERVISOR], []);

  // The shadows are baked once; only a change of who is wearing headphones moves anything that casts one.
  const key = wearing.join();
  useEffect(() => {
    gl.shadowMap.needsUpdate = true;
  }, [gl, key, model]);

  return (
    <group>
      {[...model.desk, ...model.computer].map((m) => <Instances key={m.uuid} mesh={m} matrices={withSupervisor} />)}
      {model.partition.map((m) => <Instances key={m.uuid} mesh={m} matrices={DESKS} />)}
      {model.headphones.map((m) => <Instances key={m.uuid} mesh={m} matrices={DESKS} hidden={wearing} />)}
      {model.chair.map((m) => <Chairs key={m.uuid} mesh={m} />)}
      {STATIONS.map((s, i) => (
        <Markings key={s.seat} station={s} state={seats[i].state} hot={hot === s.seat} face={model.screen} />
      ))}
    </group>
  );
}

useGLTF.preload([ASSETS.station, ASSETS.computer, ASSETS.headphones]);
