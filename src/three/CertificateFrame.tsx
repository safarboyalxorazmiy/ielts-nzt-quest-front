/** A framed certificate in the hall: the visitor's own latest one, or an empty one waiting for their first full mock. */
import { useEffect, useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { drawCertificate, PAPER, useCertificate } from '../exam/certificate';
import { M } from './finishes';
import { CERTIFICATE } from './layout';
import { Box, Sheet } from './shapes';

export function CertificateFrame() {
  const own = useCertificate((s) => s.canvas);
  const map = useMemo(() => {
    let canvas = own;
    if (!canvas) { canvas = document.createElement('canvas'); drawCertificate(canvas, null); }
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    return t;
  }, [own]);
  useEffect(() => () => map.dispose(), [map]);
  const w = 0.86, h = (w * PAPER.height) / PAPER.width;
  return (
    <group position={[CERTIFICATE.x, 1.6, CERTIFICATE.z]}>
      <Box at={[0, 0, 0.015]} size={[w + 0.12, h + 0.12, 0.03]} mat={M.black} />
      <mesh position={[0, 0, 0.032]}><planeGeometry args={[w, h]} /><meshBasicMaterial map={map} color="#e9e7e2" toneMapped={false} /></mesh>
      {/* a picture light over it */}
      <Box at={[0, h / 2 + 0.13, 0.09]} size={[0.5, 0.025, 0.05]} mat={M.black} />
      <Box at={[0, h / 2 + 0.115, 0.09]} size={[0.46, 0.008, 0.03]} mat={M.warm} />
      <Sheet at={[0, 0, 0.004]} size={[w + 0.9, h + 0.9]} mat={M.halo} />
    </group>
  );
}
