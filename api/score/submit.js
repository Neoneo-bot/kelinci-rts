'use strict';

const { getPlayerByGuestId, saveBestScore } = require('../_lib/supabase');
const { computeScore, validateMetricsPlausibility } = require('../_lib/scoring');
const {
  isValidUuidV4,
  getJakartaDateString,
  verifySessionToken,
  markSessionUsed,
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
  if (!checkRateLimit(`submit:${ip}`, 20, 60000)) {
    return res.status(429).json({ ok: false, error: 'Terlalu banyak submit skor. Tunggu sebentar.' });
  }

  try {
    const body = await readJsonBody(req);
    const { sessionToken, guestId, metrics } = body;

    if (!isValidUuidV4(guestId)) {
      return res.status(400).json({ ok: false, error: 'Guest ID tidak valid.' });
    }

    const session = verifySessionToken(sessionToken);
    if (!session || session.guestId !== guestId) {
      return res.status(401).json({ ok: false, error: 'Sesi permainan tidak valid atau kedaluwarsa.' });
    }

    if (!markSessionUsed(session.sid)) {
      return res.status(409).json({ ok: false, error: 'Skor untuk sesi ini sudah pernah dikirim.' });
    }

    const realElapsedSec = Math.max(1, (Date.now() - session.iat) / 1000);
    if (Number(metrics && metrics.stageIdx) !== session.stageIdx) {
      return res.status(400).json({ ok: false, error: 'Babak tidak sesuai dengan sesi.' });
    }

    const check = validateMetricsPlausibility(metrics, realElapsedSec);
    if (!check.ok) {
      return res.status(400).json({ ok: false, error: check.reason });
    }

    const player = await getPlayerByGuestId(guestId);
    if (!player) {
      return res.status(404).json({ ok: false, error: 'Pemain tidak ditemukan.' });
    }

    const score = computeScore(metrics);
    const playDate = getJakartaDateString();

    const saved = await saveBestScore({
      playerId: player.id,
      playDate,
      mode: session.mode || 'all',
      stageIdx: session.stageIdx,
      score,
      won: !!metrics.won,
      durationSec: Math.round(Number(metrics.simTime) || 0)
    });

    return res.status(200).json({
      ok: true,
      score,
      personalBest: saved.personalBest,
      isNewBest: saved.isNewBest,
      playDate
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'Gagal menyimpan skor.' });
  }
};
