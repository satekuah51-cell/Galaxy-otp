const express = require('express');
const path = require('path');
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const C = {
  base: process.env.PROVIDER_BASE_URL,
  key: process.env.PROVIDER_API_KEY,
  pass: process.env.PANEL_PASSWORD,
  p: {
    balance: process.env.PATH_BALANCE || '/balance',
    buy: process.env.PATH_BUY || '/getNumber',
    status: process.env.PATH_STATUS || '/getStatus',
    cancel: process.env.PATH_CANCEL || '/cancel',
  },
};

app.use('/api', (req, res, next) => {
  if (!C.pass || req.get('x-panel-password') !== C.pass)
    return res.status(401).json({ error: 'Password panel salah' });
  next();
});

async function provider(pathname, params = {}) {
  const url = new URL(C.base + pathname);
  Object.entries({ api_key: C.key, ...params }).forEach(([k, v]) => url.searchParams.set(k, v));
  const r = await fetch(url);
  const text = await r.text();
  try { return JSON.parse(text); } catch { return { raw: text }; }
}

app.get('/api/balance', async (_req, res) => {
  try { res.json(await provider(C.p.balance)); }
  catch (e) { res.status(502).json({ error: e.message }); }
});

app.post('/api/check', async (req, res) => {
  const { service, numbers } = req.body;
  if (!service || !Array.isArray(numbers)) return res.status(400).json({ error: 'service & numbers wajib' });
  const out = { fresh: [], registered: [], unknown: [] };
  for (const number of numbers.slice(0, 15)) {
    try {
      const d = await provider(C.p.status, { service, number });
      const s = JSON.stringify(d).toLowerCase();
      if (/(already|registered|terdaftar|used|exist)/.test(s)) out.registered.push(number);
      else if (/(fresh|available|not.?registered|belum|new)/.test(s)) out.fresh.push(number);
      else out.unknown.push(number);
    } catch { out.unknown.push(number); }
  }
  res.json(out);
});

app.post('/api/buy', async (req, res) => {
  try { res.json(await provider(C.p.buy, req.body)); }
  catch (e) { res.status(502).json({ error: e.message }); }
});

module.exports = app;
if (require.main === module)
  app.listen(process.env.PORT || 3000);
