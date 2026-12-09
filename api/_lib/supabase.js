'use strict';

function getConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi.');
  }
  return { url: url.replace(/\/+$/, ''), key };
}

async function sbFetch(path, options = {}) {
  const { url, key } = getConfig();
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const res = await fetch(`${url}/rest/v1/${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch (_) {}

  if (!res.ok) {
    const msg = (json && (json.message || json.error)) || `Supabase error ${res.status}`;
    throw new Error(msg);
  }
  return json;
}

async function upsertPlayer(guestId, username) {
  const rows = await sbFetch('players?on_conflict=guest_id', {
    method: 'POST',
    headers: {
      Prefer: 'resolution=merge-duplicates,return=representation'
    },
    body: {
      guest_id: guestId,
      username,
      updated_at: new Date().toISOString()
    }
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

async function getPlayerByGuestId(guestId) {
  const qs = new URLSearchParams({
    guest_id: `eq.${guestId}`,
    select: 'id,guest_id,username'
  });
  const rows = await sbFetch(`players?${qs.toString()}`);
  return Array.isArray(rows) ? rows[0] : null;
}

async function getScoreRow(playerId, playDate, mode) {
  const qs = new URLSearchParams({
    player_id: `eq.${playerId}`,
    play_date: `eq.${playDate}`,
    mode: `eq.${mode}`,
    select: 'id,score'
  });
  const rows = await sbFetch(`scores?${qs.toString()}`);
  return Array.isArray(rows) ? rows[0] : null;
}

async function saveBestScore({ playerId, playDate, mode, stageIdx, score, won, durationSec }) {
  const existing = await getScoreRow(playerId, playDate, mode);
  if (existing) {
    if (score <= existing.score) {
      return { personalBest: existing.score, isNewBest: false };
    }
    const qs = new URLSearchParams({ id: `eq.${existing.id}` });
    await sbFetch(`scores?${qs.toString()}`, {
      method: 'PATCH',
      body: {
        stage_idx: stageIdx,
        score,
        won,
        duration_sec: durationSec,
        updated_at: new Date().toISOString()
      }
    });
    return { personalBest: score, isNewBest: true };
  }

  await sbFetch('scores', {
    method: 'POST',
    body: {
      player_id: playerId,
      play_date: playDate,
      mode,
      stage_idx: stageIdx,
      score,
      won,
      duration_sec: durationSec,
      updated_at: new Date().toISOString()
    }
  });
  return { personalBest: score, isNewBest: true };
}

async function getDailyLeaderboard(playDate, mode, limit = 25) {
  const qs = new URLSearchParams({
    play_date: `eq.${playDate}`,
    mode: `eq.${mode}`,
    select: 'score,stage_idx,won,updated_at,players(guest_id,username)',
    order: 'score.desc,updated_at.asc',
    limit: String(limit)
  });
  const rows = await sbFetch(`scores?${qs.toString()}`);
  return Array.isArray(rows) ? rows : [];
}

async function getPlayerRankOnDate(playerId, playDate, mode) {
  const row = await getScoreRow(playerId, playDate, mode);
  if (!row) return null;
  const qs = new URLSearchParams({
    play_date: `eq.${playDate}`,
    mode: `eq.${mode}`,
    score: `gt.${row.score}`,
    select: 'id'
  });
  const higher = await sbFetch(`scores?${qs.toString()}`);
  const countHigher = Array.isArray(higher) ? higher.length : 0;
  return { rank: countHigher + 1, score: row.score };
}

module.exports = {
  upsertPlayer,
  getPlayerByGuestId,
  saveBestScore,
  getDailyLeaderboard,
  getPlayerRankOnDate
};
