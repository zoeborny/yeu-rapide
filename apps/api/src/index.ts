import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { CompanyAdapter, CompanyId } from '@yeu-rapide/core';
import { yeuContinent } from '@yeu-rapide/yeu-continent';

type Env = { Bindings: { USE_MOCK?: string } };

// Add Compagnie Vendéenne here in iteration 2.
const adapters: Partial<Record<CompanyId, CompanyAdapter>> = {
  'yeu-continent': yeuContinent,
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
// Short edge cache: fresh enough for seat counts, gentle on the official site.
const CACHE = 'public, max-age=60, s-maxage=120';

const app = new Hono<Env>();
app.use('/api/*', cors());

app.get('/health', (c) => c.json({ ok: true }));

app.get('/api/routes', async (c) => {
  const routes = (await Promise.all(Object.values(adapters).map((a) => a!.getRoutes()))).flat();
  c.header('Cache-Control', 'public, max-age=3600');
  return c.json(routes);
});

app.get('/api/timetable', async (c) => {
  const company = (c.req.query('company') ?? 'yeu-continent') as CompanyId;
  const routeId = c.req.query('route');
  const date = c.req.query('date');
  const adapter = adapters[company];
  if (!adapter) return c.json({ error: 'unknown company' }, 400);
  if (!routeId || !date || !DATE_RE.test(date)) {
    return c.json({ error: 'route and date (YYYY-MM-DD) are required' }, 400);
  }
  try {
    const trips = await adapter.getTimetable(
      { routeId, date },
      { mock: c.env?.USE_MOCK !== 'false' },
    );
    c.header('Cache-Control', CACHE);
    return c.json({ company, routeId, date, trips });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 502);
  }
});

export default app;
