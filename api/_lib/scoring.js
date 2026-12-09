'use strict';

const STAGE_MULT = [1.0, 1.35, 1.75];

function computeScore(metrics) {
  const stageIdx = Math.max(0, Math.min(2, Number(metrics.stageIdx) || 0));
  const mult = STAGE_MULT[stageIdx] || 1.0;

  const enemies = Math.max(0, Math.floor(Number(metrics.enemiesDefeated) || 0));
  const carrots = Math.max(0, Math.floor(Number(metrics.carrotsCollected) || 0));
  const buildings = Math.max(0, Math.floor(Number(metrics.buildingsBuilt) || 0));
  const units = Math.max(0, Math.floor(Number(metrics.unitsTrained) || 0));
  const wave = Math.max(0, Math.floor(Number(metrics.wave) || 0));
  const simTime = Math.max(0, Number(metrics.simTime) || 0);
  const hqHpRatio = Math.max(0, Math.min(1, Number(metrics.hqHpRatio) || 0));
  const won = !!metrics.won;

  const basePoints =
    enemies * 60 +
    carrots * 1 +
    buildings * 40 +
    units * 15 +
    wave * 50;

  const victoryBonus = won
    ? Math.round((800 + hqHpRatio * 400 + Math.max(0, 300 - simTime) * 3) * mult)
    : 0;

  return Math.max(0, Math.round(basePoints * mult) + victoryBonus);
}

function validateMetricsPlausibility(metrics, realElapsedSec) {
  if (!metrics || typeof metrics !== 'object') {
    return { ok: false, reason: 'Data pertandingan tidak valid.' };
  }
  const simTime = Number(metrics.simTime);
  const stageIdx = Number(metrics.stageIdx);
  const enemies = Number(metrics.enemiesDefeated);
  const carrots = Number(metrics.carrotsCollected);
  const buildings = Number(metrics.buildingsBuilt);
  const units = Number(metrics.unitsTrained);
  const wave = Number(metrics.wave);
  const hqHpRatio = Number(metrics.hqHpRatio);

  if (![simTime, stageIdx, enemies, carrots, buildings, units, wave, hqHpRatio].every(Number.isFinite)) {
    return { ok: false, reason: 'Format angka tidak valid.' };
  }
  if (stageIdx < 0 || stageIdx > 2 || !Number.isInteger(stageIdx)) {
    return { ok: false, reason: 'Babak tidak valid.' };
  }
  if (simTime < 4 || simTime > 7200) {
    return { ok: false, reason: 'Durasi pertandingan tidak wajar.' };
  }
  // Max speed is 2x, allow small tolerance (+15s)
  if (simTime > realElapsedSec * 2.2 + 15) {
    return { ok: false, reason: 'Durasi simulasi melebihi waktu nyata.' };
  }
  if (enemies < 0 || carrots < 0 || buildings < 0 || units < 0 || wave < 0) {
    return { ok: false, reason: 'Nilai statistik negatif ditolak.' };
  }
  if (hqHpRatio < 0 || hqHpRatio > 1) {
    return { ok: false, reason: 'Rasio HP tidak valid.' };
  }

  // Plausibility caps scaled by simTime
  const maxEnemies = Math.ceil(simTime * 1.5) + 12;
  const maxCarrots = Math.ceil(simTime * 45) + 300;
  const maxBuildings = Math.ceil(simTime / 4) + 8;
  const maxUnits = Math.ceil(simTime * 1.2) + 12;
  const maxWaves = Math.ceil(simTime / 8) + 3;

  if (enemies > maxEnemies || carrots > maxCarrots || buildings > maxBuildings || units > maxUnits || wave > maxWaves) {
    return { ok: false, reason: 'Statistik pertandingan melampaui batas kewajaran.' };
  }

  if (metrics.won && simTime < 10) {
    return { ok: false, reason: 'Kemenangan terlalu cepat untuk divalidasi.' };
  }

  return { ok: true };
}

module.exports = {
  STAGE_MULT,
  computeScore,
  validateMetricsPlausibility
};
