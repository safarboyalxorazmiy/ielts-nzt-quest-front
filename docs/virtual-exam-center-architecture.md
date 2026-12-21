# Virtual examination room: architecture

The room is a separate website, **quest.nzt48.uk** (this repository), that uses the NZT48 API (`ielts-nzt-back`, api.nzt48.uk) for everything that matters: accounts, Premium, the mock test and the stations. It builds no second exam engine and no second payment system.

```
 quest.nzt48.uk (this repo)                api.nzt48.uk (ielts-nzt-back)            nzt48.uk (ielts-nzt-front)
 ───────────────────────────               ──────────────────────────────           ───────────────────────────
 login  ───────────────────────────────▶  /v1/auth/*  (same accounts)
 room, stations  ──────────────────────▶  /v1/room, /v1/room/reserve|heartbeat|release
 payment gate  ────────────────────────▶  /v1/billing, /v1/billing/checkout ─▶ Payme / CLICK / Dodo (Visa, Mastercard)
 Start exam  ──────────────────────────▶  /v1/fullmock {scoped_sections, seat}
        └─ opens in a new tab ─────────────────────────────────────────────────────────▶ /app/tests?sitting=ID&stage=PATH
                                                                                           (the existing exam screens:
                                                                                            timers, autosave, submission)
```

## Who decides what

| Thing | Decided by | Notes |
|---|---|---|
| Who may enter the room | the API (bearer token, as on nzt48.uk) | Token kept per origin in `localStorage` (`nzt.quest.token`). |
| Which stations are free, reserved, occupied, closed | the API (`nzt/seats.py`, table `seat_reservations`) | The page only displays what the last answer said. A click on a taken station is refused locally *and* by the server. |
| Whether a learner may sit a full mock | the API (`locks.check_full_mock`, the same check as nzt48.uk) | The room answers 402 `premium` to a free learner who tries to hold a station or start. |
| Whether a payment happened | the payment company's callback to the API | The page only polls the order. Nothing in the page, or in the address a payment returns to, can unlock anything. |
| The exam itself | the existing exam screens on nzt48.uk | Unchanged. This repository does not touch them. |

## Stations (backend)

