# Yeu Rapide: Project Plan

Version 0.1, December 2026. Status: planning, API spike pending.

## 1. Goal

Yeu Rapide is a private web app (family and friends) that shows every boat crossing for a chosen date and direction, with live seats and prices, and lets the user prepare an official booking in one tap. The user only ticks the confirmation boxes and pays on the official site.

Flow:

1. The user opens Yeu Rapide and sees all crossings for a date and route.
2. The user taps a crossing.
3. A booking helper fills the official booking (route, date, schedule, passengers, vehicles, contact details) in the user's own browser session.
4. The user lands on the official recap page, ticks the boxes, and pays there.

First target: yeu-continent.fr (booking engine at resa3.yeu-continent.fr). Second iteration: compagnie-vendeenne.com.

## 2. Decisions taken

- Private app behind a shared password, for family and friends.
- All routes, all passenger types (passengers, vehicles, bikes, pets), one-way and return.
- Data comes from the official company sites, not from bateaux-yeu.com.
- Live availability, with prices and remaining seats.
- Profile stored locally on the device, no accounts, nothing stored server-side.
- Payment, the "recap is correct" box and the CGV box always stay in the user's hands on the official site.
- Booking automation runs in the user's browser, on the user's own session (option B).
- Architecture is multi-company: one adapter per company.
- Languages: French (default) and English.
- Name: yeu-rapide (repo), Yeu Rapide (app).

## 3. What we know about the official booking engine

- The WordPress page only embeds an iframe on resa3.yeu-continent.fr. All logic lives there.
- resa3 is a JavaScript app (LS-Résa / Celya platform) that calls an HTTP API: resa3.yeu-continent.fr/ws/?func=NAME&server\_celya=rdpev-ha2&\_=TIMESTAMP.
- The cart is server-side and session-bound. A reservation number is created before payment.
- Five steps: (1) route, vehicle checkbox, date; (2) schedules with seats left and fare range; (3) prestations (passengers, vehicles, extras, promo code); (4) contact details; (5) recap and payment.
- Contact fields: civility, last name, first name, email, mobile, address, postal code, city, country, GDPR retention choice.
- The bank form is generated dynamically at step 5. We never touch it.

## 4. Architecture

### 4.1 Web app

Shows the timetable, seats and prices. Passes a trip intent (route, date, departure time, passenger types) to the booking helper. Never sees the profile or payment.

### 4.2 Timetable API

Small server that fetches schedules, seats and prices from the company, caches them for 1 to 3 minutes per route and date, and serves them to the app. Whether the ws API can be queried without a login is to be confirmed in the spike.

### 4.3 Booking helper (runs in the user's browser)

Runs on resa3.yeu-continent.fr with the user's own session. Calls the same ws API as the official page, fills the booking, and stops on the recap page.

Benefits:

- The profile never reaches our server, which keeps GDPR exposure minimal.
- To the official site it looks like a normal user, which avoids bot protection.
- No headless browser and no paid backend for booking.

### 4.4 Helper delivery

- Desktop Chrome, Edge, Firefox: WebExtension (Manifest V3).
- Android: Firefox with the same extension, or the bookmarklet.
- iOS: bookmarklet. A Safari extension needs a native wrapper and a paid Apple developer account, so it is a later option.

The bookmarklet carries the profile inside the bookmark itself and receives the trip intent in the URL. It needs one manual tap per booking.

## 5. Stack and hosting

- Web: Next.js (App Router) with TypeScript, static pages for SEO, next-intl for FR and EN, installable PWA.
- API: TypeScript with Hono on Cloudflare Workers (free tier), edge cache.
- Web hosting: Cloudflare Pages (free). Vercel is the alternative.
- Access control: shared password via middleware.
- Python: tooling only (HAR analysis, contract tests, end-to-end checks).
- Repo: private GitHub monorepo with pnpm workspaces and GitHub Actions CI.

## 6. Repository layout

- apps/web: Next.js app (UI, i18n, PWA)
- apps/api: Hono timetable API and cache
- packages/core: shared types and the CompanyAdapter interface
- packages/yeu-continent: adapter for yeu-continent.fr
- packages/helper: extension and bookmarklet build
- tools/python: HAR analysis, contract tests, end-to-end
- docs: notes and API findings

Each company implements CompanyAdapter (getTimetable, buildBookingSteps). Compagnie Vendéenne becomes a second adapter.

## 7. Milestones

1. Spike (most important): document the ws API from the engine scripts and a HAR. Test timetables without login. Confirm account and session behavior.
2. Timetable viewer: route and date picker, live seats and prices, FR and EN, plain link to the official site per trip.
3. Helper v1: route, date, schedule, passengers. Stops at passenger selection.
4. Helper v2: contact details and recap page, plus vehicles, bikes and pets.
5. Polish: PWA, SEO, error handling, bookmarklet for mobile.
6. Iteration 2: Compagnie Vendéenne adapter.

## 8. Risks

- Terms of use: automating a third-party site may be against their terms. The helper runs in the user's own session and the user pays, so risk is lower, but the CGV must be read and the company could be contacted.
- Fragility: the internal API can change without notice. Contract tests detect this early.
- Seat holds: a reservation number exists before payment, so a booking is prepared only when the user taps a trip, never in advance.
- Session sharing: we assume the login on yeu-continent.fr is shared with resa3. To confirm.
- Privacy: the profile stays on the device. Never log it, never send it to the server.
- Mobile limits: extensions are weak on mobile, hence the bookmarklet fallback.

## 9. Open questions

1. List of func= names of the ws calls, in order.
2. Payload and Response of resa\_fille and 2 or 3 other calls (names, emails and tokens replaced by XXX).
3. Is the cart still there after logging in from a private window? (decides how the handover works)
4. Do timetables and seats load without being logged in?
5. Any captcha or anti-bot step during the flow?
6. Domain name: free subdomain at first.

## 10. Next steps

- Run the spike with the data above.
- Start coding from the repo skeleton (milestone 2).
