import type { TimetableQuery, Trip } from '@yeu-rapide/core';

const TIMES = ['07:30', '09:15', '11:00', '14:30', '17:00', '20:00'];

function hash(s: string): number {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/** Deterministic fake data so the UI can be built before the API spike. */
export function mockTimetable({ routeId, date }: TimetableQuery): Trip[] {
  return TIMES.map((time) => {
    const h = hash(`${routeId}${date}${time}`);
    return {
      id: `${routeId}-${date}-${time}`,
      company: 'yeu-continent',
      routeId,
      date,
      departureTime: time,
      vessel: h % 2 ? 'Insula Oya' : 'Vendée',
      seatsLeft: h % 7 === 0 ? 0 : (h % 180) + 5,
      priceMin: 10.1,
      priceMax: 32.5,
      currency: 'EUR',
    } satisfies Trip;
  });
}
