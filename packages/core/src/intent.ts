import type { TripIntent } from './types';

export const INTENT_PARAM = 'yr';

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4);
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export function encodeIntent(intent: TripIntent): string {
  return toBase64Url(new TextEncoder().encode(JSON.stringify(intent)));
}

export function decodeIntent(encoded: string): TripIntent | null {
  try {
    const parsed = JSON.parse(new TextDecoder().decode(fromBase64Url(encoded)));
    return parsed && parsed.v === 1 ? (parsed as TripIntent) : null;
  } catch {
    return null;
  }
}

/** Read the intent from a URL hash such as "#yr=...". */
export function intentFromHash(hash: string): TripIntent | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const value = params.get(INTENT_PARAM);
  return value ? decodeIntent(value) : null;
}
