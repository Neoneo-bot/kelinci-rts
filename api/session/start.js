'use strict';

const crypto = require('crypto');
const { upsertPlayer } = require('../_lib/supabase');
const {
  isValidUuidV4,
  sanitizeUsername,
  getJakartaDateString,
  signSessionToken,
  checkRateLimit,
  getClientIp
} = require('../_lib/security');

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = [];
  for await (const ch of req) chunks.push(ch);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(`start:${ip}`, 30, 60000)) {
    return res.status(429).json({ ok: false, error: 'Terlalu banyak permintaan. Coba lagi sebentar.' });
  }

  try {
    const body = await readJsonBody(req);
    const { guestId, username, stageIdx = 0, mode = 'all' } = body;

    if (!isValidUuidV4(guestId)) {
      return res.status(400).json({ ok: false, error: 'Guest ID tidak valid.' });
    }
    const cleanName = sanitizeUsername(username);
    if (!cleanName) {
      return res.status(400).json({ ok: false, error: 'Username harus 2-16 karakter (huruf/angka/spasi/_/-/.)' });
    }
    const stageNum = Number(stageIdx);
    if (!Number.isInteger(stageNum) || stageNum < 0 || stageNum > 2) {
      return res.status(400).json({ ok: false, error: 'Babak tidak valid.' });
    }

    const player = await upsertPlayer(guestId, cleanName);
    const sid = crypto.randomUUID();
    const sessionToken = signSessionToken({
      sid,
      guestId,
      playerId: player.id,
      stageIdx: stageNum,
      mode: String(mode || 'all').slice(0, 24),
      iat: Date.now()
    });

    return res.status(200).json({
      ok: true,
      sessionToken,
      playDate: getJakartaDateString()
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'Gagal memulai sesi.' });
  }
};
