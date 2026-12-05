import type { Profile, TripIntent } from '@yeu-rapide/core';

export const BOOKING_STEPS = ['route-date', 'schedule', 'prestations', 'contact', 'recap'] as const;
export type BookingStep = (typeof BOOKING_STEPS)[(typeof BOOKING_STEPS)[number] extends never
  ? never
  : number];

export interface BookingContext {
  /** Runs in the user's browser on resa3.yeu-continent.fr, so cookies are sent automatically. */
  origin: string;
  onStep?: (step: (typeof BOOKING_STEPS)[number]) => void;
}

interface JsonResponse {
  bilan?: { succes?: boolean; message_interne?: string };
}

interface ScheduleRow {
  id_croisiere?: string;
  date_depart?: string;
  heure_depart?: string;
  heure_arrivee?: string;
  code_gare_depart?: string;
  code_gare_arrivee?: string;
  libelle_gare_depart?: string;
  libelle_gare_arrivee?: string;
  rang?: number;
  libelle?: string;
  description?: string;
  texte_heure_depart?: string;
  code_image?: string;
  passage_non_modifiable?: boolean;
}

interface PrestationRow {
  code_tarif: string;
  libelle: string;
  quantite_max: number;
  type_tarif: number;
  prix_unitaire_ttc: number;
  [key: string]: unknown;
}

function wsUrl(origin: string, func: string, params: Record<string, string | number> = {}) {
  const url = new URL('/ws/', origin);
  url.searchParams.set('func', func);
  url.searchParams.set('server_celya', 'rdpev-ha2');
  url.searchParams.set('_', String(Date.now()));
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
  return url;
}

