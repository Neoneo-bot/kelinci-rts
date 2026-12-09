(function (global) {
  'use strict';

  const LeaderboardClient = {
    currentSessionToken: null,

    canUseApi() {
      return typeof window !== 'undefined' &&
        (window.location.protocol === 'http:' || window.location.protocol === 'https:');
    },

    async startSession(guest, stageIdx) {
      this.currentSessionToken = null;
      if (!this.canUseApi() || !guest) return null;
      try {
        const res = await fetch('/api/session/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            guestId: guest.guestId,
            username: guest.username,
            stageIdx,
            mode: 'all'
          })
        });
        if (!res.ok) return null;
        const data = await res.json();
        if (data && data.sessionToken) {
          this.currentSessionToken = data.sessionToken;
          return data;
        }
      } catch (_) {}
      return null;
    },

    async submitScore(guest, metrics) {
      const localScore = global.GameScoring ? global.GameScoring.computeScore(metrics) : 0;
      const localRes = global.GuestSystem
        ? global.GuestSystem.updateLocalBestToday(localScore)
        : { best: localScore, isNewBest: false };

      if (!this.canUseApi() || !guest || !this.currentSessionToken) {
        return {
          online: false,
          score: localScore,
          personalBest: localRes.best,
          isNewBest: localRes.isNewBest,
          message: 'ℹ️ Mode lokal aktif (hubungkan Vercel + Supabase untuk ranking online).'
        };
      }

      const token = this.currentSessionToken;
      this.currentSessionToken = null; // Prevent accidental double-submit

      try {
        const res = await fetch('/api/score/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionToken: token,
            guestId: guest.guestId,
            metrics
          })
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) {
          return {
            online: false,
            score: localScore,
            personalBest: localRes.best,
            isNewBest: false,
            message: (data && data.error) ? `⚠️ ${data.error}` : '⚠️ Gagal mengirim skor ke server.'
          };
        }
        if (global.GuestSystem) {
          global.GuestSystem.updateLocalBestToday(data.personalBest);
        }
        return {
          online: true,
          score: data.score,
          personalBest: data.personalBest,
          isNewBest: data.isNewBest,
          playDate: data.playDate,
          message: data.isNewBest
            ? `🎉 Rekor terbaik baru hari ini: ${data.personalBest} poin!`
            : `✅ Skor tersimpan • Rekor hari ini: ${data.personalBest} poin`
        };
      } catch (_) {
        return {
          online: false,
          score: localScore,
          personalBest: localRes.best,
          isNewBest: localRes.isNewBest,
          message: 'ℹ️ Koneksi server tidak tersedia; skor tersimpan lokal.'
        };
      }
    },

    async fetchLeaderboard(guest) {
      const today = global.GuestSystem ? global.GuestSystem.getJakartaDateString() : '';
      if (!this.canUseApi()) {
        return { online: false, playDate: today, entries: [], myEntry: null };
      }
      try {
        const qs = new URLSearchParams({ mode: 'all' });
        if (guest && guest.guestId) qs.set('guestId', guest.guestId);
        const res = await fetch(`/api/leaderboard?${qs.toString()}`);
        if (!res.ok) return { online: false, playDate: today, entries: [], myEntry: null };
        const data = await res.json();
        return {
          online: true,
          playDate: data.playDate || today,
          entries: Array.isArray(data.entries) ? data.entries : [],
          myEntry: data.myEntry || null
        };
      } catch (_) {
        return { online: false, playDate: today, entries: [], myEntry: null };
      }
    },

    renderLeaderboardModal(data, guest) {
      const dateLabel = document.getElementById('lbDateLabel');
      const myRankBox = document.getElementById('lbMyRankBox');
      const listWrap = document.getElementById('lbListWrap');

      dateLabel.textContent = `Tanggal WIB: ${data.playDate || '-'}`;
      listWrap.innerHTML = '';

      if (data.myEntry) {
        myRankBox.classList.remove('hidden');
        myRankBox.innerHTML = '';
        const left = document.createElement('span');
        left.textContent = `Posisi Kamu: #${data.myEntry.rank} (${data.myEntry.username})`;
        const right = document.createElement('span');
        right.textContent = `${data.myEntry.score} poin`;
        myRankBox.appendChild(left);
        myRankBox.appendChild(right);
      } else if (guest && global.GuestSystem) {
        const localBest = global.GuestSystem.getLocalBestToday();
        if (localBest > 0) {
          myRankBox.classList.remove('hidden');
          myRankBox.innerHTML = '';
          const left = document.createElement('span');
          left.textContent = `Pemain: ${guest.username}`;
          const right = document.createElement('span');
          right.textContent = `Rekor Lokal Hari Ini: ${localBest} poin`;
          myRankBox.appendChild(left);
          myRankBox.appendChild(right);
        } else {
          myRankBox.classList.add('hidden');
        }
      } else {
        myRankBox.classList.add('hidden');
      }

      if (!data.online) {
        const empty = document.createElement('div');
        empty.className = 'lb-empty';
        empty.textContent = 'Leaderboard online belum terhubung. Deploy ke Vercel & atur Supabase untuk melihat ranking publik.';
        listWrap.appendChild(empty);
        return;
      }

      if (data.entries.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'lb-empty';
        empty.textContent = 'Belum ada skor tercatat hari ini. Jadilah juara pertama!';
        listWrap.appendChild(empty);
        return;
      }

      const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };
      data.entries.forEach((entry) => {
        const row = document.createElement('div');
        row.className = 'lb-row';
        if (entry.rank <= 3) row.classList.add(`top-${entry.rank}`);
        if (guest && entry.guestId === guest.guestId) row.classList.add('is-me');

        const left = document.createElement('div');
        left.className = 'lb-left';

        const rankSpan = document.createElement('span');
        rankSpan.className = 'lb-rank';
        rankSpan.textContent = medals[entry.rank] || `#${entry.rank}`;

        const nameSpan = document.createElement('span');
        nameSpan.textContent = entry.username;

        left.appendChild(rankSpan);
        left.appendChild(nameSpan);

        const scoreSpan = document.createElement('span');
        scoreSpan.className = 'lb-score';
        scoreSpan.textContent = entry.score.toLocaleString('id-ID');

        row.appendChild(left);
        row.appendChild(scoreSpan);
        listWrap.appendChild(row);
      });
    }
  };

  global.LeaderboardClient = LeaderboardClient;
})(window);
