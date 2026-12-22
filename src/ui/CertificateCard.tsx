/** The certificate held up to read: save it as a picture, or share it from a phone. */
import { useEffect, useMemo, useState } from 'react';
import { useCertificate } from '../exam/certificate';
import { Icon } from './Icon';

export function CertificateCard() {
  const { open, canvas, mock } = useCertificate();
  const [file, setFile] = useState<File | null>(null);
  const close = () => useCertificate.setState({ open: false });
  // The picture is made ready before anything is pressed: a phone only allows sharing straight from the tap.
  useEffect(() => {
    setFile(null);
    if (!open || !canvas || !mock) return;
    let live = true;
    canvas.toBlob((b) => { if (live && b) setFile(new File([b], `mock-test-certificate-${mock.at.slice(0, 10)}.png`, { type: 'image/png' })); }, 'image/png');
    return () => { live = false; };
  }, [open, canvas, mock]);
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.code === 'Escape') close(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open]);
  if (!open || !mock) return null;
  const share = file && navigator.canShare?.({ files: [file] });
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Your certificate" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <section className="certificate">
        {url ? <img src={url} alt={`Mock test certificate: overall band ${mock.overall.toFixed(1)}`} /> : <p className="certwait">Preparing your certificate…</p>}
        <div className="certbar">
          {url && file && <a className="primary" href={url} download={file.name} autoFocus><Icon name="card" /> Save picture</a>}
          {share && <button className="primary" onClick={() => void navigator.share({ files: [file], title: 'My IELTS mock test' }).catch(() => undefined)}><Icon name="arrow" /> Share</button>}
          <button className="ghost" onClick={close}>Close</button>
        </div>
      </section>
    </div>
  );
}
