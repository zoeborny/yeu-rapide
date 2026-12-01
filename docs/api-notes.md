# Official API notes (spike)

Target: `https://resa3.yeu-continent.fr/ws/?func=<name>&server_celya=rdpev-ha2&_=<timestamp>`
(`_` is a jQuery cache-buster.)

Source of truth: `js3/engine/*.js` on resa3 (choix_date, choix_passage, choix_presta,
choix_voyage, coordonnees, ident_passagers, paiement, panier, reservation).

## Calls seen so far

| Step                | func               | Method | Params                                     | Response summary                                                | Notes                                                                                         |
| ------------------- | ------------------ | ------ | ------------------------------------------ | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Session             | get_session_uuid   | GET    | none                                       | string                                                          | Session identifier returned; do not log or expose values                                      |
| Session/cart        | get_session_resa   | GET    | none                                       | object: cart/session fields                                     | Returns a reservation object with company, cart and contact state                             |
| Company             | info_compagnie     | GET    | `langue`                                   | object                                                          | Company metadata, languages and validation URLs                                               |
| Localization        | traduction         | GET    | `language`                                 | object                                                          | UI translation keys                                                                           |
| Initial data        | liste_voyages      | GET    | none                                       | object: `bilan`, `libelles`, `voyages`                          | Likely route, date or voyage setup data; payload needs sample inspection                      |
| Step eligibility    | etape_possible     | GET    | `etape`                                    | boolean                                                         | Called with an unknown step identifier                                                        |
| Cart                | get_montant_panier | GET    | none                                       | non-JSON                                                        | 23 calls observed; response format needs capture                                              |
| Cart state          | resa_fille         | GET    | none                                       | boolean in observed calls                                       | Six calls observed, all `false`; does not establish the complete timetable flow               |
| Contact             | set_contact        | GET    | `contact`                                  | object: `bilan`                                                 | Contact data is supplied through a query parameter; values must remain local and redacted     |
| Select voyage       | set_voyage_session | GET    | `id_voyage`, `libelle`, `num_voyage`       | `bilan`                                                         | Initializes a selected voyage                                                                 |
| Available dates     | liste_dates        | GET    | `num_voyage`                               | `bilan`, `liste_dates`, `nombre_dates`                          | Core timetable date discovery                                                                 |
| Set departure date  | set_date_depart    | GET    | `date_depart`, `num_passage`, `num_voyage` | `bilan`                                                         | Sets the selected departure date                                                              |
| Available schedules | liste_horaires     | GET    | `num_passage`, `num_voyage`                | `bilan`, `liste_horaires`                                       | Candidate crossings and seat/price data require nested payload analysis                       |
| Select crossing     | set_passage        | GET    | `num_passage`, `num_voyage`, `passage`     | `bilan`                                                         | Sets the selected schedule                                                                    |
| Prestations         | liste_prestations  | GET    | `num_voyage`                               | `bilan`, `gestion_cartes_abo`, `liste_prestations`              | Passenger, vehicle and extras catalog                                                         |
| Set voyage details  | set_voyage         | POST   | query: `num_voyage`; body: `voyage`        | `bilan`                                                         | Repeated calls were observed; payload structure remains to be documented                      |
| Cart                | reserver           | GET    | none                                       | `bilan`, `numero_resa`                                          | Creates the server-side reservation number; must not be called automatically or speculatively |
| Recap               | recap_resa_html    | GET    | none                                       | `bilan`, `etat_resa`, `html`, `ni_modif_ni_rmbt`, `numero_resa` | Recap HTML is suitable for the helper stop condition                                          |

Observed call totals: 116 `/ws` calls in the complete spike, all HTTP 200. Nested timetable and prestation payload values still need redacted extraction. Never export or commit the response containing real personal data or session identifiers.

## Questions to answer

- [x] Is the basic route/date/schedule/prestation/contact/reservation sequence observable? Yes; the confirmed sequence reaches `reserver` and `recap_resa_html`.
- [ ] Do timetable and seats load without being logged in?
- [ ] Is the cart tied to the account or to a session cookie?
- [ ] Is the login on yeu-continent.fr shared with resa3?
- [ ] Any captcha or anti-bot step?
- [ ] Tariff codes for passengers, vehicles, bikes, pets.
- [ ] Exact nested payload and response structures for `liste_horaires`, `liste_prestations` and `set_voyage`.
- [ ] What does `reserver` return and precisely when it creates the reservation number (must never be called speculatively).

Use `python3 tools/python/har_analyze.py booking.har` to fill the table. Never commit a HAR.
