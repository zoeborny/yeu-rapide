import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { routing } from './src/i18n/routing';

const intl = createMiddleware(routing);

// Only the app itself is private. The landing page stays public for SEO.
const PRIVATE = /^\/(?:(?:fr|en)\/)?trips(?:\/|$)/;

function unauthorized() {
  return new NextResponse('Authentication required', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Yeu Rapide"' },
  });
}

export default function middleware(req: NextRequest) {
  const password = process.env.APP_PASSWORD;
  if (password && PRIVATE.test(req.nextUrl.pathname)) {
    const header = req.headers.get('authorization') ?? '';
    const [scheme, encoded] = header.split(' ');
    if (scheme !== 'Basic' || !encoded) return unauthorized();
    const given = atob(encoded).split(':').slice(1).join(':');
    if (given !== password) return unauthorized();
  }
  return intl(req);
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