async function callGet(origin: string, func: string, params: Record<string, string | number> = {}) {
  const response = await fetch(wsUrl(origin, func, params), {
    credentials: 'include',
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Yeu Continent returned HTTP ${response.status}`);
  const data = (await response.json()) as JsonResponse & Record<string, unknown>;
  if (data.bilan?.succes === false) {
    throw new Error(data.bilan.message_interne || `Yeu Continent rejected ${func}`);
  }
  return data;
}

async function callPost(origin: string, func: string, numVoyage: number, voyage: unknown) {
  const url = wsUrl(origin, func, { num_voyage: numVoyage });
  const body = new URLSearchParams();
  body.set('voyage', JSON.stringify(voyage));
  const response = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers: { 'content-type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body,
  });
  if (!response.ok) throw new Error(`Yeu Continent returned HTTP ${response.status}`);
  const data = (await response.json()) as JsonResponse;
  if (data.bilan?.succes === false) {
    throw new Error(data.bilan.message_interne || `Yeu Continent rejected ${func}`);
  }
}

function compactDate(date: string) {
  return date.replace(/[^0-9]/g, '');
}

function voyageForIntent(intent: TripIntent) {
  if (intent.routeId === 'yeu-fromentine') {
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

function normalizeTime(value: string) {
  const digits = value.replace(/\D/g, '').padStart(4, '0');
  const hours = digits.slice(0, -2);
  const minutes = digits.slice(-2);
  return `${hours}:${minutes}`;
}

export async function prepareBooking(
  intent: TripIntent,
  profile: Profile | null,
  ctx: BookingContext,
): Promise<void> {
  const route = voyageForIntent(intent);
  const numPassage = 0;

  ctx.onStep?.('route-date');
  await callGet(ctx.origin, 'set_voyage_session', {
    id_voyage: route.idVoyage,
    libelle: route.libelle,
    num_voyage: route.numVoyage,
  });
  await callGet(ctx.origin, 'liste_dates', { num_voyage: route.numVoyage });
  await callGet(ctx.origin, 'set_date_depart', {
    date_depart: compactDate(intent.date),
    num_passage: numPassage,
    num_voyage: route.numVoyage,
  });

  ctx.onStep?.('schedule');
  const schedule = await callGet(ctx.origin, 'liste_horaires', {
    num_passage: numPassage,
    num_voyage: route.numVoyage,
  });
  const rows = (schedule.liste_horaires ?? []) as ScheduleRow[];
  const targetTime = normalizeTime(intent.departureTime);
  const row = rows.find((item) => normalizeTime(item.heure_depart ?? '') === targetTime);
  if (!row) {
    const available = rows.map((item) => normalizeTime(item.heure_depart ?? '')).filter(Boolean);
    throw new Error(`Crossing ${intent.departureTime} is no longer available. Available: ${available.join(', ')}`);
  }

  const passage = {
    code_gare_depart: row.code_gare_depart,
    date_depart: row.date_depart,
    heure_depart: row.heure_depart,
    id_croisiere: row.id_croisiere,
    images: row.code_image ?? '',
    libelle_croisiere: row.libelle_gare_depart ?? row.libelle ?? '',
    libelle_passage: row.libelle ?? '',
    passage_non_modifiable: row.passage_non_modifiable ?? false,
    rang: row.rang ?? 0,
    texte_heure_depart: row.texte_heure_depart ?? '',
  };

  await callGet(ctx.origin, 'set_passage', {
    num_passage: numPassage,
    num_voyage: route.numVoyage,
    passage: JSON.stringify(passage),
  });

  ctx.onStep?.('prestations');
  const prestationsData = (await callGet(ctx.origin, 'liste_prestations', {
    num_voyage: route.numVoyage,
  })) as JsonResponse & {
    liste_prestations?: PrestationRow[];
  };
  const prestations = prestationsData.liste_prestations ?? [];

  const voyagePrestations = intent.items.map((item) => {
    let catalog: PrestationRow | undefined;
    if (item.kind === 'passenger' && item.code === 'ADULT') {
      catalog =
        prestations.find((p) => p.libelle.toLowerCase().includes('26 ans')) ??
        prestations.find((p) => p.code_tarif === '101' || p.code_tarif === '121');
    } else {
      catalog = prestations.find((p) => p.code_tarif === item.code);
    }
    if (!catalog) throw new Error(`Adult or tariff ${item.code} is unavailable`);
    return {
      code_tarif: catalog.code_tarif,
      quantite: item.count,
      no_carte: '',
      mot_de_passe: '',
      tab_transportes: [{ no_billet: '', infos_saisies: [] }],
      libelle: catalog.libelle,
      type_tarif: catalog.type_tarif,
      prix_unitaire_ttc: catalog.prix_unitaire_ttc,
      images: [],
      presta_non_modifiable: false,
      type_modification: '0',
    };
  });

  await callPost(ctx.origin, 'set_voyage', route.numVoyage, {
    id_voyage: route.idVoyage,
    nb_min_passagers: intent.items
      .filter((item) => item.kind === 'passenger')
      .reduce((n, item) => n + item.count, 0),
    code_tarif_pref: '',
    libelle_croisiere: route.libelle,
    libelle: route.libelle,
    passages: [{ ...passage, num_passage: numPassage }],
    prestas: voyagePrestations,
  });

  if (!profile) {
    ctx.onStep?.('recap');
    return;
  }

  ctx.onStep?.('contact');
  const contact = {
    civilite: profile.civility,
    nom: profile.lastName,
    prenom: profile.firstName,
    email: profile.email,
    tel_mobile: profile.mobile,
    tel_fixe: '',
    adresse1: profile.address1,
    adresse2: profile.address2 ?? '',
    cp: profile.postalCode,
    ville: profile.city,
    pays: profile.country,
    avec_vehicule: intent.withVehicle ? '1' : '0',
    observation: '',
    mot_de_passe: '',
    date_naissance: '',
    id_contact: '',
    langue: 'fr',
    chaine_aleatoire: '',
  };
  await callGet(ctx.origin, 'set_contact', { contact: JSON.stringify(contact) });

  ctx.onStep?.('recap');
  await callGet(ctx.origin, 'reserver');
  await callGet(ctx.origin, 'recap_resa_html');
}
