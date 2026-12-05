import { encodeIntent, INTENT_PARAM } from '@yeu-rapide/core';
import type { CompanyAdapter, Route, TimetableQuery, Trip } from '@yeu-rapide/core';
import { mockTimetable } from './mock';

export { prepareBooking, BOOKING_STEPS } from './booking';

const BOOKING_ORIGIN = 'https://resa3.yeu-continent.fr';
const WS = `${BOOKING_ORIGIN}/ws/`;
const SERVER_CELYA = 'rdpev-ha2';

const ROUTES: Route[] = [
  { id: 'fromentine-yeu', company: 'yeu-continent', from: 'Fromentine', to: 'Yeu' },
  { id: 'yeu-fromentine', company: 'yeu-continent', from: 'Yeu', to: 'Fromentine' },
];

interface Bilan {
  succes?: boolean;
  message_interne?: string;
}

interface ApiResponse {
  bilan?: Bilan;
}

interface VoyageRow {
  donnees_voyage?: [string, string];
}

interface HorairesRow {
  id_croisiere?: string;
  date_depart?: string;
  heure_depart?: string;
  heure_arrivee?: string;
  code_gare_depart?: string;
  code_gare_arrivee?: string;
  libelle_gare_depart?: string;
  libelle_gare_arrivee?: string;
  places_dispos?: number;
  prix_min?: number;
  prix_max?: number;
  texte_dispo?: string;
}

function wsUrl(func: string, params: Record<string, string | number> = {}) {
  const url = new URL(WS);
  url.searchParams.set('func', func);
  url.searchParams.set('server_celya', SERVER_CELYA);
  url.searchParams.set('_', String(Date.now()));
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
  return url.toString();
}

async function readJson(response: Response): Promise<ApiResponse & Record<string, unknown>> {
  if (!response.ok) throw new Error(`Yeu Continent HTTP ${response.status}`);
  return await response.json();
}

function cookieHeader(response: Response): string | undefined {
  const setCookie = response.headers.get('set-cookie');
  if (!setCookie) return undefined;
  return setCookie.split(';', 1)[0];
}

async function liveSession(): Promise<string> {
  const bootstrapUrl = wsUrl('liste_voyages');
  const bootstrap = await fetch(bootstrapUrl, { redirect: 'manual' });
  const cookie = cookieHeader(bootstrap);
  if (!cookie) throw new Error('Yeu Continent did not create a PHP session');

  const location = bootstrap.headers.get('location');
  if (bootstrap.status >= 300 && bootstrap.status < 400 && location) {
    const redirectUrl = new URL(location, bootstrapUrl);
    await fetch(redirectUrl, { headers: { cookie }, redirect: 'manual' });
  }

  const confirmed = await fetch(wsUrl('liste_voyages'), {
    headers: { cookie },
    redirect: 'manual',
  });
  const data = await readJson(confirmed);
  if (!confirmed.ok || data.bilan?.succes !== true) {
    throw new Error(data.bilan?.message_interne || 'Yeu Continent session initialization failed');
  }
  return cookie;
}

async function getJson(func: string, cookie: string, params: Record<string, string | number> = {}) {
  const response = await fetch(wsUrl(func, params), {
    headers: {
      cookie,
      accept: 'application/json, text/plain, */*',
      'user-agent': 'Yeu-Rapide/0.1',
      referer: `${BOOKING_ORIGIN}/`,
      'cache-control': 'no-cache',
    },
  });
  const data = await readJson(response);
  if (data.bilan?.succes === false) {
    throw new Error(data.bilan.message_interne || `Yeu Continent rejected ${func}`);
  }
  return data;
}

function compactTime(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const digits = value.replace(/\D/g, '').padStart(4, '0');
  const hours = Number(digits.slice(0, -2));
  const minutes = Number(digits.slice(-2));
  if (hours > 23 || minutes > 59) return undefined;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function compactDate(date: string): string {
  return date.replace(/[^0-9]/g, '');
}

function voyageForRoute(routeId: string) {
  if (routeId === 'yeu-fromentine') {
    return {
      numVoyage: 2,
      idVoyage: '1VERS2.1VERS2-CARGO.1VERS2-NGV',
      libelle: 'Trajet Simple départ Yeu',
    };
  }
  return {
    numVoyage: 1,
    idVoyage: '2VERS1.2VERS1-CARGO.2VERS1-NGV',
    libelle: 'Trajet Simple départ Fromentine',
  };
}

async function liveTimetable(query: TimetableQuery): Promise<Trip[]> {
  const route = voyageForRoute(query.routeId);
  const cookie = await liveSession();

  await getJson('set_voyage_session', cookie, {
    id_voyage: route.idVoyage,
    libelle: route.libelle,
    num_voyage: route.numVoyage,
  });

  const dateOptions = await getJson('liste_dates', cookie, { num_voyage: route.numVoyage });
  const dates = ((dateOptions.liste_dates ?? []) as { dates_possibles?: string[] }[]).flatMap(
    (entry) => entry.dates_possibles ?? [],
  );
  if (dates.length > 0 && !dates.includes(compactDate(query.date))) {
    throw new Error('The selected date is outside the official reservation calendar');
  }

  await getJson('set_date_depart', cookie, {
    date_depart: compactDate(query.date),
    num_passage: 0,
    num_voyage: route.numVoyage,
  });

  const result = await getJson('liste_horaires', cookie, {
    num_passage: 0,
    num_voyage: route.numVoyage,
  });
  const rows = (result.liste_horaires ?? []) as HorairesRow[];

  return rows.map((row, index) => {
    const departureTime = compactTime(row.heure_depart);
    const arrivalTime = compactTime(row.heure_arrivee);
    const placeText = row.texte_dispo?.match(/(\d+)\s+places?/i);
    const closed = /fermée|fermee|fermé|ferme/i.test(row.texte_dispo ?? '');
    const seatsLeft = closed ? 0 : placeText ? Number(placeText[1]) : (row.places_dispos ?? null);
    const priceMin = row.prix_min && row.prix_min > 0 ? row.prix_min / 100 : undefined;
    const priceMax = row.prix_max && row.prix_max > 0 ? row.prix_max / 100 : undefined;

    return {
      id: `${query.routeId}-${query.date}-${row.id_croisiere ?? 'trip'}-${index}`,
      company: 'yeu-continent',
      routeId: query.routeId,
      date: query.date,
      departureTime: departureTime ?? '00:00',
      arrivalTime,
      vessel:
        row.libelle_gare_depart && row.libelle_gare_arrivee
          ? row.libelle_gare_arrivee
          : row.id_croisiere,
      seatsLeft,
      priceMin,
      priceMax,
      currency: 'EUR',
    } satisfies Trip;
  });
}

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
    return liveTimetable(query);
  },

  buildHelperUrl(intent) {
    return `${BOOKING_ORIGIN}/#${INTENT_PARAM}=${encodeIntent(intent)}`;
  },
};
