'use client';

import { useRouter } from '@/i18n/navigation';
import { useLocale } from 'next-intl';

export default function TripSearch({
  route,
  date,
  routeOptions,
  labels,
}: {
  route: string;
  date: string;
  routeOptions: { value: string; label: string }[];
  labels: { route: string; date: string };
}) {
  const router = useRouter();
  const locale = useLocale();

  function search(nextRoute: string, nextDate: string) {
    if (!nextRoute || !nextDate) return;
    router.replace(
      `/trips?route=${encodeURIComponent(nextRoute)}&date=${encodeURIComponent(nextDate)}`,
    );
  }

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
    </form>
  );
}
