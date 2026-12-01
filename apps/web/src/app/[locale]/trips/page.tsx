import { getTranslations, setRequestLocale } from 'next-intl/server';
import { yeuContinent } from '@yeu-rapide/yeu-continent';
import type { Trip, TripIntent } from '@yeu-rapide/core';

export const dynamic = 'force-dynamic';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8787';
const ROUTES = ['fromentine-yeu', 'yeu-fromentine'];

async function loadTrips(route: string, date: string): Promise<Trip[] | null> {
  try {
    const res = await fetch(
      `${API}/api/timetable?company=yeu-continent&route=${route}&date=${date}`,
      {
        next: { revalidate: 60 },
      },
    );
    if (!res.ok) return null;
    return ((await res.json()) as { trips: Trip[] }).trips;
  } catch {
    return null;
  }
}

export default async function TripsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ route?: string; date?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('trips');
  const tr = await getTranslations('routes');
  const sp = await searchParams;
  const route = sp.route && ROUTES.includes(sp.route) ? sp.route : ROUTES[0]!;
  const date = sp.date ?? new Date().toISOString().slice(0, 10);
  const trips = await loadTrips(route, date);
  const eur = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' });

  return (
    <main>
      <h1>{t('title')}</h1>
      <form className="search">
        <label>
          {t('route')}
          <br />
          <select name="route" defaultValue={route}>
            {ROUTES.map((r) => (
              <option key={r} value={r}>
                {tr(r)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('date')}
          <br />
          <input type="date" name="date" defaultValue={date} />
        </label>
        <button className="btn" type="submit">
          {t('search')}
        </button>
      </form>

      {trips === null && <p>{t('error')}</p>}
      {trips?.length === 0 && <p>{t('empty')}</p>}
      {trips?.map((trip) => {
        // TODO: collect passengers in the UI. Hard-coded for the skeleton.
        const intent: TripIntent = {
          v: 1,
          company: trip.company,
          routeId: trip.routeId,
          date: trip.date,
          departureTime: trip.departureTime,
          withVehicle: false,
          items: [{ kind: 'passenger', code: 'ADULT', count: 1 }],
        };
        const soldOut = trip.seatsLeft === 0;
        return (
          <div className="card" key={trip.id}>
            <div>
              <strong>
                {t('departure')} {trip.departureTime}
              </strong>
              <div className="muted">
                {soldOut
                  ? t('soldOut')
                  : trip.seatsLeft !== null
                    ? t('seatsLeft', { count: trip.seatsLeft })
                    : ''}
                {trip.priceMin !== undefined && trip.priceMax !== undefined && (
                  <>
                    {' '}
                    ·{' '}
                    {t('priceRange', {
                      min: eur.format(trip.priceMin),
                      max: eur.format(trip.priceMax),
                    })}
                  </>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '.5rem', flexDirection: 'column' }}>
              {!soldOut && (
                <a className="btn" href={yeuContinent.buildHelperUrl(intent)}>
                  {t('book')}
                </a>
              )}
              <a className="muted" href={yeuContinent.officialUrl} rel="noopener">
                {t('official')}
              </a>
            </div>
          </div>
        );
      })}
    </main>
  );
}
