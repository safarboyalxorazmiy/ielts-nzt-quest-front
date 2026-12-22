import { MAIN_URL } from '../api/client';
import { bandText } from '../exam/sections';
import { useCertificate } from '../exam/certificate';
import { useSession } from '../auth/session';
import { useRoom } from '../exam/store';

export function ResultCard() {
  const result = useRoom((s) => s.result);
  const close = useRoom((s) => s.closeResult);
  if (!result) return null;
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Mock result">
      <section className="card result">
        <p className="eyebrow">Mock test complete</p>
        <h2>Overall band {bandText(result.overall)}</h2>
        <dl className="bands">
          {Object.entries(result.bands).map(([skill, band]) => (
            <div key={skill}><dt>{skill}</dt><dd>{bandText(band)}</dd></div>
          ))}
        </dl>
        <p className="quiet small">These are practice estimates. <a href={`${MAIN_URL}/app/tests`} target="_blank" rel="noreferrer">See the details on nzt48.uk</a>.</p>
        <button className="primary" autoFocus onClick={() => {
          const { user } = useSession.getState();
          if (user) void useCertificate.getState().draw(user, result);
          useCertificate.setState({ open: true });
          close();
        }}>See your certificate</button>
        <button className="plain" onClick={close}>Back to the room</button>
      </section>
    </div>
  );
}
