export function ControlsGuide({ touch, onClose }: { touch: boolean; onClose(): void }) {
  const rows: [string, string][] = touch
    ? [['Left stick', 'Walk'], ['Drag', 'Look around'], ['Tap a station', 'Take it'], ['Action button', 'Sit at the nearest station, or stand up'], ['Seats', 'Pick a station from the plan']]
    : [['W A S D or arrows', 'Walk (Shift to hurry)'], ['Mouse', 'Look around. Click the room to capture the mouse'], ['Click a station', 'Take it'], ['E', 'Sit at the station you face, or stand up'], ['C', 'Outside: light a cigarette, if you bought any'], ['Esc', 'Release the mouse']];
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="How to move">
      <section className="card">
        <h2>How to move</h2>
        <dl className="keys">
          {rows.map(([k, what]) => (
            <div key={k}><dt>{k}</dt><dd>{what}</dd></div>
          ))}
        </dl>
        <p className="quiet small">Numbers on the walls show which stations are free. Only real candidates appear at desks.</p>
        <p className="quiet small">Cat model by <a href="https://poly.pizza/m/DJ9rpAhrh3" target="_blank" rel="noreferrer">J-Toastie</a>, CC BY 3.0, recoloured.</p>
        <button className="primary" autoFocus onClick={onClose}>Got it</button>
      </section>
    </div>
  );
}
