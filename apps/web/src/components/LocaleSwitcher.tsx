'use client';

import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';

export default function LocaleSwitcher() {
  const t = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const next = locale === 'fr' ? 'en' : 'fr';
  return (
    <button className="btn" onClick={() => router.replace(pathname, { locale: next })}>
      {t('language')}
    </button>
  );
}
