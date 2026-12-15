# Virtual examination room: progress

Branch `virtual-exam-center` in this repository and in `ielts-nzt-back`. Last updated 2026-12-15.

## Where it stands

| Phase | State |
|---|---|
| 1. Audit of the repositories | Done. `ielts-nzt-front` (static site), `ielts-nzt-back` (Python API, SQLite, no WebSockets) and this repo (empty apart from `prompt.txt`, `Modelfile`). The existing full mock, Premium gate and billing are reused, not rebuilt. |
| 2. Asset research | Done within limits: see `docs/3d-asset-investigation.md`. The reference site could not be reached and the reference photos were not attached. |
| 3. Backend reservations | Done and tested (`ielts-nzt-back`: `nzt/seats.py`, migration 31, 19 new tests, full suite 668 pass). |
| 4. Payment gate | Built on the existing billing. Real payments to completion **not** tested (see `docs/payment-integration.md`). |
| 5. 3D room and controls | Built and checked in a headless browser (screenshots by hand). |
| 6. Avatars | 8 Rocketbox people, seated, with headphones, breathing, looking, typing; only for real occupants. |
| 7. Exam lifecycle | Reserve, walk up, sit, start in the existing exam tab, heartbeat, finish, release. Finishing was checked in the store tests and in the backend, not by sitting a whole mock in a browser. |
| 8. Mobile and fallback | Joystick, drag look, tap, 2D plan, no-WebGL fallback: checked at phone size and with WebGL disabled. |
| 9. Performance | Instanced furniture, adaptive resolution, shadows only on desktop, scene paused during the exam. **No real-GPU measurement** was possible: the 60 FPS target is unverified. |
| 10. Docs and tests | This file, `docs/*`, 21 unit tests here, 19 in the backend. |

## Checks run

* Backend: `python -m unittest discover -s tests -t .` → 668 tests OK (649 before; +19).
* This repo: `npm test` (21: layout, collision, picking, reservation/start/stand/heartbeat/finish logic), `npm run build` (type-check and bundle), `npm run assets:manifest -- --check`.
* In a browser (headless Chromium, software GL) against a local API seeded with a Premium learner, a free learner and six learners really sitting tests: login; room with correct free/occupied counts; seated people facing their desks; picking a station from the plan; walking up and sitting; Start exam creating the sitting and opening a tab; page refresh returning to the held station; a free learner meeting the payment gate and creating a real Payme order; a phone-sized layout; WebGL turned off.

## Not done / not verified

* Reference experience (korzinka.visage.my) not studied; two reference photographs not supplied.
* No payment taken to completion with any provider.
* No test on a real GPU or a real phone; frame rate unmeasured.
* No blinking or facial animation; no sound.
* Playwright end-to-end tests are not in the repository: the browser checks above were run by hand from throwaway scripts.
* No single sign-on between quest.nzt48.uk and nzt48.uk: the learner signs in on each. A token hand-off is a possible next step.
* English only.

## Decisions worth knowing

* The room lives in this repository (a separate site), as instructed, and talks to the main API. `ielts-nzt-front` is unchanged.
* The attached specification says "do not generate fake occupied seats" and that is what is built. (`prompt.txt` in this repository says the opposite; the specification was followed. Say so if that is wrong.)
* `prompt.txt` holds local Windows paths and a username, and this repository is public.
