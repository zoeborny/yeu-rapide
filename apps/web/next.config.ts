import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const config: NextConfig = {
  transpilePackages: ['@yeu-rapide/core', '@yeu-rapide/yeu-continent'],
};

export default withNextIntl(config);
