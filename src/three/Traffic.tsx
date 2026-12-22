/** The cars going by, drawn from roadRules.ts: two shapes, many of each, with their lamps and brake lights. */
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { AdditiveBlending, BoxGeometry, type BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, InstancedMesh, type Material, type Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, SRGBColorSpace } from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ASSETS } from './assets';
import { reflecting } from './cityAir';
import { under } from './cityLook';
import { sky, useDay } from './day';
import { M } from './finishes';
import { cityShown, onTheRoad } from './Citizens';
import { CITY, inStreet, LANES, onRoad } from './layout';
import { pose } from './pose';
import { sfx } from './sound';
import { cars, drive } from './roadRules';

const SIZE = [1.12, 1.13, 1];
/** One car in one piece: the paintwork is left white for each car's own colour, and everything else is told apart by `part`. */
interface Axle { geometry: BufferGeometry; y: number; ahead: number }
function whole(scene: Object3D): { paint: BufferGeometry; rest: BufferGeometry; glass: BufferGeometry; axles: Axle[] } {
  const paint: BufferGeometry[] = [], rest: BufferGeometry[] = [], glass: BufferGeometry[] = [], wheels: BufferGeometry[][] = [[], []];
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    const m = o as Mesh; if (!m.isMesh) return;
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld), name = (m.material as Material).name;
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (name === 'Windows') { glass.push(g); return; }
    if (name === 'White' || name === 'LightBlue') { paint.push(g); return; }
    const c = new Color(/Head/.test(name) ? '#dfe6ea' : /Tail/.test(name) ? '#8d1016' : name === 'Grey' ? '#8b8f94' : '#141517'), n = g.attributes.position.count;
    g.setAttribute('color', new Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3));
    let up: Object3D | null = m, wheel = -1; for (; up; up = up.parent) if (/Wheel/.test(up.name)) wheel = /Back/.test(up.name) ? 0 : 1;
    if (wheel >= 0) wheels[wheel].push(g); else rest.push(g);
  });
  return { paint: toCreasedNormals(mergeGeometries(paint)!, 0.62), rest: mergeGeometries(rest)!, glass: toCreasedNormals(mergeGeometries(glass)!, 0.9), axles: wheels.map((w) => {
    const g = mergeGeometries(w)!; g.computeBoundingBox(); const b = g.boundingBox!, y = (b.min.y + b.max.y) / 2, z = (b.min.z + b.max.z) / 2;
    return { geometry: g.translate(0, -y, -z), y, ahead: z };   // turning about its own middle
  }) };
}

/** Uzbek number plates, eight of them one under another; each car shows one. */
function plateMat() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 110 * 8; const g = c.getContext('2d')!;
  ['777 AAA', '482 KBA', '915 OCA', '036 TEA', '208 MNA', '651 PXA', '340 ZDA', '129 HLA'].forEach((n, i) => {
    const y = i * 110; g.fillStyle = '#f4f4f1'; g.fillRect(0, y, 512, 110); g.strokeStyle = '#17181a'; g.lineWidth = 5; g.strokeRect(5, y + 5, 502, 100); g.beginPath(); g.moveTo(112, y + 5); g.lineTo(112, y + 105); g.stroke();
    g.fillStyle = '#17181a'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = '700 74px "Helvetica Neue", Arial, sans-serif'; g.fillText('01', 60, y + 59); g.fillText(n, 282, y + 59);
    g.font = '700 26px Arial, sans-serif'; g.fillStyle = '#1b7fc4'; g.fillRect(452, y + 26, 44, 9); g.fillStyle = '#2e9d4f'; g.fillRect(452, y + 45, 44, 9); g.fillStyle = '#17181a'; g.fillText('UZ', 474, y + 80);
  });
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.anisotropy = 8;
  const m = under(new MeshStandardMaterial({ map, roughness: 0.5 }));
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.y = (vMapUv.y + float(gl_InstanceID % 8)) / 8.0;'); };
  return m;
}

