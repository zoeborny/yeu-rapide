# Yeu Rapide

Private web app that shows every ferry crossing to Île d'Yeu (live seats and prices) and prepares
the official booking in one tap. You only tick the confirmation boxes and pay on the official site.

First target: [Yeu Continent](https://www.yeu-continent.fr). Next: Compagnie Vendéenne.

## How it works

1. `apps/web` shows the timetable (FR/EN), served by `apps/api` (cached 1 to 3 min).
2. Tapping a crossing opens `resa3.yeu-continent.fr/#yr=<trip intent>`. The intent has no personal data.
3. The **helper** (browser extension or bookmarklet) runs on resa3 in your own session, reads the intent,
   fills your profile (stored on your device only) and stops on the official recap page.
4. You tick the boxes and pay on the official site. We never touch payment.

## Layout

| Path | Purpose |
|------|---------|
| `apps/web` | Next.js app: UI, i18n (next-intl), SEO, PWA manifest, password on `/trips` |
| `apps/api` | Hono on Cloudflare Workers: timetable endpoint with edge cache |
| `packages/core` | Shared types, `CompanyAdapter` interface, intent encoding |
| `packages/yeu-continent` | Adapter: routes, timetable (mock for now), booking steps (TODO) |
| `packages/helper` | Extension (MV3) and bookmarklet build |
| `tools/python` | HAR analysis, future contract and e2e tests |
| `docs/api-notes.md` | Findings about the official API (fill during the spike) |

## Getting started

```bash
corepack enable
pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm dev:api     # http://localhost:8787  (mock data)
pnpm dev:web     # http://localhost:3000
```

Build the helper: `pnpm --filter @yeu-rapide/helper build`, then load `packages/helper/dist/extension`
as an unpacked extension (Chrome: chrome://extensions, Developer mode).
Mobile: `dist/bookmarklet.txt` is the code of the bookmarklet. The web app will prepend the profile.

## Status

- [x] Skeleton, i18n, CI
- [ ] Spike: document the `ws` API (`docs/api-notes.md`)
- [ ] Real timetable in `packages/yeu-continent`
- [ ] Helper v1 and v2 (`prepareBooking`)
- [ ] Profile page (IndexedDB), passenger picker
- [ ] Compagnie Vendéenne adapter

## Notes

- Mock data is on by default (`USE_MOCK="true"` in `apps/api/wrangler.toml`).
- The password is HTTP Basic on `/trips` (any username, password = `APP_PASSWORD`). The landing page stays public for SEO.
- Hosting: web on Vercel or Cloudflare Pages (free). Cloudflare needs the OpenNext adapter for Next.js; Vercel works as is. API on Cloudflare Workers (free).
- Never commit HAR files, profiles or `.env` files.
- This skeleton was generated without running `pnpm install`. Expect small fixes on first run.
