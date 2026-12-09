(function (global) {
  'use strict';

  const GUEST_KEY = 'kelinci_rts_guest_v1';
  const PB_KEY = 'kelinci_rts_pb_v1';

  function generateUuidV4() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return global.crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function sanitizeUsername(raw) {
    return String(raw || '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 16);
  }

  function validateUsername(raw) {
    const clean = sanitizeUsername(raw);
    if (clean.length < 2) {
      return { ok: false, reason: 'Username minimal 2 karakter.' };
    }
    if (!/^[a-zA-Z0-9 _.-]+$/.test(clean)) {
      return { ok: false, reason: 'Gunakan huruf, angka, spasi, _, -, atau titik saja.' };
    }
    return { ok: true, username: clean };
  }

  function getJakartaDateString() {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
    } catch (_) {
      const wib = new Date(Date.now() + 7 * 3600 * 1000);
      return wib.toISOString().slice(0, 10);
    }
  }

  function loadGuest() {
    try {
      const raw = localStorage.getItem(GUEST_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !data.guestId || !data.username) return null;
      return data;
    } catch (_) {
      return null;
    }
  }

  function saveGuest(username) {
    const check = validateUsername(username);
    if (!check.ok) return check;
    const existing = loadGuest();
    const guest = {
      guestId: (existing && existing.guestId) ? existing.guestId : generateUuidV4(),
      username: check.username
    };
    try {
      localStorage.setItem(GUEST_KEY, JSON.stringify(guest));
    } catch (_) {}
    return { ok: true, guest };
  }

  function getLocalBestToday() {
    const today = getJakartaDateString();
    try {
      const raw = localStorage.getItem(PB_KEY);
      if (!raw) return 0;
      const data = JSON.parse(raw);
      if (data && data.date === today) return Number(data.score) || 0;
    } catch (_) {}
    return 0;
  }

  function updateLocalBestToday(score) {
    const today = getJakartaDateString();
    const prev = getLocalBestToday();
    const best = Math.max(prev, Math.floor(score || 0));
    try {
      localStorage.setItem(PB_KEY, JSON.stringify({ date: today, score: best }));
    } catch (_) {}
    return { best, isNewBest: score > prev };
  }

  global.GuestSystem = {
    loadGuest,
    saveGuest,
    validateUsername,
    sanitizeUsername,
    getJakartaDateString,
    getLocalBestToday,
    updateLocalBestToday
  };
})(window);