* 15 stations, numbered 1–15. State per station: `available`, `mine`, `reserved` (another learner holds it), `occupied` (another learner's mock is running), `unavailable` (switched off by an admin: `PUT /v1/admin/room {off:[…]}`). Other learners are never identified; an occupied station carries only a number (0–7) that picks which avatar sits there.
* **Atomic reservation.** `seat_reservations` has two partial unique indexes over live rows (`seat`, and `user_id`): at most one live row per station and per learner, so two simultaneous requests cannot both win. Tested with 12 threads on one station: exactly one 200, eleven 409.
* **Expiry and renewal.** A hold lasts 120 s and is renewed by every heartbeat (the server tells the page how often: 30 s), up to 15 minutes in all. A running test keeps its station while heartbeats arrive, and for 15 minutes after the last one, so a lost connection or a refresh does not lose a station mid-test. Sweeping is done on every read, so nothing depends on a background job. All settings are env vars `NZT_SEAT_*` (`nzt/config.py`).
* **Ownership.** Only the holder can release (403 `not_yours`); moving to another station moves the hold; starting needs the hold (409 `seat_lost`).
* **Release.** Standing up (held only), expiry, finishing the sitting (all four bands recorded, or the sitting closed), abandoning it from either site, account deletion.
* **The test.** `POST /v1/fullmock {scoped_sections:true, seat}` is the ordinary start (same body nzt48.uk sends) plus the station; in one transaction it checks the hold, starts or resumes the full mock, and turns the hold into an `occupied` row tied to that sitting. A learner who is already mid-test cannot swap stations.
* **Transport.** The API has no WebSockets (stdlib HTTP server), so the page polls `GET /v1/room` every 4 s while visible (12 s while the exam tab is open) and posts a heartbeat every 30 s, and at once when the tab becomes visible or the network comes back. The heartbeat also tells the page that its test finished or its hold ran out.

## Lifecycle in the page

`src/exam/store.ts` (Zustand) holds the phase: `walking → reserving → approaching → seated → starting → inExam → leaving → walking`.

1. Login (password, emailed code, or Telegram), then `GET /v1/room`. A page refresh with a station held returns to that station.
2. Walk, look, hover a station. Click / tap / **E** → `choose(seat)`. Free station: `POST /v1/room/reserve`. Free-plan learner: the payment gate.
3. The camera flies to the aisle, then sits (about 2.4 s). The chair slides out and in.
4. At the desk: **Start exam** opens a blank tab *from the click* (so pop-up blockers allow it), calls `POST /v1/fullmock`, and points the tab at `https://nzt48.uk/app/tests?sitting=ID&stage=PATH`, the address nzt48.uk's own Start button uses.
5. While the test runs the 3D scene stops drawing (`frameloop="demand"`) and the page only polls and heartbeats, so the room cannot slow the test. Closing the room's tab does not end the test; the station is held for up to 15 minutes without heartbeats.
6. When the room sees the sitting finished it shows the bands and the camera returns to the aisle. The station is free again.

## Scene (`src/three/`)

* `ExamRoom` (R3F canvas, adaptive DPR via `PerformanceMonitor`, shadows only on desktop), `RoomEnvironment` (shell, ceiling lights, glass partitions, curtains, supervisor's booth, door), `ExaminationStations` (desks, partitions, monitors, keyboards, mice, headphones and chairs as **instanced meshes**, one draw call per material for the whole room; per-station screens, wall number plates, floor rings), `HumanAvatar` + `avatarAnimation`, `PlayerController` (walk, look, picking), `CameraController` (walk-up, sit, stand), `layout.ts` (every position, collision and picking: pure functions, unit tested).
* Only stations with a **real** occupant get an avatar (`state: occupied` from the API). Nothing is invented.
* Avatars load one by one after the room; the model/animation files are cached by `useGLTF`.
* Room textures, number plates, screens and the sign are painted on canvases at runtime; reflections come from three.js's built-in `RoomEnvironment` through PMREM. There is no HDR or image file to download.

## Controls

Desktop: W A S D / arrows (Shift to hurry), mouse look with pointer lock (click the room; Esc releases; dragging works without it), click a station, **E** to sit at the station you face or stand up. Phone/tablet: thumb stick, drag to look, tap a station or the action button; **Seats** opens a 2D plan on every device. The controls guide shows on the first visit and reopens with **?**.

## Fallbacks

No WebGL2, or the WebGL context is lost, or an error is thrown while drawing: the room becomes a 2D plan of the 15 stations (`SeatSelector`) with the same reservation, payment and exam steps. The learner can also switch **2D/3D** by hand.

## Known limits

* 15 stations means at most 15 learners in the room at once. nzt48.uk's own Start button is unaffected and not limited.
* Polling gives a station-state delay of up to 4 s. A "taken" station is always caught by the server at reserve time.
* A phone that puts the tab to sleep stops heartbeating; its station is released 15 minutes later (the test itself stays open).
* The frame rate (60 FPS target) has been checked only in a software renderer in CI-like conditions; see `VIRTUAL_EXAM_CENTER_PROGRESS.md`.

## Restrooms

The hall has one restroom door. It opens into a lobby (`LOBBY` in `layout.ts`), where two doors lead to the men's and the women's (`RESTROOMS`), which mirror each other. `Restroom.tsx` draws them from the shared materials in `finishes.ts` and the shapes in `shapes.tsx`.

* Nothing past the hall is drawn while its door is shut (`rest.shown`), and only the restroom the visitor is in once they are inside.
* `Mirror.tsx` renders the scene a second time, only for the room the visitor stands in. The visitor's body is on `MIRROR_LAYER` (mirrors only); in their own view they have no arms or hands.
* The number of lamps never changes: adding or hiding one makes three.js rebuild every material.
