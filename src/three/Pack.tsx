/** The packet in the visitor's view: it comes up, its lid tips back, a cigarette slides out of the row and goes to the lips, and a lighter
 *  is held to it. smoke.ts has the times; Cigarette.tsx places the cigarette itself with `stickAt`. */
import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { CanvasTexture, Euler, Group, InstancedMesh, type Material, Matrix4, Mesh, MeshStandardMaterial, Quaternion, SRGBColorSpace, Vector3 } from 'three';
import { BOX, BRANDS, type Face, packFace } from './packs';
import { Lighter, type LighterParts } from './Lighter';
import { FLAME_OUT, LIGHTER_GONE, smoke, TAKE } from './smoke';
import { useShop } from './shop';

const { w: W, h: H, d: D, lid: LID } = BOX, BODY = H - LID, THICK = 0.0006;
const ease = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); }, span = (t: number, a: number, b: number) => ease((t - a) / (b - a));
/** The places in the box: three rows of seven, six and seven. */
const PLACES = [7, 6, 7].flatMap((n, row) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * 0.0076, (1 - row) * 0.0068] as const));
const PULL = 9;   // from the middle row, near the front

const at = new Vector3(), turn = new Quaternion(), from = new Vector3(), over = new Vector3(), qa = new Quaternion(), e = new Euler();
/** Where the packet is held, `t` seconds after it was reached for, in front of the eye. */
function packAt(t: number) {
  const up = span(t, 0, TAKE.up) * (1 - span(t, TAKE.away, TAKE.away + 0.5));
  at.set(0.028, -0.058 - 0.17 * (1 - up), -0.215); turn.setFromEuler(e.set(0.62 - 0.35 * (1 - up), -0.3 + 0.12 * Math.sin(t * 1.4), 0.05));
}
/** The cigarette on its way from the box to the lips, which are at `lips`, `tilt`. True while it is on that way. */
export function stickAt(t: number, lips: Vector3, tilt: Quaternion, p: Vector3, q: Quaternion) {
  packAt(t);
  const [x, z] = PLACES[PULL], rise = span(t, TAKE.open, TAKE.out) * 0.062;
  from.set(x, BODY - H / 2 + 0.011 + rise, z).applyQuaternion(turn).add(at);
  qa.setFromEuler(e.set(-Math.PI / 2, 0, 0)).premultiply(turn);
  const k = span(t, TAKE.out, TAKE.lips);
  over.lerpVectors(from, lips, k); over.y += Math.sin(k * Math.PI) * 0.018; over.z -= Math.sin(k * Math.PI) * 0.03;
  p.copy(over); q.copy(qa).slerp(tilt, k);
}

/** The cigarette's far end, from the eye: Cigarette.tsx keeps it up to date. */
export const tipAt = new Vector3(0.046, -0.06, -0.16);
/** The chin comes up to meet the flame. */
export const raised = (t: number) => span(t, TAKE.lips - 0.2, TAKE.lighter) * (1 - span(t, TAKE.lit + FLAME_OUT, TAKE.lit + LIGHTER_GONE + 0.2));
/** How hard the flame is being drawn into the tip: two pulls. */
export const drawn = (t: number) => Math.max(t > TAKE.touch && t < TAKE.touch + 0.42 ? Math.sin(((t - TAKE.touch) / 0.42) * Math.PI) * 0.8 : 0, t > TAKE.touch + 0.42 && t < TAKE.lit + 0.45 ? Math.sin(((t - TAKE.touch - 0.42) / (TAKE.lit + 0.03 - TAKE.touch)) * Math.PI) : 0, 0);

