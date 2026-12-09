(function (global) {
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

  global.GameScoring = {
    STAGE_MULT,
    computeScore
  };
})(window);
