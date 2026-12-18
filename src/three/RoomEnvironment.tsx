/** The shell of the room: tiles, walls, ceiling lights, glass partitions, curtains, a supervisor's booth. */
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import { DoubleSide, type Group, PlaneGeometry, PMREMGenerator } from 'three';
import { RoomEnvironment as Studio } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BOOTH, DOOR, GLASS, ROOM, WINDOW } from './layout';
import { SpeakingRoom } from './SpeakingRoom';
import { ChristmasTree, WindowFrame, WinterView } from './Winter';
import { boothSign, doorSign, floorTiles, sign } from './textures';

const W = ROOM.halfWidth * 2;
const D = ROOM.front - ROOM.back;
const MID = (ROOM.front + ROOM.back) / 2;
const H = ROOM.height;

/** Soft light and reflections from a studio that three.js builds in code: no HDR file to fetch. */
function Reflections() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const target = pmrem.fromScene(new Studio(), 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.45;
    return () => {
      scene.environment = null;
      target.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

function Glass({ position, width, height, rotation = 0 }: { position: [number, number, number]; width: number; height: number; rotation?: number }) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh>
        <boxGeometry args={[width, height, 0.012]} />
        <meshStandardMaterial color="#bcd6dc" transparent opacity={0.16} roughness={0.04} metalness={0.3} depthWrite={false} />
      </mesh>
      {[-width / 2, width / 2].map((x) => (
        <mesh key={x} position={[x, 0, 0]} castShadow>
          <boxGeometry args={[0.045, height, 0.045]} />
          <meshStandardMaterial color="#9aa0a6" metalness={0.85} roughness={0.3} />
        </mesh>
      ))}
      {[-height / 2, height / 2, 1.0 - height / 2].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[width, 0.035, 0.04]} />
          <meshStandardMaterial color="#9aa0a6" metalness={0.85} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

/** The door to the speaking room: hinged on its left, swinging into the room beyond once it has been opened. */
function Door() {
  const leaf = useRef<Group>(null);
  const angle = useRef(0);
  useFrame((_, delta) => {
    const to = DOOR.open ? -1.85 : 0;
    angle.current += (to - angle.current) * Math.min(1, delta * 4);
    if (leaf.current) leaf.current.rotation.y = angle.current;
  });
  return (
    <group ref={leaf} position={[DOOR.x - DOOR.width / 2, 0, ROOM.front + 0.15]}>
      <mesh position={[DOOR.width / 2, DOOR.height / 2, 0]}>
        <boxGeometry args={[DOOR.width - 0.02, DOOR.height - 0.02, 0.04]} />
        <meshStandardMaterial color="#8a6a46" roughness={0.5} />
      </mesh>
      <mesh position={[DOOR.width - 0.12, 1.05, 0.04]}><boxGeometry args={[0.12, 0.03, 0.04]} /><meshStandardMaterial color="#c3c7cc" metalness={0.9} roughness={0.25} /></mesh>
      <mesh position={[DOOR.width - 0.12, 1.05, -0.04]}><boxGeometry args={[0.12, 0.03, 0.04]} /><meshStandardMaterial color="#c3c7cc" metalness={0.9} roughness={0.25} /></mesh>
      <mesh position={[DOOR.width / 2, 1.85, -0.025]} rotation-y={Math.PI}><planeGeometry args={[0.7, 0.18]} /><meshBasicMaterial map={doorSign()} toneMapped={false} /></mesh>
    </group>
  );
}

/** A curtain is a flat sheet pushed into folds. */
function Curtain({ x, z, width }: { x: number; z: number; width: number }) {
  const geometry = useMemo(() => {
    const g = new PlaneGeometry(width, H - 0.25, Math.round(width * 60), 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 34) * 0.035 + Math.sin(p.getX(i) * 11) * 0.012);
    g.computeVertexNormals();
    return g;
  }, [width]);
  return (
    <mesh geometry={geometry} position={[x, (H - 0.25) / 2 + 0.05, z]}>
      <meshStandardMaterial color="#8d97a6" roughness={0.95} side={DoubleSide} />
    </mesh>
  );
}

export function RoomEnvironment() {
  const tiles = useMemo(() => {
    const t = floorTiles();
    t.repeat.set(W / 1.2, D / 1.2);
    return t;
  }, []);
  const lights = useMemo(() => [-9.6, -7.2, -4.8, -2.4, 0, 2.4, 4.8].flatMap((z) => [-2.2, 0, 2.2].map((x) => [x, z] as const)), []);

  return (
    <group>
      <Reflections />
      <hemisphereLight args={['#eaf2ff', '#8a8a90', 0.55]} />
      <directionalLight
        position={[1.2, 7, 2]}
        intensity={1.25}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
      />

      <mesh rotation-x={-Math.PI / 2} position={[0, 0, MID]} receiveShadow>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial map={tiles} roughness={0.22} metalness={0.05} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, H, MID]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color="#e9e9e6" roughness={0.95} emissive="#6c6c6a" />
      </mesh>
      {lights.map(([x, z]) => (
        <mesh key={`${x}:${z}`} rotation-x={Math.PI / 2} position={[x, H - 0.006, z]}>
          <planeGeometry args={[0.6, 1.2]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
      ))}

      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh rotation-y={-side * (Math.PI / 2)} position={[side * ROOM.halfWidth, H / 2, MID]} receiveShadow>
            <planeGeometry args={[D, H]} />
            <meshStandardMaterial color="#e4e2dc" roughness={0.9} />
          </mesh>
          <mesh position={[side * (ROOM.halfWidth - 0.008), 0.05, MID]}>
            <boxGeometry args={[0.016, 0.1, D]} />
            <meshStandardMaterial color="#6d7178" />
          </mesh>
        </group>
      ))}
      {/* the far wall, with the big window cut into it */}
      {[
        [0, WINDOW.y0 / 2, W, WINDOW.y0],
        [0, (WINDOW.y1 + H) / 2, W, H - WINDOW.y1],
        [(-ROOM.halfWidth + WINDOW.x0) / 2, (WINDOW.y0 + WINDOW.y1) / 2, WINDOW.x0 + ROOM.halfWidth, WINDOW.y1 - WINDOW.y0],
        [(ROOM.halfWidth + WINDOW.x1) / 2, (WINDOW.y0 + WINDOW.y1) / 2, ROOM.halfWidth - WINDOW.x1, WINDOW.y1 - WINDOW.y0],
      ].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, ROOM.back - 0.15]} receiveShadow>
          <boxGeometry args={[w, h, 0.3]} />
          <meshStandardMaterial color="#dcd9d1" roughness={0.9} />
        </mesh>
      ))}
      <WindowFrame />
      <WinterView />
      <ChristmasTree />
      <pointLight position={[(WINDOW.x0 + WINDOW.x1) / 2, 2.2, ROOM.back + 1.4]} color="#cfe0ff" intensity={5} distance={10} decay={2} />
      {/* the near wall, with the doorway to the speaking room */}
      {[
        [(-ROOM.halfWidth + DOOR.x - DOOR.width / 2) / 2, H / 2, ROOM.halfWidth + DOOR.x - DOOR.width / 2, H],
        [(ROOM.halfWidth + DOOR.x + DOOR.width / 2) / 2, H / 2, ROOM.halfWidth - DOOR.x - DOOR.width / 2, H],
        [DOOR.x, (DOOR.height + H) / 2, DOOR.width, H - DOOR.height],
      ].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, ROOM.front + 0.15]} receiveShadow>
          <boxGeometry args={[w, h, 0.3]} />
          <meshStandardMaterial color="#dcd9d1" roughness={0.9} />
        </mesh>
      ))}
      <Door />
      <Suspense fallback={null}><SpeakingRoom /></Suspense>

      <Curtain x={-3.4} z={ROOM.front - 0.08} width={1.6} />
      <Curtain x={3.4} z={ROOM.front - 0.08} width={1.6} />

      <mesh position={[(WINDOW.x0 + WINDOW.x1) / 2, (WINDOW.y1 + H) / 2, ROOM.back + 0.015]}>
        <planeGeometry args={[1.6, 0.4]} />
        <meshBasicMaterial map={sign()} toneMapped={false} />
      </mesh>

      {/* over the door to the speaking room, facing the aisle */}
      <mesh position={[DOOR.x, 2.62, ROOM.front - 0.004]} rotation-y={Math.PI}>
        <planeGeometry args={[1.8, 0.45]} />
        <meshBasicMaterial map={boothSign()} toneMapped={false} />
      </mesh>

      {GLASS.map((g) => (
        <Glass key={g.x} position={[g.x, 1.15, g.z]} width={g.width} height={2.3} />
      ))}
      <Glass position={[BOOTH.minX, 1.15, (BOOTH.minZ + BOOTH.maxZ) / 2]} width={BOOTH.maxZ - BOOTH.minZ} height={2.3} rotation={Math.PI / 2} />
      <Glass position={[(BOOTH.minX + BOOTH.maxX) / 2, 1.15, BOOTH.maxZ]} width={BOOTH.maxX - BOOTH.minX} height={2.3} />
    </group>
  );
}
