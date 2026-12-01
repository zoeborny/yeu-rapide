import type { Profile, TripIntent } from '@yeu-rapide/core';

export const BOOKING_STEPS = ['route-date', 'schedule', 'prestations', 'contact', 'recap'] as const;
export type BookingStep = (typeof BOOKING_STEPS)[number];

export interface BookingContext {
  /** Runs in the user's browser on resa3.yeu-continent.fr, so cookies are sent automatically. */
  origin: string;
  onStep?: (step: BookingStep) => void;
}

/**
 * Prepares the official booking up to the recap page. It never pays and never ticks
 * the "recap is correct" or CGV boxes: the user does that on the official site.
 *
 * TODO(spike): implement each step with the `ws` calls documented in docs/api-notes.md.
 */
export async function prepareBooking(
  intent: TripIntent,
  profile: Profile,
  ctx: BookingContext,
): Promise<void> {
  void intent;
  void profile;
  for (const step of BOOKING_STEPS) {
    ctx.onStep?.(step);
    // TODO: await callWs(ctx.origin, 'func_name', params)
  }
  throw new Error('Not implemented: booking steps pending the API spike');
}
