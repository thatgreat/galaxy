// Vercel function: lưu chung phần Đánh giá cho mọi máy trong nhà, dùng Upstash Redis.
// Máy nào nhập đúng mã gia đình thì nhận một thẻ riêng, và dùng thẻ đó cho các lần sau.
const { createHash, randomBytes, scryptSync, timingSafeEqual } = require('node:crypto');

const CODE = 'galaxy:ma-gia-dinh', TOKENS = 'galaxy:the', DATA = 'galaxy:danh-gia', TRIES = 'galaxy:nhap-sai';
const MAX_TRIES = 20; // số lần nhập mã trong một giờ, tính chung cho mọi máy
const MIN_CODE = 6;

// Mỗi ô (ngày và mục) giữ bản ghi muộn nhất. Hai bản cùng lúc thì giữ bản có trước trên máy chủ.
const MERGE = `
for i = 1, #ARGV, 3 do
  local old = redis.call('HGET', KEYS[1], ARGV[i])
  if not old or tonumber(string.match(old, '^%d+')) < tonumber(ARGV[i + 1]) then
    redis.call('HSET', KEYS[1], ARGV[i], ARGV[i + 1] .. ':' .. ARGV[i + 2])
  end
end
return redis.call('HGETALL', KEYS[1])`;

async function redis(...command) {
  const reply = await fetch(process.env.KV_REST_API_URL, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.KV_REST_API_TOKEN },
    body: JSON.stringify(command.map(String)),
  });
  const body = await reply.json();
  if (!reply.ok || body.error) throw new Error(body.error || reply.status);
  return body.result;
}

const sha = (text) => createHash('sha256').update(text).digest('hex');
const seal = (code, salt) => scryptSync(code.normalize('NFC'), salt, 32).toString('hex');

async function newToken() {
  const token = randomBytes(32).toString('hex');
  await redis('HSET', TOKENS, sha(token), Date.now());
  return token;
}

// changes: [[ô, lúc ghi, giá trị hoặc null], …]
function toArgs(changes) {
  if (!Array.isArray(changes) || changes.length > 1000) return null;
  const args = [];
  for (const change of changes) {
    if (!Array.isArray(change)) return null;
    const [field, at, value] = change;
    if (typeof field !== 'string' || !/^\d{4}-\d\d-\d\d:[a-z]{1,20}$/.test(field)) return null;
    if (!Number.isInteger(at) || at < 1) return null;
    if (value !== null && !(Number.isInteger(value) && value >= 0 && value <= 1440)) return null;
    // Đồng hồ của máy chạy nhanh thì không được thắng mãi các lần ghi sau.
    args.push(field, Math.min(at, Date.now()), value === null ? '' : value);
  }
  return args;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const send = (status, body) => res.status(status).json(body);
  if (!process.env.KV_REST_API_URL || !process.env.KV_REST_API_TOKEN) return send(503, { error: 'no_database' });
  try {
    if (req.method === 'GET') return send(200, { ready: Boolean(await redis('EXISTS', CODE)) });
    if (req.method !== 'POST') return send(405, { error: 'method' });
    const { action, code, changes } = req.body || {};

    if (action === 'sync') {
      const token = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.authorization || '');
      if (!token || !await redis('HEXISTS', TOKENS, sha(token[1]))) return send(401, { error: 'not_joined' });
      const args = toArgs(changes);
      if (!args) return send(400, { error: 'bad_changes' });
      const flat = await redis('EVAL', MERGE, 1, DATA, ...args);
      const all = {};
      for (let i = 0; i < flat.length; i += 2) {
        const [at, value] = flat[i + 1].split(':');
        all[flat[i]] = [Number(at), value === '' ? null : Number(value)];
      }
      return send(200, { all });
    }

    if (action !== 'create' && action !== 'join') return send(400, { error: 'action' });
    if (typeof code !== 'string' || code.length < MIN_CODE || code.length > 100) return send(400, { error: 'bad_code' });
    if (action === 'create') {
      const salt = randomBytes(16).toString('hex');
      // NX: chỉ máy đầu tiên đặt được mã.
      if (!await redis('SET', CODE, salt + ':' + seal(code, salt), 'NX')) return send(409, { error: 'exists' });
      return send(200, { token: await newToken() });
    }
    const tries = await redis('INCR', TRIES);
    if (tries === 1) await redis('EXPIRE', TRIES, 3600);
    if (tries > MAX_TRIES) return send(429, { error: 'too_many' });
    const saved = await redis('GET', CODE);
    if (!saved) return send(409, { error: 'no_code' });
    const [salt, hash] = saved.split(':');
    if (!timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(seal(code, salt), 'hex'))) return send(403, { error: 'wrong_code' });
    await redis('DECR', TRIES);
    return send(200, { token: await newToken() });
  } catch (e) {
    console.error('danh-gia:', e.message);
    return send(502, { error: 'database' });
  }
};