export function Pack() {
  const camera = useThree((s) => s.camera), root = useRef<Group>(null), box = useRef<Group>(null), lid = useRef<Group>(null), row = useRef<InstancedMesh>(null), lighter = useRef<Group>(null), fire = useRef<LighterParts>(null);
  const brand = useShop((s) => s.brand), kind = useShop((s) => s.lighter) ?? 0;
  const skin = useMemo(() => {
    const face = (f: Face, v0: number, v1: number) => { const t = new CanvasTexture(packFace(brand, f)); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; t.repeat.y = v1 - v0; t.offset.y = v0; return new MeshStandardMaterial({ map: t, roughness: 0.32 }); };
    const cut = BODY / H, white = new MeshStandardMaterial({ color: '#f2f0ea', roughness: 0.8 });
    // the six sides of a box, in three's order: right, left, top, bottom, front, back
    return { body: [face('side', 0, cut), face('side', 0, cut), white, white, face('front', 0, cut), face('front', 0, cut)], lid: [face('side', cut, 1), face('side', cut, 1), face('top', 0, 1), white, face('front', cut, 1), face('front', cut, 1)], white, dark: new MeshStandardMaterial({ color: '#6b655a', roughness: 1 }), foil: new MeshStandardMaterial({ color: brand === 1 || brand === 2 ? '#d9b765' : '#d5d7da', metalness: 0.85, roughness: 0.35 }), tip: new MeshStandardMaterial({ color: BRANDS[brand].tip, roughness: 0.9 }) };
  }, [brand]);
  useLayoutEffect(() => {
    // drawn after everything else, over a cleared depth buffer (see Cigarette.tsx)
    root.current?.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.renderOrder = 1001; m.frustumCulled = false; [m.material].flat().forEach((x) => { (x as Material).transparent = true; }); } });
  }, [skin, kind]);
  useFrame(({ clock }) => {
    const g = root.current, b = box.current; if (!g || !b || !lid.current || !row.current || !lighter.current) return;
    const on = smoke.taking !== null || (smoke.at !== null && clock.elapsedTime - smoke.at < LIGHTER_GONE);
    g.visible = on; if (!on) return;
    const t = smoke.taking !== null ? clock.elapsedTime - smoke.taking : TAKE.lit + clock.elapsedTime - smoke.at!;
    g.position.copy(camera.position); g.quaternion.copy(camera.quaternion);
    packAt(t); b.position.copy(at); b.quaternion.copy(turn); b.visible = t < TAKE.away + 0.5;
    lid.current.rotation.x = -2.1 * span(t, TAKE.up * 0.75, TAKE.open + 0.05) * (1 - span(t, TAKE.out + 0.15, TAKE.away));
    // those left in the box, and the empty places where others were
    const left = useShop.getState().left, m = new Matrix4(), order = [PULL, ...PLACES.keys()].filter((v, i, a) => a.indexOf(v) === i);
    order.forEach((p, i) => { const gone = i === 0 ? t >= 0 : i > left; m.makeScale(gone ? 0 : 1, gone ? 0 : 1, gone ? 0 : 1); m.setPosition(PLACES[p][0], BODY - H / 2 + 0.001, PLACES[p][1]); row.current!.setMatrixAt(p, m); });
    row.current.instanceMatrix.needsUpdate = true;
    // the lighter: up to just under the tip, struck twice, the flame brought to the tip and drawn into it, and away
    const near = span(t, TAKE.lips - 0.05, TAKE.lighter) * (1 - span(t, TAKE.lit + FLAME_OUT + 0.1, TAKE.lit + LIGHTER_GONE)), close = span(t, TAKE.strike + 0.12, TAKE.touch) * (1 - span(t, TAKE.lit + 0.3, TAKE.lit + FLAME_OUT + 0.1));
    const struck = t >= TAKE.strike ? t - TAKE.strike : t - TAKE.miss, now = clock.elapsedTime, jerk = struck >= 0 && struck < 0.1 ? Math.sin((struck / 0.1) * Math.PI) : 0;
    lighter.current.visible = near > 0.01;
    lighter.current.position.set(tipAt.x + 0.012 * (1 - close) + 0.05 * (1 - near) + Math.sin(now * 2.3) * 0.0004, tipAt.y - 0.0205 - 0.01 * (1 - close) - 0.13 * (1 - near) - jerk * 0.0016, tipAt.z + 0.001);
    lighter.current.rotation.set(0.06, -0.42, -0.07 * near - 0.5 * (1 - near) + jerk * 0.05);
    const burn = t < TAKE.strike + 0.03 ? 0 : Math.min(1, (t - TAKE.strike - 0.03) / 0.16) * (1 + 0.25 * Math.max(0, 1 - (t - TAKE.strike) / 0.35)) * (t < TAKE.lit + FLAME_OUT - 0.05 ? 1 : Math.max(0, 1 - (t - TAKE.lit - FLAME_OUT + 0.05) / 0.06));
    fire.current?.set({ open: span(t, TAKE.lighter - 0.2, TAKE.lighter - 0.02) * (1 - span(t, TAKE.lit + FLAME_OUT, TAKE.lit + FLAME_OUT + 0.12)), wheel: -2.4 * (span(t, TAKE.miss, TAKE.miss + 0.08) + span(t, TAKE.strike, TAKE.strike + 0.08)), flame: burn * (1 - 0.1 * drawn(t)), lean: -0.45 * drawn(t), spark: struck, now });
  });   // never above 0: that would stop the scene being drawn by itself
  const y0 = -H / 2;
  return (
    <group ref={root} visible={false}>
      <mesh position={[0, 0, -0.4]} onBeforeRender={(gl) => gl.clearDepth()} ref={(m) => { if (m) queueMicrotask(() => { m.renderOrder = 1000; }); }}><planeGeometry args={[0.001, 0.001]} /><meshBasicMaterial opacity={0} depthWrite={false} colorWrite={false} /></mesh>
      <group ref={box}>
        {/* the box: four walls, open at the top, with foil inside and a white collar that the lid shuts over */}
        {([[W / 2, 0, D, Math.PI / 2, 0], [-W / 2, 0, D, -Math.PI / 2, 1], [0, D / 2, W, 0, 4], [0, -D / 2, W, Math.PI, 5]] as const).map(([x, z, wide, a, i]) => <mesh key={i} position={[x, y0 + BODY / 2, z]} rotation-y={a} material={skin.body[i]}><planeGeometry args={[wide, BODY]} /></mesh>)}
        <mesh position={[0, y0, 0]} rotation-x={Math.PI / 2} material={skin.white}><planeGeometry args={[W, D]} /></mesh>
        <mesh position={[0, y0 + BODY - 0.005, 0]} rotation-x={-Math.PI / 2} material={skin.dark}><planeGeometry args={[W, D]} /></mesh>
        <mesh position={[0, y0 + BODY + 0.0035, D / 2 - 0.0012]} material={skin.white}><boxGeometry args={[W - 0.002, 0.011, THICK]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[s * (W / 2 - 0.0014), y0 + BODY + 0.002, 0.002]} material={skin.white}><boxGeometry args={[THICK, 0.009, D - 0.006]} /></mesh>)}
        <mesh position={[0, y0 + BODY + 0.0005, -D / 2 + 0.0018]} material={skin.foil}><boxGeometry args={[W - 0.004, 0.012, THICK]} /></mesh>
        <instancedMesh ref={row} args={[undefined, undefined, PLACES.length]} material={skin.tip}><cylinderGeometry args={[0.0036, 0.0036, 0.018, 14]} /></instancedMesh>
        <group ref={lid} position={[0, y0 + BODY, -D / 2]}>
          {([[W / 2, D / 2, D, Math.PI / 2, 0], [-W / 2, D / 2, D, -Math.PI / 2, 1], [0, D, W, 0, 4], [0, 0, W, Math.PI, 5]] as const).map(([x, z, wide, a, i]) => (
            <group key={i} position={[x, LID / 2, z]} rotation-y={a}><mesh material={skin.lid[i]}><planeGeometry args={[wide, LID]} /></mesh><mesh rotation-y={Math.PI} material={skin.white}><planeGeometry args={[wide, LID]} /></mesh></group>
          ))}
          <mesh position={[0, LID, D / 2]} rotation-x={-Math.PI / 2} material={skin.lid[2]}><planeGeometry args={[W, D]} /></mesh>
          <mesh position={[0, LID - 0.0002, D / 2]} rotation-x={Math.PI / 2} material={skin.white}><planeGeometry args={[W, D]} /></mesh>
        </group>
      </group>
      <group ref={lighter}><Lighter kind={kind} parts={fire} /></group>
    </group>
  );
}
