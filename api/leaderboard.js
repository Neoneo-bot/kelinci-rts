'use strict';

const {
  getPlayerByGuestId,
  getDailyLeaderboard,
  getPlayerRankOnDate
} = require('../_lib/supabase');
const {
  isValidUuidV4,
  getJakartaDateString,
  checkRateLimit,
  getClientIp
} = require('../_lib/security');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(`lb:${ip}`, 45, 60000)) {
    return res.status(429).json({ ok: false, error: 'Terlalu banyak permintaan leaderboard.' });
  }

  try {
    const query = req.query || {};
    const mode = String(query.mode || 'all').slice(0, 24);
    const guestId = query.guestId;
    const playDate = getJakartaDateString();

    const rows = await getDailyLeaderboard(playDate, mode, 25);
    const entries = rows.map((r, idx) => ({
      rank: idx + 1,
      username: (r.players && r.players.username) || 'Kelinci',
      guestId: (r.players && r.players.guest_id) || null,
      score: r.score,
      stageIdx: r.stage_idx,
      won: r.won
    }));

    let myEntry = null;
    if (isValidUuidV4(guestId)) {
      const found = entries.find((e) => e.guestId === guestId);
      if (found) {
        myEntry = found;
      } else {
        const player = await getPlayerByGuestId(guestId);
        if (player) {
          const rankInfo = await getPlayerRankOnDate(player.id, playDate, mode);
          if (rankInfo) {
            myEntry = {
              rank: rankInfo.rank,
              username: player.username,
              guestId: player.guest_id,
              score: rankInfo.score
            };
          }
        }
      }
    }

    return res.status(200).json({
      ok: true,
      playDate,
      mode,
      entries,
      myEntry
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'Gagal memuat leaderboard.' });
  }
};
