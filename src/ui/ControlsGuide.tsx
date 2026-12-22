export function ControlsGuide({ touch, onClose }: { touch: boolean; onClose(): void }) {
  const rows: [string, string][] = touch
    ? [['Left stick', 'Walk'], ['Drag', 'Look around'], ['Tap a station', 'Take it'], ['Action button', 'Sit at the nearest station, or stand up'], ['Cars and bus', 'Tap to get in. The stick drives; the button lets you out'], ['Passengers', 'Stop by somebody and look at them for a moment'], ['Seats', 'Pick a station from the plan']]
    : [['W A S D or arrows', 'Walk (Shift to hurry)'], ['Mouse', 'Look around. Click the room to capture the mouse'], ['Click a station', 'Take it'], ['E', 'Sit at the station you face, or stand up'], ['E at a car or bus', 'Get in, and out again. W and S drive and brake, A and D steer'], ['Passengers', 'Stop the car by somebody and look at them for a moment'], ['C', 'Outside, driving or on the bus: light a cigarette, if you bought any'], ['Esc', 'Release the mouse']];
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
        <p className="quiet small">Cars and bus, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>, simplified: <a href="https://sketchfab.com/3d-models/lamborghini-aventador-with-interior-36eb1fa54a0d4be695d4cd90c30f4ff1" target="_blank" rel="noreferrer">Lamborghini Aventador</a> by BlackCube, <a href="https://sketchfab.com/3d-models/ferrari-458-italia-57bf6cc56931426e87494f554df1dab6" target="_blank" rel="noreferrer">Ferrari 458 Italia</a> by vicent091036, <a href="https://sketchfab.com/3d-models/148c7b6bf06e44c9ae2bb923ff8b4846" target="_blank" rel="noreferrer">Mercedes-Benz S-Class W222</a> by Ryan.Qin, <a href="https://sketchfab.com/3d-models/6d4ca2cabcee4c6f9980a5b019b01448" target="_blank" rel="noreferrer">BMW 7 Series F01</a> by Savelliy 07, <a href="https://sketchfab.com/3d-models/3a602469d7874d1397efa67182198705" target="_blank" rel="noreferrer">Tesla Model 3</a> by wintrez, <a href="https://sketchfab.com/3d-models/a50e6423aa49488bb1e6936979884748" target="_blank" rel="noreferrer">Kia Optima K5</a> by Savelliy 07, <a href="https://sketchfab.com/3d-models/e0bb09118ab84fe0a0530bd0df2fd74a" target="_blank" rel="noreferrer">Range Rover Evoque</a> by minghauLoh, <a href="https://sketchfab.com/3d-models/8171332b39be45e896a7fdf3c3e66354" target="_blank" rel="noreferrer">Volkswagen Golf R32</a> by Nick Broad, <a href="https://sketchfab.com/3d-models/2070ca6185464d8f9dd44a59e674392b" target="_blank" rel="noreferrer">Lexus SC 300</a> by Lexyc16, <a href="https://sketchfab.com/3d-models/de1ffd344c41481892511f7fd332c136" target="_blank" rel="noreferrer">Porsche 911 Turbo</a> by Lexyc16, <a href="https://sketchfab.com/3d-models/1f614e803fc24946b83bdc2dd9926d62" target="_blank" rel="noreferrer">Rolls-Royce Ghost</a> by kurojishi, <a href="https://sketchfab.com/3d-models/4223fcc87baa4ac58be2910a5367d7d0" target="_blank" rel="noreferrer">Ford Mustang 1967</a> by Nick Broad, <a href="https://sketchfab.com/3d-models/ff8fb2251dfa4bb9979e7022c5a6666c" target="_blank" rel="noreferrer">Nissan Skyline R34 GT-R</a> by Lexyc16, <a href="https://sketchfab.com/3d-models/14fe03d792914d51b6c6250b393c44fd" target="_blank" rel="noreferrer">Generic Town Bus</a> by own.guest.</p>
        <button className="primary" autoFocus onClick={onClose}>Got it</button>
      </section>
    </div>
  );
}
