// Função serverless da Vercel: login + banco de dados (Upstash Redis via REST)
const crypto = require('crypto');
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOK = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const SECRET = process.env.SESSION_SECRET || TOK || 'troque-esta-chave';
// sha256("email-em-minusculas:senha"); pode ser trocado pela variável ADMIN_HASH
const ADMIN_HASH = process.env.ADMIN_HASH || '08eca42868b98e1345dbadbd24a231234646e740fafc71fccec7071f9b6e8d35';
const COLS = ['svc', 'cli', 'apt', 'exp', 'pgt', 'cfg'];
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const sign = v => crypto.createHmac('sha256', SECRET).update(v).digest('hex');
const redis = async cmd => {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOK }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
};
const authed = req => {
  const m = /(?:^|; )ad=(\d+)\.([a-f0-9]+)/.exec(req.headers.cookie || '');
  if (!m || +m[1] < Date.now()) return false;
  const a = Buffer.from(sign(m[1])), b = Buffer.from(m[2]);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
const cookie = (v, age) => `ad=${v}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${age}`;
module.exports = async (req, res) => {
  const q = req.query || {}, a = q.a;
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (a === 'login' && req.method === 'POST') {
      const { email = '', password = '' } = req.body || {};
      if (sha(String(email).trim().toLowerCase() + ':' + password) !== ADMIN_HASH) {
        await new Promise(r => setTimeout(r, 700));
        return res.status(401).json({ error: 'invalid' });
      }
      const exp = String(Date.now() + 12 * 3600 * 1000);
      res.setHeader('Set-Cookie', cookie(exp + '.' + sign(exp), 43200));
      return res.json({ ok: true });
    }
    if (a === 'logout') { res.setHeader('Set-Cookie', cookie('', 0)); return res.json({ ok: true }); }
    if (!authed(req)) return res.status(401).json({ error: 'unauthorized' });
    if (!URL_ || !TOK) return res.status(500).json({ error: 'storage_not_configured' });
    if (a === 'all') {
      const out = {};
      await Promise.all(COLS.map(async c => {
        const flat = (await redis(['HGETALL', 'ad:' + c])) || [];
        out[c] = [];
        for (let i = 1; i < flat.length; i += 2) { try { out[c].push(JSON.parse(flat[i])); } catch (e) {} }
      }));
      return res.json(out);
    }
    if (!COLS.includes(q.c) || !q.id) return res.status(400).json({ error: 'bad_request' });
    if (a === 'set' && req.method === 'PUT') {
      const doc = { ...(req.body || {}), id: q.id };
      await redis(['HSET', 'ad:' + q.c, q.id, JSON.stringify(doc)]);
      return res.json({ ok: true });
    }
    if (a === 'del' && req.method === 'DELETE') {
      await redis(['HDEL', 'ad:' + q.c, q.id]);
      return res.json({ ok: true });
    }
    return res.status(400).json({ error: 'bad_request' });
  } catch (e) {
    return res.status(500).json({ error: 'server_error' });
  }
};
