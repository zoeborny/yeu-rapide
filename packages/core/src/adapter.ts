import type { CompanyId, Route, TimetableQuery, Trip, TripIntent } from './types';

export interface AdapterOptions {
  /** Use fake data until the real API is documented (see docs/api-notes.md). */
  mock?: boolean;
}

/** One adapter per ferry company. */
export interface CompanyAdapter {
  id: CompanyId;
  name: string;
  /** Official booking page, used as plain fallback link. */
  officialUrl: string;
  /** Origin where the booking helper runs. */
  bookingOrigin: string;
  getRoutes(): Promise<Route[]>;
  getTimetable(query: TimetableQuery, options?: AdapterOptions): Promise<Trip[]>;
  /** URL that opens the official booking tool with the intent in the fragment. */
  buildHelperUrl(intent: TripIntent): string;
}
