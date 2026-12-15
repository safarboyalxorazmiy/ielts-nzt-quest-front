# NZT48 examination room (quest.nzt48.uk)

A 3D virtual IELTS examination room for NZT48: walk in, pick one of 15 numbered stations, sit down and start the NZT48 full mock test. Accounts, Premium and the test itself are the main site's; this site adds the room.

```
npm install
cp .env.example .env.local     # API and main-site addresses
npm run dev                    # http://localhost:5173 (the API's NZT_ORIGINS must list the origin)
npm test                       # unit tests
npm run build                  # type-check and bundle into dist/
```

Static hosting with single-page fallback is enough (`wrangler.jsonc` is included for Cloudflare). Read `docs/virtual-exam-center-architecture.md` first, then `docs/payment-integration.md` and `docs/3d-asset-investigation.md`. Status and gaps: `VIRTUAL_EXAM_CENTER_PROGRESS.md`.

The people are Microsoft Rocketbox avatars (MIT, `LICENSES/Microsoft-Rocketbox.txt`); the furniture is original (`scripts/build_furniture.py`, needs Blender's `bpy`).
