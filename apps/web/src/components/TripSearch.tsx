'use client';

import { useRouter } from '@/i18n/navigation';
import { useEffect, useState } from 'react';

export default function TripSearch({
  route,
  date,
  routeOptions,
  labels,
}: {
  route: string;
  date: string;
  routeOptions: { value: string; label: string }[];
  labels: { route: string; date: string; loading: string };
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  function search(nextRoute: string, nextDate: string) {
    if (!nextRoute || !nextDate) return;
    setLoading(true);
    router.replace(
      `/trips?route=${encodeURIComponent(nextRoute)}&date=${encodeURIComponent(nextDate)}`,
    );
  }

  useEffect(() => {
    if (!loading) return;
    const timer = window.setTimeout(() => setLoading(false), 500);
    return () => window.clearTimeout(timer);
  }, [route, date]);

  return (
    <form className="search">
      <label>
        {labels.route}
        <br />
        <select
          name="route"
          defaultValue={route}
          onChange={(event) => {
            const input = event.currentTarget.form?.elements.namedItem(
              'date',
            ) as HTMLInputElement | null;
            search(event.currentTarget.value, input?.value ?? date);
          }}
        >
          {routeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        {labels.date}
        <br />
        <input
          type="date"
          name="date"
          defaultValue={date}
          onChange={(event) => {
            const input = event.currentTarget.form?.elements.namedItem(
              'route',
            ) as HTMLSelectElement | null;
            if (event.currentTarget.value) search(input?.value ?? route, event.currentTarget.value);
          }}
        />
      </label>
      {loading && (
        <div className="yr-loader" role="status" aria-live="polite">
          <div className="yr-loader-card">
            <span className="yr-spinner" aria-hidden="true" />
            <span>{labels.loading}</span>
          </div>
        </div>
      )}
    </form>
  );
}
