import { encodeIntent, INTENT_PARAM } from '@yeu-rapide/core';
import type { CompanyAdapter, Route } from '@yeu-rapide/core';
import { mockTimetable } from './mock';

export { prepareBooking, BOOKING_STEPS } from './booking';

const BOOKING_ORIGIN = 'https://resa3.yeu-continent.fr';

// TODO(spike): confirm the full list of routes from the `ws` API.
const ROUTES: Route[] = [
  { id: 'fromentine-yeu', company: 'yeu-continent', from: 'Fromentine', to: 'Yeu' },
  { id: 'yeu-fromentine', company: 'yeu-continent', from: 'Yeu', to: 'Fromentine' },
];

export const yeuContinent: CompanyAdapter = {
  id: 'yeu-continent',
  name: 'Yeu Continent',
  officialUrl: 'https://www.yeu-continent.fr/reservation-en-ligne/',
  bookingOrigin: BOOKING_ORIGIN,

  async getRoutes() {
    return ROUTES;
  },

  async getTimetable(query, options) {
    if (options?.mock ?? true) return mockTimetable(query);
    // TODO(spike): call `${BOOKING_ORIGIN}/ws/?func=...` once the API is documented.
    throw new Error('Not implemented: see docs/api-notes.md');
  },

  buildHelperUrl(intent) {
    return `${BOOKING_ORIGIN}/#${INTENT_PARAM}=${encodeIntent(intent)}`;
  },
};
