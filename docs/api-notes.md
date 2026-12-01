# Official API notes (spike)

Target: `https://resa3.yeu-continent.fr/ws/?func=<name>&server_celya=rdpev-ha2&_=<timestamp>`
(`_` is a jQuery cache-buster.)

Source of truth: `js3/engine/*.js` on resa3 (choix_date, choix_passage, choix_presta,
choix_voyage, coordonnees, ident_passagers, paiement, panier, reservation).

## Calls seen so far

| Step | func | Method | Params | Response | Notes |
|------|------|--------|--------|----------|-------|
| ? | resa_fille | GET | `server_celya` | ? | to document |

## Questions to answer

- [ ] Do timetable and seats load without being logged in?
- [ ] Is the cart tied to the account or to a session cookie?
- [ ] Is the login on yeu-continent.fr shared with resa3?
- [ ] Any captcha or anti-bot step?
- [ ] Tariff codes for passengers, vehicles, bikes, pets.
- [ ] What does step 5 return before payment (we never call it).

Use `python tools/python/har_analyze.py booking.har` to fill the table. Never commit a HAR.