export function Traffic() {
  const models = [useGLTF(ASSETS.car(0)), useGLTF(ASSETS.car(1))];
  const o = useMemo(() => new Object3D(), []);
  const parts = useMemo(() => {
    const body = reflecting(new MeshPhysicalMaterial({ roughness: 0.42, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.06 }), 0.9), trim = reflecting(new MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.3 }), 0.7), pane = reflecting(new MeshStandardMaterial({ color: '#10161a', roughness: 0.04, metalness: 0.55 }), 1.5);
    const kinds = [0, 1].map((k) => { const { paint, rest, glass, axles } = whole(models[k].scene), n = cars.filter((c) => c.kind === k).length; return { shell: [new InstancedMesh(paint, body, n), new InstancedMesh(rest, trim, n), new InstancedMesh(glass, pane, n)], axles: axles.map((a) => ({ ...a, mesh: new InstancedMesh(a.geometry, trim, n) })) }; });
    const beam = M.halo.clone(); beam.color.set('#ffeccb'); beam.blending = AdditiveBlending;
    const all = {
      kinds, beam, body,
      front: new InstancedMesh(new BoxGeometry(0.3, 0.09, 0.03), new MeshBasicMaterial({ color: '#fff4dc', toneMapped: false }), cars.length * 2),
      back: new InstancedMesh(new BoxGeometry(0.3, 0.09, 0.03), new MeshBasicMaterial({ toneMapped: false }), cars.length * 2),
      beams: new InstancedMesh(new PlaneGeometry(3.4, 8).rotateX(-Math.PI / 2), beam, cars.length),
      plates: [1, -1].map(() => new InstancedMesh(new PlaneGeometry(0.52, 0.112), plateMat(), cars.length)),
      shade: new InstancedMesh(new PlaneGeometry(2.7, 5.4).rotateX(-Math.PI / 2), M.contact, cars.length),
    };
    const seen = [0, 0];
    cars.forEach((c) => c.kind !== 2 && kinds[c.kind].shell[0].setColorAt(seen[c.kind]++, new Color(c.paint)));
    const each = [...kinds.flatMap((k) => [...k.shell, ...k.axles.map((a) => a.mesh)]), ...all.plates, all.front, all.back, all.shade, all.beams];
    each.forEach((m) => { m.frustumCulled = false; });
    return { ...all, each };
  }, [models[0].scene, models[1].scene]);
  const colour = useMemo(() => new Color(), []);

  useFrame((_, delta) => {
    if (!cityShown()) return;
    const out = pose.level === 0 && inStreet(pose.x, pose.z);
    const cross = drive(Math.min(delta, 0.05), out ? [...onTheRoad(), pose] : onTheRoad());
    if (cross && out && onRoad(pose.z) && Math.abs(cross.x - pose.x) < 9) sfx.horn();
    const dark = sky(useDay.getState().h).dark, n = [0, 0];
    parts.beam.opacity = 0.55 * dark; parts.body.color.set('#ffffff').lerp(colour.set('#7f88a6'), dark);
    parts.front.visible = parts.beams.visible = dark > 0.1;
    cars.forEach((c, i) => {
      const { z, dir } = LANES[c.lane], s = SIZE[c.kind], put = (m: InstancedMesh, k: number, ahead: number, side: number, y: number, size = 1, roll = 0, back = false) => {
        o.position.set(c.x + ahead * dir, CITY.road + y, z + side); o.rotation.set(roll, (dir * Math.PI) / 2 + (back ? Math.PI : 0), 0, 'YXZ'); o.scale.setScalar(size); o.updateMatrix(); m.setMatrixAt(k, o.matrix);
      };
      if (c.kind === 2) {   // a bus has its own body: only its headlights' beam is drawn here
        put(parts.beams, i, c.long / 2 + 3.6, 0, 0.02);
        for (const m of [parts.shade, ...parts.plates]) put(m, i, 0, 0, 0, 0);
        for (const m of [parts.front, parts.back]) for (const j of [0, 1]) put(m, i * 2 + j, 0, 0, 0, 0);
        return;
      }
      const k = n[c.kind]++;
      parts.kinds[c.kind].shell.forEach((m) => put(m, k, 0, 0, 0.02, s));
      parts.kinds[c.kind].axles.forEach((a) => put(a.mesh, k, a.ahead * s, 0, a.y * s + 0.02, s, (c.x * dir) / (0.28 * s)));
      put(parts.shade, i, 0, 0, 0.012); put(parts.beams, i, c.long / 2 + 3.6, 0, 0.02);
      const nose = c.kind ? 1.6 : 1.83, tail = c.kind ? 1.5 : 1.86, high = c.kind ? 0.45 : 0.5;
      put(parts.plates[0], i, (c.kind ? 1.672 : 1.905) * s, 0, 0.3 * s); put(parts.plates[1], i, -(c.kind ? 1.655 : 2.035) * s, 0, (c.kind ? 0.42 : 0.5) * s, 1, 0, true);
      [-1, 1].forEach((q, j) => {
        put(parts.front, i * 2 + j, nose * s, q * 0.52 * s, high * s, dark > 0.1 ? 1 : 0); put(parts.back, i * 2 + j, -tail * s, q * 0.5 * s, (c.kind ? 0.64 : 0.77) * s);
        parts.back.setColorAt(i * 2 + j, colour.setRGB(c.brakes ? 1.4 : 0.12 + 0.4 * dark, 0.02, 0.03));
      });
    });
    parts.each.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    if (parts.back.instanceColor) parts.back.instanceColor.needsUpdate = true;
  });
  return <>{parts.each.map((m, i) => <primitive key={i} object={m} />)}</>;
}
