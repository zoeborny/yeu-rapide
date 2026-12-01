export type CompanyId = 'yeu-continent' | 'compagnie-vendeenne';

export interface Route {
  id: string; // e.g. "fromentine-yeu"
  company: CompanyId;
  from: string;
  to: string;
}

export interface Trip {
  id: string;
  company: CompanyId;
  routeId: string;
  date: string; // YYYY-MM-DD
  departureTime: string; // HH:MM
  arrivalTime?: string; // HH:MM
  vessel?: string;
  seatsLeft: number | null; // null = unknown
  priceMin?: number;
  priceMax?: number;
  currency: 'EUR';
}

export type ItemKind = 'passenger' | 'vehicle' | 'bike' | 'pet' | 'other';

export interface IntentItem {
  kind: ItemKind;
  code: string; // company-specific tariff code
  count: number;
}

/** What the web app hands to the booking helper. Contains no personal data. */
export interface TripIntent {
  v: 1;
  company: CompanyId;
  routeId: string;
  date: string;
  departureTime: string;
  withVehicle: boolean;
  items: IntentItem[];
}

/** Stored on the user's device only. Never sent to our server. */
export interface Profile {
  civility: 'Mr' | 'Mme';
  lastName: string;
  firstName: string;
  email: string;
  mobile: string;
  address1: string;
  address2?: string;
  postalCode: string;
  city: string;
  country: string;
  keepData: boolean;
}

export interface TimetableQuery {
  routeId: string;
  date: string;
}
