(function () {
  'use strict';

  const WORLD_W = 1400;
  const WORLD_H = 740;
  const BUILD_BOUNDS = { minX: 85, maxX: 790, minY: 210, maxY: 655 };
  const STORAGE_KEY = 'kelinci_rts_cleared_v1';

  const STAGES = [
    {
      id: 0,
      name: 'Babak 1: Padang Rumput Damai',
      shortName: 'Babak 1',
      startCarrot: 95,
      enemyHqHp: 260,
      waveInterval: 17,
      firstWaveDelay: 12,
      towers: [],
      wavePool: (w) => {
        const list = [];
        const count = Math.min(6, 1 + Math.ceil(w * 0.75));
        for (let i = 0; i < count; i++) {
          list.push(w >= 3 && i % 3 === 2 ? 'rubah' : 'serigala');
        }
        if (w >= 5) list.push('baja');
        return list;
      }
    },
    {
      id: 1,
      name: 'Babak 2: Lembah Wortel Emas',
      shortName: 'Babak 2',
      startCarrot: 105,
      enemyHqHp: 420,
      waveInterval: 15,
      firstWaveDelay: 10,
      towers: [{ x: 1060, y: 310 }],
      wavePool: (w) => {
        const list = [];
        const count = Math.min(8, 2 + w);
        for (let i = 0; i < count; i++) {
          if (i % 4 === 3 && w >= 2) list.push('baja');
          else if (i % 3 === 1) list.push('rubah');
          else list.push('serigala');
        }
        if (w >= 5) list.push('bos');
        return list;
      }
    },
    {
      id: 2,
      name: 'Babak 3: Benteng Serigala Alfa',
      shortName: 'Babak 3',
      startCarrot: 120,
      enemyHqHp: 640,
      waveInterval: 13.5,
      firstWaveDelay: 9,
      towers: [
        { x: 1045, y: 280 },
        { x: 1045, y: 580 }
      ],
      wavePool: (w) => {
        const list = [];
        const count = Math.min(9, 3 + w);
        for (let i = 0; i < count; i++) {
          if (i % 3 === 2) list.push('baja');
          else if (i % 2 === 1) list.push('rubah');
          else list.push('serigala');
        }
        if (w >= 3) list.push('bos');
        return list;
      }
    }
  ];

  const BUILD_DEFS = {
    pos: {
      name: 'Pos Wortel',
      cost: 45,
      r: 34,
      maxHp: 130,
      income: 4.5,
      popBonus: 4,
      desc: (b) => `HP: ${Math.ceil(b.hp)}/${b.maxHp} • +${b.income.toFixed(1)} wortel/dtk • +4 Pop`
    },
    barak: {
      name: 'Balai Rekrutmen',
      cost: 60,
      r: 36,
      maxHp: 165,
      popBonus: 4,
      autoInterval: 15,
      desc: (b) => `HP: ${Math.ceil(b.hp)}/${b.maxHp} • Auto-latih Pejuang (${b.autoInterval}dtk) • +4 Pop`
    },
    penahan: {
      name: 'Penahan Wortel',
      cost: 35,
      r: 32,
      maxHp: 280,
      storageBonus: 90,
      desc: (b) => `HP: ${Math.ceil(b.hp)}/${b.maxHp} • +${b.storageBonus} Kapasitas • Tembok`
    },
    menara: {
      name: 'Menara Ketapel',
      cost: 55,
      r: 32,
      maxHp: 150,
      range: 270,
      damage: 17,
      fireRate: 1.15,
      desc: (b) => `HP: ${Math.ceil(b.hp)}/${b.maxHp} • Serangan ${b.damage} (Area) • Jarak ${b.range}`
    }
  };

  const UNIT_DEFS = {
    pekerja: { name: 'Pekerja', cost: 20, hp: 46, speed: 98, r: 14, dmg: 0, range: 0, atkCd: 1, requiresBarak: false },
    pejuang: { name: 'Pejuang', cost: 25, hp: 78, speed: 108, r: 15, dmg: 12, range: 34, atkCd: 0.72, requiresBarak: false },
    pemanah: { name: 'Pemanah', cost: 35, hp: 54, speed: 94, r: 14, dmg: 14, range: 230, atkCd: 1.0, requiresBarak: true, ranged: true },
    kesatria: { name: 'Kesatria', cost: 55, hp: 185, speed: 76, r: 18, dmg: 20, range: 38, atkCd: 0.92, requiresBarak: true, cleave: true }
  };

  const ENEMY_DEFS = {
    serigala: { name: 'Serigala Pramuka', hp: 64, speed: 92, r: 15, dmg: 9, range: 34, atkCd: 0.85 },
    rubah: { name: 'Rubah Pelontar', hp: 50, speed: 84, r: 14, dmg: 11, range: 205, atkCd: 1.15, ranged: true },
    baja: { name: 'Serigala Baja', hp: 165, speed: 66, r: 18, dmg: 16, range: 38, atkCd: 1.05 },
    bos: { name: 'Bos Serigala Alfa', hp: 340, speed: 58, r: 24, dmg: 24, range: 46, atkCd: 1.0, cleave: true }
  };

  // DOM References
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const topHud = document.getElementById('topHud');
  const bottomDock = document.getElementById('bottomDock');
  const toastBanner = document.getElementById('toastBanner');
  const buildingPanel = document.getElementById('buildingPanel');
  const startModal = document.getElementById('startModal');
  const infoModal = document.getElementById('infoModal');
  const endModal = document.getElementById('endModal');

  const elPlayerHpText = document.getElementById('playerHpText');
  const elPlayerHpFill = document.getElementById('playerHpFill');
  const elEnemyHpText = document.getElementById('enemyHpText');
  const elEnemyHpFill = document.getElementById('enemyHpFill');
  const elCarrotText = document.getElementById('carrotText');
  const elCarrotRateText = document.getElementById('carrotRateText');
  const elPopText = document.getElementById('popText');
  const elScoreText = document.getElementById('scoreText');
  const elStageTitleHud = document.getElementById('stageTitleHud');
  const elWaveText = document.getElementById('waveText');
  const elTimerText = document.getElementById('timerText');
  const elSelectedCount = document.getElementById('selectedCount');
  const elSkillCdText = document.getElementById('skillCdText');

  const btnSpeed = document.getElementById('btnSpeed');
  const btnPause = document.getElementById('btnPause');
  const btnSound = document.getElementById('btnSound');
  const btnStance = document.getElementById('btnStance');
  const btnRally = document.getElementById('btnRally');
  const btnSkill = document.getElementById('btnSkill');

  const buildCards = Array.from(document.querySelectorAll('.build-card'));
  const unitCards = Array.from(document.querySelectorAll('.unit-card'));
  const stageCards = Array.from(document.querySelectorAll('.stage-card'));

  // Ambient Scenery
  const clouds = [
    { x: 120, y: 74, r: 26, speed: 12 },
    { x: 480, y: 98, r: 20, speed: 9 },
    { x: 860, y: 66, r: 30, speed: 14 },
    { x: 1210, y: 105, r: 22, speed: 10 }
  ];
  const grassTufts = [];
  for (let i = 0; i < 42; i++) {
    grassTufts.push({
      x: 45 + (i * 33) % (WORLD_W - 80),
      y: 205 + ((i * 97) % 485),
      phase: i * 0.7,
      flower: i % 5 === 0 ? (i % 10 === 0 ? '#fff59d' : '#f8bbd0') : null
    });
  }

  // Persistent Stage Stars
  let clearedStages = {};
  try {
    clearedStages = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch (_) {
    clearedStages = {};
  }

  function saveStageCleared(idx) {
    clearedStages[idx] = true;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clearedStages));
    } catch (_) {}
    refreshStageStars();
  }

  function refreshStageStars() {
    document.querySelectorAll('.stage-star').forEach((el) => {
      const idx = el.getAttribute('data-star');
      el.textContent = clearedStages[idx] ? '⭐' : '☆';
    });
  }

  // Viewport Transform State
  const view = { w: 1280, h: 720, dpr: 1, scale: 1, offsetX: 0, offsetY: 0 };

  function updateViewport() {
    view.dpr = Math.min(window.devicePixelRatio || 1, 2);
    view.w = window.innerWidth;
    view.h = window.innerHeight;
    canvas.width = Math.floor(view.w * view.dpr);
    canvas.height = Math.floor(view.h * view.dpr);

    const hudTop = topHud.classList.contains('hidden') ? 16 : (topHud.getBoundingClientRect().bottom + 6);
    const dockTop = bottomDock.classList.contains('hidden') ? (view.h - 16) : (bottomDock.getBoundingClientRect().top - 6);
    const availH = Math.max(220, dockTop - hudTop);
    const availW = Math.max(300, view.w - 16);

    view.scale = Math.min(availW / WORLD_W, availH / WORLD_H);
    view.offsetX = (view.w - WORLD_W * view.scale) * 0.5;
    view.offsetY = hudTop + (availH - WORLD_H * view.scale) * 0.5;
  }

  function screenToWorld(sx, sy) {
    return {
      x: (sx - view.offsetX) / view.scale,
      y: (sy - view.offsetY) / view.scale
    };
  }

  window.addEventListener('resize', updateViewport);

  // Game State
  let selectedStageIdx = 0;
  let nextId = 1;
  let state = null;

  function createInitialState(stageIdx) {
    const cfg = STAGES[stageIdx];
    nextId = 1;
    const s = {
      mode: 'playing',
      stageIdx,
      cfg,
      time: 0,
      simTime: 0,
      speedMult: 1,
      carrot: cfg.startCarrot,
      maxCarrot: 180,
      carrotRate: 3.0,
      wave: 0,
      waveTimer: cfg.firstWaveDelay,
      bossSpawnedOnLowHp: false,
      placingBuild: null,
      settingRally: false,
      stance: 'attack', // 'attack' | 'defend'
      rallyPoint: { x: 520, y: 430 },
      skillCooldown: 4,
      skillMaxCooldown: 22,
      selectedBuildingId: null,
      selectedUnitIds: new Set(),
      pointer: {
        x: 400,
        y: 400,
        down: false,
        dragging: false,
        startX: 0,
        startY: 0,
        currX: 0,
        currY: 0
      },
      buildings: [],
      units: [],
      patches: [],
      projectiles: [],
      particles: [],
      floatTexts: [],
      indicators: [],
      toastTimer: 0,
      stats: {
        carrotsCollected: 0,
        buildingsBuilt: 0,
        unitsTrained: 0,
        enemiesDefeated: 0
      }
    };

    // Player Main HQ (includes built-in carrot watch-slingshot)
    s.buildings.push({
      id: nextId++,
      team: 'player',
      kind: 'hq',
      name: 'Markas Kelinci',
      x: 150,
      y: 430,
      r: 48,
      hp: 450,
      maxHp: 450,
      level: 1,
      income: 3.0,
      range: 235,
      damage: 10,
      fireRate: 1.35,
      fireTimer: 0.4,
      aimAngle: 0,
      hurtFlash: 0,
      spawnAnim: 0
    });

    // Enemy Main HQ
    s.buildings.push({
      id: nextId++,
      team: 'enemy',
      kind: 'enemy_hq',
      name: 'Kemah Serigala',
      x: 1245,
      y: 430,
      r: 52,
      hp: cfg.enemyHqHp,
      maxHp: cfg.enemyHqHp,
      level: 1,
      hurtFlash: 0,
      spawnAnim: 0
    });

    // Optional Enemy Watchtowers
    for (const t of cfg.towers) {
      s.buildings.push({
        id: nextId++,
        team: 'enemy',
        kind: 'enemy_tower',
        name: 'Menara Serigala',
        x: t.x,
        y: t.y,
        r: 30,
        hp: 190,
        maxHp: 190,
        range: 255,
        damage: 13,
        fireRate: 1.35,
        fireTimer: 0.5,
        aimAngle: Math.PI,
        hurtFlash: 0,
        spawnAnim: 0
      });
    }

    // Carrot Patches
    const patchLayout = [
      { x: 315, y: 265, amount: 180, maxAmount: 180, regen: 2.8, golden: false },
      { x: 325, y: 595, amount: 180, maxAmount: 180, regen: 2.8, golden: false },
      { x: 655, y: 255, amount: 240, maxAmount: 240, regen: 3.4, golden: false },
      { x: 665, y: 605, amount: 240, maxAmount: 240, regen: 3.4, golden: false },
      { x: 755, y: 430, amount: 300, maxAmount: 300, regen: 4.2, golden: true }
    ];
    for (const p of patchLayout) {
      s.patches.push({ id: nextId++, ...p });
    }

    // Starting worker bunny + 1 guard fighter
    spawnUnitEntity(s, 'player', 'pekerja', 225, 385);
    spawnUnitEntity(s, 'player', 'pejuang', 260, 435);

    recalcEconomy(s);
    return s;
  }

  // Idle background state for menu
  let menuBgState = createInitialState(0);
  menuBgState.mode = 'menu';

  function getActiveState() {
    return state || menuBgState;
  }

  function showToast(text, kind = 'normal', duration = 3.2) {
    if (!state) return;
    toastBanner.textContent = text;
    toastBanner.className = 'toast-banner' + (kind === 'warn' ? ' warn' : kind === 'good' ? ' good' : '');
    toastBanner.classList.remove('hidden');
    state.toastTimer = duration;
  }

  function addFloatText(s, x, y, text, color = '#fff') {
    s.floatTexts.push({ x, y, text, color, life: 1.0, maxLife: 1.0 });
  }

  function addParticles(s, x, y, color, count = 7, speed = 75) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.4 + Math.random() * 0.7);
      s.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 20,
        r: 2.5 + Math.random() * 3.5,
        color,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75
      });
    }
  }

  function spawnUnitEntity(s, team, kind, x, y) {
    const def = team === 'player' ? UNIT_DEFS[kind] : ENEMY_DEFS[kind];
    const u = {
      id: nextId++,
      team,
      kind,
      name: def.name,
      x,
      y,
      vx: 0,
      vy: 0,
      r: def.r,
      hp: def.hp,
      maxHp: def.hp,
      speed: def.speed,
      dmg: def.dmg,
      range: def.range,
      atkCd: def.atkCd,
      atkTimer: 0,
      ranged: !!def.ranged,
      cleave: !!def.cleave,
      facing: team === 'player' ? 1 : -1,
      hurtFlash: 0,
      attackAnim: 0,
      buffTimer: 0,
      orderPos: null,
      // Worker state
      wState: 'to_patch',
      targetPatchId: null,
      harvestTimer: 0,
      carry: 0
    };
    s.units.push(u);
    addParticles(s, x, y, team === 'player' ? '#d7f9e2' : '#f8c8d0', 6, 55);
    return u;
  }

  function getPopStats(s) {
    let used = 0;
    for (const u of s.units) {
      if (u.team === 'player') used++;
    }
    let cap = 12;
    for (const b of s.buildings) {
      if (b.team === 'player' && b.popBonus) cap += b.popBonus;
    }
    return { used, cap: Math.min(32, cap) };
  }

  function recalcEconomy(s) {
    let rate = 0;
    let cap = 180;
    for (const b of s.buildings) {
      if (b.team !== 'player') continue;
      if (b.income) rate += b.income;
      if (b.storageBonus) cap += b.storageBonus;
    }
    s.carrotRate = rate;
    s.maxCarrot = cap;
    if (s.carrot > s.maxCarrot) s.carrot = s.maxCarrot;
  }

  function hasPlayerBarak(s) {
    return s.buildings.some((b) => b.team === 'player' && b.kind === 'barak');
  }

  function getPlayerHQ(s) {
    return s.buildings.find((b) => b.team === 'player' && b.kind === 'hq');
  }

  function getEnemyHQ(s) {
    return s.buildings.find((b) => b.team === 'enemy' && b.kind === 'enemy_hq');
  }

  function canPlaceBuilding(s, kind, wx, wy) {
    const def = BUILD_DEFS[kind];
    if (!def) return { ok: false, reason: 'Bangunan tidak dikenal' };
    if (wx < BUILD_BOUNDS.minX || wx > BUILD_BOUNDS.maxX || wy < BUILD_BOUNDS.minY || wy > BUILD_BOUNDS.maxY) {
      return { ok: false, reason: 'Letakkan di wilayah hijau pemain!' };
    }
    for (const b of s.buildings) {
      const minD = b.r + def.r + 14;
      if (Math.hypot(wx - b.x, wy - b.y) < minD) {
        return { ok: false, reason: 'Terlalu dekat dengan bangunan lain!' };
      }
    }
    for (const p of s.patches) {
      if (Math.hypot(wx - p.x, wy - p.y) < def.r + 42) {
        return { ok: false, reason: 'Jangan menutupi ladang wortel!' };
      }
    }
    if (s.carrot < def.cost) {
      return { ok: false, reason: 'Wortel tidak cukup!' };
    }
    return { ok: true };
  }

  function placeBuilding(s, kind, wx, wy) {
    const check = canPlaceBuilding(s, kind, wx, wy);
    if (!check.ok) {
      SoundFX.playError();
      showToast(check.reason, 'warn', 2.2);
      return false;
    }
    const def = BUILD_DEFS[kind];
    s.carrot -= def.cost;
    const b = {
      id: nextId++,
      team: 'player',
      kind,
      name: def.name,
      x: wx,
      y: wy,
      r: def.r,
      hp: def.maxHp,
      maxHp: def.maxHp,
      level: 1,
      totalSpent: def.cost,
      income: def.income || 0,
      popBonus: def.popBonus || 0,
      storageBonus: def.storageBonus || 0,
      range: def.range || 0,
      damage: def.damage || 0,
      fireRate: def.fireRate || 0,
      fireTimer: 0.4,
      aimAngle: 0,
      autoInterval: def.autoInterval || 0,
      autoTimer: def.autoInterval ? 10 : 0,
      hurtFlash: 0,
      spawnAnim: 1
    };
    s.buildings.push(b);
    s.stats.buildingsBuilt++;
    recalcEconomy(s);
    s.placingBuild = null;
    SoundFX.playBuild();
    addParticles(s, wx, wy, '#ffe599', 10, 80);
    addFloatText(s, wx, wy - 30, `${def.name} Selesai!`, '#2e7d32');
    showToast(`${def.name} berhasil dibangun!`, 'good', 2.2);
    return true;
  }

  function trainUnit(kind) {
    if (!state || state.mode !== 'playing') return;
    const def = UNIT_DEFS[kind];
    if (!def) return;
    if (def.requiresBarak && !hasPlayerBarak(state)) {
      SoundFX.playError();
      showToast('Bangun Balai Rekrutmen dulu untuk melatih ' + def.name + '!', 'warn', 2.6);
      return;
    }
    const pop = getPopStats(state);
    if (pop.used >= pop.cap) {
      SoundFX.playError();
      showToast('Kapasitas pasukan penuh! Bangun Pos Wortel / Balai Rekrutmen.', 'warn', 2.6);
      return;
    }
    if (state.carrot < def.cost) {
      SoundFX.playError();
      showToast('Wortel tidak cukup!', 'warn', 2.0);
      return;
    }

    state.carrot -= def.cost;
    state.stats.unitsTrained++;

    // Spawn from forward barak for combat units, or HQ for worker
    let origin = getPlayerHQ(state);
    if (kind !== 'pekerja') {
      const baraks = state.buildings.filter((b) => b.team === 'player' && b.kind === 'barak');
      if (baraks.length > 0) {
        baraks.sort((a, b) => b.x - a.x);
        origin = baraks[0];
      }
    }
    const sx = (origin ? origin.x : 150) + 42 + (Math.random() - 0.5) * 18;
    const sy = (origin ? origin.y : 430) + (Math.random() - 0.5) * 44;
    spawnUnitEntity(state, 'player', kind, sx, sy);
    SoundFX.playSpawn();
  }

  function activateSkill() {
    if (!state || state.mode !== 'playing') return;
    if (state.skillCooldown > 0) {
      SoundFX.playError();
      return;
    }
    state.skillCooldown = state.skillMaxCooldown;
    SoundFX.playSkill();

    // Bonus carrots + heal + buff all friendly units & buildings
    const bonus = 25;
    state.carrot = Math.min(state.maxCarrot, state.carrot + bonus);
    state.stats.carrotsCollected += bonus;

    for (const u of state.units) {
      if (u.team === 'player') {
        u.hp = Math.min(u.maxHp, u.hp + 25);
        u.buffTimer = 6.0;
        addParticles(state, u.x, u.y, '#ffd54f', 6, 65);
      }
    }
    for (const b of state.buildings) {
      if (b.team === 'player') {
        b.hp = Math.min(b.maxHp, b.hp + 30);
        addParticles(state, b.x, b.y, '#a5d6a7', 7, 70);
      }
    }
    for (let i = 0; i < 16; i++) {
      addFloatText(
        state,
        180 + Math.random() * 760,
        220 + Math.random() * 380,
        i % 3 === 0 ? '+🥕' : '✨',
        '#ff8f00'
      );
    }
    showToast('✨ Hujan Wortel! +25 Wortel, pulih HP & +45% kecepatan!', 'good', 3.2);
  }

  function openBuildingPanel(b) {
    if (!state || !b || b.team !== 'player') {
      closeBuildingPanel();
      return;
    }
    state.selectedBuildingId = b.id;
    refreshBuildingPanel();
    buildingPanel.classList.remove('hidden');
  }

  function closeBuildingPanel() {
    if (state) state.selectedBuildingId = null;
    buildingPanel.classList.add('hidden');
  }

  function getUpgradeCost(b) {
    if (b.level >= 3) return null;
    const base = b.kind === 'hq' ? 85 : BUILD_DEFS[b.kind].cost;
    return Math.round(base * (b.level === 1 ? 1.2 : 1.65));
  }

  function refreshBuildingPanel() {
    if (!state || !state.selectedBuildingId) return;
    const b = state.buildings.find((x) => x.id === state.selectedBuildingId);
    if (!b) {
      closeBuildingPanel();
      return;
    }
    document.getElementById('selBuildName').textContent = `${b.name} Lv.${b.level}`;
    if (b.kind === 'hq') {
      document.getElementById('selBuildDesc').textContent = `HP: ${Math.ceil(b.hp)}/${b.maxHp} • +${b.income.toFixed(1)} wortel/dtk • Pelontar ${b.damage}`;
    } else {
      document.getElementById('selBuildDesc').textContent = BUILD_DEFS[b.kind].desc(b);
    }

    const upgBtn = document.getElementById('btnUpgradeBuild');
    const repBtn = document.getElementById('btnRepairBuild');
    const sellBtn = document.getElementById('btnSellBuild');

    const upgCost = getUpgradeCost(b);
    if (upgCost === null) {
      upgBtn.disabled = true;
      upgBtn.innerHTML = '⭐ Level Maks';
    } else {
      upgBtn.disabled = state.carrot < upgCost;
      upgBtn.innerHTML = `⬆️ Naik Level (<span>${upgCost}</span>🥕)`;
    }

    const missingHp = Math.ceil(b.maxHp - b.hp);
    const repCost = missingHp > 0 ? Math.max(5, Math.ceil(missingHp * 0.2)) : 0;
    repBtn.disabled = missingHp <= 0 || state.carrot < repCost;
    repBtn.innerHTML = missingHp <= 0 ? '💚 Penuh' : `🔧 Perbaiki (<span>${repCost}</span>🥕)`;

    sellBtn.style.display = b.kind === 'hq' ? 'none' : 'inline-block';
  }

  function upgradeSelectedBuilding() {
    if (!state || !state.selectedBuildingId) return;
    const b = state.buildings.find((x) => x.id === state.selectedBuildingId);
    if (!b) return;
    const cost = getUpgradeCost(b);
    if (!cost || state.carrot < cost) {
      SoundFX.playError();
      return;
    }
    state.carrot -= cost;
    b.totalSpent = (b.totalSpent || 0) + cost;
    b.level++;
    b.maxHp = Math.round(b.maxHp * 1.38);
    b.hp = Math.min(b.maxHp, b.hp + Math.round(b.maxHp * 0.35));
    if (b.income) b.income = +(b.income * 1.55).toFixed(1);
    if (b.storageBonus) b.storageBonus += 55;
    if (b.damage) b.damage = Math.round(b.damage * 1.42);
    if (b.range) b.range += 35;
    if (b.fireRate) b.fireRate = Math.max(0.6, +(b.fireRate * 0.84).toFixed(2));
    if (b.autoInterval) b.autoInterval = Math.max(8, b.autoInterval - 3);
    b.spawnAnim = 1;

    recalcEconomy(state);
    SoundFX.playUpgrade();
    addParticles(state, b.x, b.y, '#ffd970', 12, 90);
    addFloatText(state, b.x, b.y - 34, `Naik Lv.${b.level}!`, '#c96814');
    refreshBuildingPanel();
  }

  function repairSelectedBuilding() {
    if (!state || !state.selectedBuildingId) return;
    const b = state.buildings.find((x) => x.id === state.selectedBuildingId);
    if (!b) return;
    const missing = Math.ceil(b.maxHp - b.hp);
    if (missing <= 0) return;
    const cost = Math.max(5, Math.ceil(missing * 0.2));
    if (state.carrot < cost) {
      SoundFX.playError();
      return;
    }
    state.carrot -= cost;
    b.hp = b.maxHp;
    SoundFX.playBuild();
    addParticles(state, b.x, b.y, '#8fd9a8', 8, 60);
    addFloatText(state, b.x, b.y - 28, 'Diperbaiki!', '#2e7d32');
    refreshBuildingPanel();
  }

  function sellSelectedBuilding() {
    if (!state || !state.selectedBuildingId) return;
    const idx = state.buildings.findIndex((x) => x.id === state.selectedBuildingId);
    if (idx === -1) return;
    const b = state.buildings[idx];
    if (b.kind === 'hq') return;
    const refund = Math.round((b.totalSpent || 30) * 0.5);
    state.carrot = Math.min(state.maxCarrot, state.carrot + refund);
    state.buildings.splice(idx, 1);
    recalcEconomy(state);
    closeBuildingPanel();
    SoundFX.playHarvest();
    addFloatText(state, b.x, b.y - 20, `+${refund} 🥕`, '#c96814');
  }

  // Simulation Update
  function updateSimulation(dtRaw) {
    const s = getActiveState();
    const dt = dtRaw * (s.mode === 'playing' ? s.speedMult : 1);
    s.time += dt;

    if (s.mode !== 'playing') return;
    s.simTime += dt;

    // Toast fade
    if (s.toastTimer > 0) {
      s.toastTimer -= dtRaw;
      if (s.toastTimer <= 0) toastBanner.classList.add('hidden');
    }

    // Skill cooldown
    if (s.skillCooldown > 0) {
      s.skillCooldown = Math.max(0, s.skillCooldown - dt);
    }

    // Passive carrot generation
    s.carrot += s.carrotRate * dt;
    if (s.carrot > s.maxCarrot) s.carrot = s.maxCarrot;
    s.stats.carrotsCollected += s.carrotRate * dt;

    // Carrot patch regeneration
    for (const p of s.patches) {
      if (p.amount < p.maxAmount) {
        p.amount = Math.min(p.maxAmount, p.amount + p.regen * dt);
      }
    }

    // Enemy Wave Spawner
    const enemyHQ = getEnemyHQ(s);
    if (enemyHQ) {
      s.waveTimer -= dt;
      if (s.waveTimer <= 0) {
        s.wave++;
        s.waveTimer = s.cfg.waveInterval;
        const pool = s.cfg.wavePool(s.wave);
        pool.forEach((kind, i) => {
          const sy = 310 + ((i * 58) % 240) + (Math.random() - 0.5) * 20;
          const sx = enemyHQ.x - 45 - (i % 2) * 28;
          spawnUnitEntity(s, 'enemy', kind, sx, sy);
        });
        SoundFX.playWave();
        showToast(`⚠️ Gelombang Musuh ke-${s.wave} datang!`, 'warn', 2.8);
      }

      // Desperation Bos Serigala Alfa if Enemy HQ drops below 50% HP
      if (!s.bossSpawnedOnLowHp && enemyHQ.hp < enemyHQ.maxHp * 0.5) {
        s.bossSpawnedOnLowHp = true;
        spawnUnitEntity(s, 'enemy', 'bos', enemyHQ.x - 50, enemyHQ.y);
        SoundFX.playWave();
        showToast('🐺 Bos Serigala Alfa keluar mempertahankan kemah!', 'warn', 3.5);
      }
    }

    // Buildings Update (Towers & Auto-barracks)
    for (const b of s.buildings) {
      if (b.hurtFlash > 0) b.hurtFlash = Math.max(0, b.hurtFlash - dt);
      if (b.spawnAnim > 0) b.spawnAnim = Math.max(0, b.spawnAnim - dt * 3);

      // Balai Rekrutmen auto-train
      if (b.team === 'player' && b.kind === 'barak') {
        const pop = getPopStats(s);
        if (pop.used < pop.cap) {
          b.autoTimer += dt;
          if (b.autoTimer >= b.autoInterval) {
            b.autoTimer = 0;
            spawnUnitEntity(s, 'player', 'pejuang', b.x + 38, b.y + (Math.random() - 0.5) * 30);
            s.stats.unitsTrained++;
            addFloatText(s, b.x, b.y - 34, 'Pejuang Siap!', '#3fa264');
          }
        }
      }

      // Defensive Towers & HQ watch-slingshot
      if ((b.kind === 'menara' || b.kind === 'enemy_tower' || b.kind === 'hq') && b.fireRate > 0) {
        b.fireTimer -= dt;
        if (b.fireTimer <= 0) {
          const target = findClosestEnemy(s, b.team, b.x, b.y, b.range);
          if (target) {
            b.fireTimer = b.fireRate;
            b.aimAngle = Math.atan2(target.y - b.y, target.x - b.x);
            const projKind = b.kind === 'menara' ? 'boulder' : (b.team === 'player' ? 'carrot_arrow' : 'berry');
            const splash = b.kind === 'menara' ? 42 : 0;
            fireProjectile(
              s,
              b.team,
              b.x,
              b.y - 18,
              target.x,
              target.y,
              b.damage,
              projKind,
              splash
            );
            SoundFX.playShoot();
          } else {
            b.fireTimer = 0.2;
          }
        }
      }
    }

    // Units Update
    for (let i = 0; i < s.units.length; i++) {
      const u = s.units[i];
      if (u.hurtFlash > 0) u.hurtFlash = Math.max(0, u.hurtFlash - dt);
      if (u.attackAnim > 0) u.attackAnim = Math.max(0, u.attackAnim - dt * 4);
      if (u.atkTimer > 0) u.atkTimer = Math.max(0, u.atkTimer - dt);
      if (u.buffTimer > 0) u.buffTimer = Math.max(0, u.buffTimer - dt);

      const speedMult = u.buffTimer > 0 ? 1.45 : 1.0;

      if (u.team === 'player' && u.kind === 'pekerja') {
        updateWorkerUnit(s, u, dt, speedMult);
      } else {
        updateCombatUnit(s, u, dt, speedMult);
      }
    }

    // Soft Separation between units so they don't clump on one pixel
    for (let i = 0; i < s.units.length; i++) {
      const a = s.units[i];
      for (let j = i + 1; j < s.units.length; j++) {
        const b = s.units[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = (a.r + b.r) * 0.88;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0.01 && d2 < minDist * minDist) {
          const d = Math.sqrt(d2);
          const push = (minDist - d) * 0.35;
          const nx = dx / d;
          const ny = dy / d;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }
      a.x = Math.max(50, Math.min(WORLD_W - 50, a.x));
      a.y = Math.max(195, Math.min(WORLD_H - 45, a.y));
    }

    // Projectiles Update
    for (let i = s.projectiles.length - 1; i >= 0; i--) {
      const p = s.projectiles[i];
      p.elapsed += dt;
      const t = Math.min(1, p.elapsed / p.duration);
      p.x = p.sx + (p.tx - p.sx) * t;
      p.y = p.sy + (p.ty - p.sy) * t;
      p.arcOffset = p.arcHeight * Math.sin(t * Math.PI);

      if (t >= 1) {
        if (p.splash > 0) {
          applySplashDamage(s, p.team, p.tx, p.ty, p.splash, p.damage);
          addParticles(s, p.tx, p.ty, '#ffad5c', 9, 85);
        } else {
          const victim = findClosestEnemy(s, p.team, p.tx, p.ty, 36);
          if (victim) {
            damageTarget(s, victim, p.damage);
          }
          addParticles(s, p.tx, p.ty, '#ffd2a6', 4, 45);
        }
        s.projectiles.splice(i, 1);
      }
    }

    // Cleanup dead units & buildings
    for (let i = s.units.length - 1; i >= 0; i--) {
      const u = s.units[i];
      if (u.hp <= 0) {
        s.selectedUnitIds.delete(u.id);
        addParticles(s, u.x, u.y, u.team === 'player' ? '#fff3e0' : '#f28b99', 9, 80);
        if (u.team === 'enemy') s.stats.enemiesDefeated++;
        s.units.splice(i, 1);
      }
    }

    for (let i = s.buildings.length - 1; i >= 0; i--) {
      const b = s.buildings[i];
      if (b.hp <= 0) {
        if (s.selectedBuildingId === b.id) closeBuildingPanel();
        addParticles(s, b.x, b.y, '#ffe0b2', 16, 110);
        s.buildings.splice(i, 1);
        recalcEconomy(s);
        if (b.kind === 'enemy_hq') {
          endGame(true);
          return;
        }
        if (b.kind === 'hq') {
          endGame(false);
          return;
        }
      }
    }

    // Particles & Floating texts
    for (let i = s.particles.length - 1; i >= 0; i--) {
      const pt = s.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 120 * dt;
      if (pt.life <= 0) s.particles.splice(i, 1);
    }

    for (let i = s.floatTexts.length - 1; i >= 0; i--) {
      const ft = s.floatTexts[i];
      ft.life -= dt;
      ft.y -= 28 * dt;
      if (ft.life <= 0) s.floatTexts.splice(i, 1);
    }

    for (let i = s.indicators.length - 1; i >= 0; i--) {
      const ind = s.indicators[i];
      ind.life -= dt;
      if (ind.life <= 0) s.indicators.splice(i, 1);
    }
  }

  function updateWorkerUnit(s, u, dt, speedMult) {
    // Manual order override
    if (u.orderPos) {
      const moved = moveTowards(u, u.orderPos.x, u.orderPos.y, u.speed * speedMult, dt);
      if (moved) {
        u.orderPos = null;
        // Pick nearest patch to ordered location
        let best = null, bestD = Infinity;
        for (const p of s.patches) {
          const d = Math.hypot(p.x - u.x, p.y - u.y);
          if (d < bestD) { bestD = d; best = p; }
        }
        if (best) u.targetPatchId = best.id;
        u.wState = u.carry > 0 ? 'returning' : 'to_patch';
      }
      return;
    }

    if (u.wState === 'to_patch') {
      let patch = s.patches.find((p) => p.id === u.targetPatchId && p.amount >= 5);
      if (!patch) {
        let best = null, bestScore = Infinity;
        for (const p of s.patches) {
          if (p.amount < 5) continue;
          const d = Math.hypot(p.x - u.x, p.y - u.y) - (p.golden ? 90 : 0);
          if (d < bestScore) { bestScore = d; best = p; }
        }
        patch = best || s.patches[0];
        u.targetPatchId = patch ? patch.id : null;
      }
      if (!patch) return;

      const arrived = moveTowards(u, patch.x, patch.y + 8, u.speed * speedMult, dt, 26);
      if (arrived) {
        u.wState = 'harvesting';
        u.harvestTimer = 1.25;
        u.vx = 0;
        u.vy = 0;
      }
    } else if (u.wState === 'harvesting') {
      u.harvestTimer -= dt * speedMult;
      if (Math.random() < 0.08) addParticles(s, u.x, u.y + 6, '#d9a76a', 1, 25);
      if (u.harvestTimer <= 0) {
        const patch = s.patches.find((p) => p.id === u.targetPatchId);
        const take = patch ? Math.min(patch.amount, patch.golden ? 18 : 12) : 6;
        if (patch) patch.amount = Math.max(0, patch.amount - take);
        u.carry = Math.max(6, Math.round(take));
        u.wState = 'returning';
      }
    } else if (u.wState === 'returning') {
      // Nearest drop-off (hq or pos)
      let drop = null, bestD = Infinity;
      for (const b of s.buildings) {
        if (b.team === 'player' && (b.kind === 'hq' || b.kind === 'pos')) {
          const d = Math.hypot(b.x - u.x, b.y - u.y);
          if (d < bestD) { bestD = d; drop = b; }
        }
      }
      if (!drop) return;
      const arrived = moveTowards(u, drop.x, drop.y + 10, u.speed * speedMult, dt, drop.r + 16);
      if (arrived) {
        const gained = u.carry;
        s.carrot = Math.min(s.maxCarrot, s.carrot + gained);
        s.stats.carrotsCollected += gained;
        u.carry = 0;
        u.wState = 'to_patch';
        SoundFX.playHarvest();
        addFloatText(s, drop.x, drop.y - 26, `+${gained} 🥕`, '#c96814');
      }
    }
  }

  function findBaseThreat(s, u) {
    let closestThreat = null;
    let bestD = 560;
    for (const enemy of s.units) {
      if (enemy.team !== 'enemy' || enemy.hp <= 0) continue;
      const nearHome = s.buildings.some(
        (b) => b.team === 'player' && b.hp > 0 && Math.hypot(enemy.x - b.x, enemy.y - b.y) <= b.r + 220
      );
      if (!nearHome) continue;
      const d = Math.hypot(enemy.x - u.x, enemy.y - u.y);
      if (d < bestD) {
        bestD = d;
        closestThreat = enemy;
      }
    }
    return closestThreat;
  }

  function updateCombatUnit(s, u, dt, speedMult) {
    const aggroRange = u.team === 'player'
      ? (s.stance === 'defend' && !u.orderPos ? 250 : 300)
      : 270;

    // Look for nearest enemy unit or building within aggro range
    let target = findClosestEnemy(s, u.team, u.x, u.y, aggroRange);
    if (!target && u.team === 'player' && !u.orderPos) {
      target = findBaseThreat(s, u);
    }

    if (target) {
      const dist = Math.hypot(target.x - u.x, target.y - u.y) - (target.r || 0);
      if (dist <= u.range) {
        u.vx = 0;
        u.vy = 0;
        u.facing = target.x >= u.x ? 1 : -1;
        if (u.atkTimer <= 0) {
          u.atkTimer = u.atkCd / speedMult;
          u.attackAnim = 1;
          if (u.ranged) {
            fireProjectile(
              s,
              u.team,
              u.x,
              u.y - 4,
              target.x,
              target.y,
              u.dmg,
              u.team === 'player' ? 'carrot_arrow' : 'berry',
              0
            );
            SoundFX.playShoot();
          } else {
            if (u.cleave) {
              applySplashDamage(s, u.team, target.x, target.y, 44, u.dmg);
            } else {
              damageTarget(s, target, u.dmg);
            }
            SoundFX.playHit();
          }
        }
        return;
      } else if (!u.orderPos) {
        moveTowards(u, target.x, target.y, u.speed * speedMult, dt, u.range * 0.85);
        return;
      }
    }

    // Manual move order
    if (u.orderPos) {
      const arrived = moveTowards(u, u.orderPos.x, u.orderPos.y, u.speed * speedMult, dt, 18);
      if (arrived) {
        u.orderPos = null;
        u.vx = 0;
        u.vy = 0;
      }
      return;
    }

    // Default macro behavior
    if (u.team === 'player') {
      if (s.stance === 'attack') {
        const goal = findClosestEnemyBuilding(s, 'player', u.x, u.y);
        if (goal) {
          moveTowards(u, goal.x, goal.y, u.speed * speedMult, dt, goal.r + u.range * 0.7);
        }
      } else {
        // Hold around rallyPoint with slight formation spread
        const spreadX = ((u.id % 5) - 2) * 24;
        const spreadY = ((Math.floor(u.id / 5) % 3) - 1) * 32;
        const arrived = moveTowards(u, s.rallyPoint.x + spreadX, s.rallyPoint.y + spreadY, u.speed * speedMult, dt, 14);
        if (arrived) {
          u.vx = 0;
          u.vy = 0;
          u.facing = 1;
        }
      }
    } else {
      // Enemy marches toward closest player building (prioritizing barricades/buildings in path, then HQ)
      const goal = findClosestEnemyBuilding(s, 'enemy', u.x, u.y);
      if (goal) {
        moveTowards(u, goal.x, goal.y, u.speed * speedMult, dt, goal.r + u.range * 0.7);
      }
    }
  }

  function moveTowards(u, tx, ty, spd, dt, stopDist = 8) {
    const dx = tx - u.x;
    const dy = ty - u.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= stopDist) {
      u.vx = 0;
      u.vy = 0;
      return true;
    }
    const nx = dx / dist;
    const ny = dy / dist;
    u.vx = nx * spd;
    u.vy = ny * spd;
    u.x += u.vx * dt;
    u.y += u.vy * dt;
    if (Math.abs(nx) > 0.05) u.facing = nx >= 0 ? 1 : -1;
    return false;
  }

  function findClosestEnemy(s, myTeam, x, y, maxRange) {
    let best = null;
    let bestDist = maxRange;
    for (const u of s.units) {
      if (u.team === myTeam || u.hp <= 0) continue;
      const d = Math.hypot(u.x - x, u.y - y) - u.r;
      if (d < bestDist) {
        bestDist = d;
        best = u;
      }
    }
    for (const b of s.buildings) {
      if (b.team === myTeam || b.hp <= 0) continue;
      const d = Math.hypot(b.x - x, b.y - y) - b.r;
      if (d < bestDist) {
        bestDist = d;
        best = b;
      }
    }
    return best;
  }

  function findClosestEnemyBuilding(s, myTeam, x, y) {
    let best = null;
    let bestD = Infinity;
    for (const b of s.buildings) {
      if (b.team === myTeam || b.hp <= 0) continue;
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  }

  function fireProjectile(s, team, sx, sy, tx, ty, damage, kind, splash) {
    const dist = Math.hypot(tx - sx, ty - sy);
    const speed = kind === 'boulder' ? 330 : 440;
    const duration = Math.max(0.14, dist / speed);
    s.projectiles.push({
      team,
      sx,
      sy,
      tx,
      ty,
      x: sx,
      y: sy,
      vx: tx - sx,
      vy: ty - sy,
      elapsed: 0,
      duration,
      arcHeight: kind === 'boulder' ? 52 : 18,
      arcOffset: 0,
      damage,
      kind,
      splash
    });
  }

  function damageTarget(s, target, dmg) {
    target.hp -= dmg;
    target.hurtFlash = 0.14;
    addFloatText(s, target.x + (Math.random() - 0.5) * 14, target.y - 22, `-${dmg}`, target.team === 'enemy' ? '#fff' : '#ff6b7a');
  }

  function applySplashDamage(s, attackerTeam, cx, cy, radius, dmg) {
    let hitAny = false;
    for (const u of s.units) {
      if (u.team !== attackerTeam && u.hp > 0 && Math.hypot(u.x - cx, u.y - cy) <= radius + u.r) {
        damageTarget(s, u, dmg);
        hitAny = true;
      }
    }
    for (const b of s.buildings) {
      if (b.team !== attackerTeam && b.hp > 0 && Math.hypot(b.x - cx, b.y - cy) <= radius + b.r) {
        damageTarget(s, b, dmg);
        hitAny = true;
      }
    }
    if (hitAny) SoundFX.playHit();
  }

  function buildMatchMetrics(s, won) {
    const hq = getPlayerHQ(s);
    const hqHpRatio = hq ? Math.max(0, hq.hp / hq.maxHp) : 0;
    return {
      stageIdx: s.stageIdx,
      won: !!won,
      simTime: Math.round(s.simTime),
      wave: s.wave,
      enemiesDefeated: s.stats.enemiesDefeated,
      carrotsCollected: Math.floor(s.stats.carrotsCollected),
      buildingsBuilt: s.stats.buildingsBuilt,
      unitsTrained: s.stats.unitsTrained,
      hqHpRatio: +hqHpRatio.toFixed(3)
    };
  }

  function endGame(won) {
    if (!state || state.mode === 'ended') return;
    state.mode = 'ended';
    closeBuildingPanel();
    if (won) {
      SoundFX.playWin();
      saveStageCleared(state.stageIdx);
    } else {
      SoundFX.playLose();
    }

    const metrics = buildMatchMetrics(state, won);
    const finalScore = window.GameScoring ? window.GameScoring.computeScore(metrics) : 0;
    const localBest = window.GuestSystem ? window.GuestSystem.getLocalBestToday() : finalScore;

    document.getElementById('endBadge').textContent = won ? '🏆 Kemenangan!' : '💔 Kekalahan';
    document.getElementById('endTitle').textContent = won ? 'Kerajaan Kelinci Berjaya!' : 'Markas Kelinci Runtuh!';
    document.getElementById('endSubtitle').textContent = won
      ? `${state.cfg.name} berhasil ditaklukkan! Padang rumput kembali aman.`
      : 'Jangan menyerah! Bangun Penahan Wortel & Menara lebih awal untuk bertahan.';

    const mins = String(Math.floor(state.simTime / 60)).padStart(2, '0');
    const secs = String(Math.floor(state.simTime % 60)).padStart(2, '0');
    document.getElementById('endStats').innerHTML = `
      <div class="stat-box"><small>Skor Akhir</small><strong id="endFinalScore">${finalScore.toLocaleString('id-ID')} 🏆</strong></div>
      <div class="stat-box"><small>Rekor Hari Ini (WIB)</small><strong id="endPersonalBest">${Math.max(finalScore, localBest).toLocaleString('id-ID')} ⭐</strong></div>
      <div class="stat-box"><small>Durasi • Musuh</small><strong>${mins}:${secs} • ${state.stats.enemiesDefeated} 🐺</strong></div>
      <div class="stat-box"><small>Wortel • Pasukan</small><strong>${Math.floor(state.stats.carrotsCollected)} 🥕 • ${state.stats.unitsTrained} 🐰</strong></div>
    `;

    const syncEl = document.getElementById('scoreSyncStatus');
    syncEl.textContent = 'Menyimpan skor ke leaderboard...';
    syncEl.className = 'sync-status';

    const nextBtn = document.getElementById('btnNextStage');
    nextBtn.style.display = won && state.stageIdx < STAGES.length - 1 ? 'inline-block' : 'none';
    endModal.classList.remove('hidden');

    if (window.LeaderboardClient && window.GuestSystem) {
      const guest = window.GuestSystem.loadGuest();
      window.LeaderboardClient.submitScore(guest, metrics).then((res) => {
        if (!res) return;
        const pbEl = document.getElementById('endPersonalBest');
        if (pbEl) pbEl.textContent = `${res.personalBest.toLocaleString('id-ID')} ⭐`;
        syncEl.textContent = res.message;
        syncEl.className = 'sync-status ' + (res.online ? 'ok' : 'warn');
        refreshGuestUi();
      });
    }
  }

  // Rendering
  function render() {
    const s = getActiveState();
    ctx.save();
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.clearRect(0, 0, view.w, view.h);

    ctx.translate(view.offsetX, view.offsetY);
    ctx.scale(view.scale, view.scale);

    const viewLeft = -view.offsetX / view.scale;
    const viewRight = (view.w - view.offsetX) / view.scale;
    const viewTop = -view.offsetY / view.scale;
    const viewBottom = (view.h - view.offsetY) / view.scale;

    GameArt.drawBackground(ctx, WORLD_W, WORLD_H, viewLeft, viewRight, viewTop, viewBottom, s.time, clouds, grassTufts);

    // Draw build zone boundary when placing
    if (s.mode === 'playing' && s.placingBuild) {
      ctx.save();
      ctx.fillStyle = 'rgba(143, 217, 168, 0.14)';
      ctx.strokeStyle = '#3fa264';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 8]);
      GameArt.roundRectPath(
        ctx,
        BUILD_BOUNDS.minX,
        BUILD_BOUNDS.minY,
        BUILD_BOUNDS.maxX - BUILD_BOUNDS.minX,
        BUILD_BOUNDS.maxY - BUILD_BOUNDS.minY,
        18
      );
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Carrot Patches
    for (const p of s.patches) {
      GameArt.drawCarrotPatch(ctx, p, s.time);
    }

    // Rally Flag
    if (s.mode === 'playing') {
      GameArt.drawRallyFlag(ctx, s.rallyPoint.x, s.rallyPoint.y, s.time);
    }

    // Indicators (move ripples)
    for (const ind of s.indicators) {
      ctx.save();
      const prog = 1 - ind.life / ind.maxLife;
      ctx.strokeStyle = ind.color;
      ctx.globalAlpha = 1 - prog;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(ind.x, ind.y, 8 + prog * 22, 4 + prog * 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Depth-sorted Buildings & Units
    const drawList = [];
    for (const b of s.buildings) drawList.push({ y: b.y, type: 'b', ref: b });
    for (const u of s.units) drawList.push({ y: u.y, type: 'u', ref: u });
    drawList.sort((a, b) => a.y - b.y);

    for (const item of drawList) {
      if (item.type === 'b') {
        GameArt.drawBuilding(ctx, item.ref, s.time, item.ref.id === s.selectedBuildingId);
      } else {
        GameArt.drawUnit(ctx, item.ref, s.time, s.selectedUnitIds.has(item.ref.id));
      }
    }

    // Projectiles
    for (const pr of s.projectiles) {
      GameArt.drawProjectile(ctx, pr);
    }

    // Placement Ghost
    if (s.mode === 'playing' && s.placingBuild) {
      const def = BUILD_DEFS[s.placingBuild];
      const check = canPlaceBuilding(s, s.placingBuild, s.pointer.x, s.pointer.y);
      ctx.save();
      if (def.range) {
        ctx.fillStyle = check.ok ? 'rgba(115, 209, 148, 0.14)' : 'rgba(227, 91, 109, 0.14)';
        ctx.strokeStyle = check.ok ? 'rgba(63, 162, 100, 0.45)' : 'rgba(184, 59, 78, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.pointer.x, s.pointer.y, def.range, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = check.ok ? 'rgba(115, 209, 148, 0.55)' : 'rgba(227, 91, 109, 0.55)';
      ctx.strokeStyle = check.ok ? '#2e7d32' : '#b71c1c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(s.pointer.x, s.pointer.y, def.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const pt of s.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating Texts
    for (const ft of s.floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(45, 34, 28, 0.75)';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // Drag selection box
    if (s.mode === 'playing' && s.pointer.dragging) {
      const rx = Math.min(s.pointer.startX, s.pointer.currX);
      const ry = Math.min(s.pointer.startY, s.pointer.currY);
      const rw = Math.abs(s.pointer.currX - s.pointer.startX);
      const rh = Math.abs(s.pointer.currY - s.pointer.startY);
      ctx.save();
      ctx.fillStyle = 'rgba(94, 199, 131, 0.2)';
      ctx.strokeStyle = '#3fa264';
      ctx.lineWidth = 2;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.restore();
    }

    ctx.restore();
  }

  function syncHud() {
    if (!state) return;
    const hq = getPlayerHQ(state);
    const ehq = getEnemyHQ(state);
    const pHp = hq ? Math.ceil(hq.hp) : 0;
    const pMax = hq ? hq.maxHp : 360;
    const eHp = ehq ? Math.ceil(ehq.hp) : 0;
    const eMax = ehq ? ehq.maxHp : state.cfg.enemyHqHp;

    elPlayerHpText.textContent = `${pHp} / ${pMax}`;
    elPlayerHpFill.style.width = `${Math.max(0, (pHp / pMax) * 100)}%`;
    elEnemyHpText.textContent = `${eHp} / ${eMax}`;
    elEnemyHpFill.style.width = `${Math.max(0, (eHp / eMax) * 100)}%`;

    elCarrotText.textContent = `${Math.floor(state.carrot)} / ${state.maxCarrot}`;
    elCarrotRateText.textContent = `+${state.carrotRate.toFixed(1)}/dtk`;

    const pop = getPopStats(state);
    elPopText.textContent = `${pop.used} / ${pop.cap}`;

    if (elScoreText && window.GameScoring) {
      const liveScore = window.GameScoring.computeScore(buildMatchMetrics(state, false));
      elScoreText.textContent = liveScore.toLocaleString('id-ID');
    }

    elStageTitleHud.textContent = state.cfg.shortName;
    elWaveText.textContent = `Gelombang ${Math.max(1, state.wave)}`;
    const mins = String(Math.floor(state.simTime / 60)).padStart(2, '0');
    const secs = String(Math.floor(state.simTime % 60)).padStart(2, '0');
    elTimerText.textContent = `${mins}:${secs}`;

    elSelectedCount.textContent = state.selectedUnitIds.size;

    // Build cards
    buildCards.forEach((btn) => {
      const kind = btn.getAttribute('data-build');
      const def = BUILD_DEFS[kind];
      btn.classList.toggle('selected', state.placingBuild === kind);
      btn.disabled = state.carrot < def.cost;
    });

    // Unit cards
    const barakBuilt = hasPlayerBarak(state);
    unitCards.forEach((btn) => {
      const kind = btn.getAttribute('data-unit');
      const def = UNIT_DEFS[kind];
      const locked = def.requiresBarak && !barakBuilt;
      btn.classList.toggle('locked', locked);
      btn.disabled = (!locked && (state.carrot < def.cost || pop.used >= pop.cap));
    });

    // Rally button highlight
    btnRally.classList.toggle('active-mode', state.settingRally);

    // Skill button
    if (state.skillCooldown > 0) {
      btnSkill.disabled = true;
      elSkillCdText.textContent = `${Math.ceil(state.skillCooldown)}d`;
    } else {
      btnSkill.disabled = false;
      elSkillCdText.textContent = 'SIAP!';
    }

    if (state.selectedBuildingId) {
      refreshBuildingPanel();
    }
  }

  // Main Animation Loop
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    updateSimulation(dt);
    render();
    syncHud();
    requestAnimationFrame(loop);
  }

  // Input Handling (Mouse + Touch via Pointer Events)
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('pointerdown', (e) => {
    if (!state || state.mode !== 'playing') return;
    SoundFX.ensure();
    const wp = screenToWorld(e.clientX, e.clientY);
    state.pointer.x = wp.x;
    state.pointer.y = wp.y;

    // Right click: cancel mode or order/rally
    if (e.button === 2) {
      if (state.placingBuild) {
        state.placingBuild = null;
        return;
      }
      if (state.settingRally) {
        state.settingRally = false;
        return;
      }
      issueMoveOrRally(wp.x, wp.y);
      return;
    }

    if (state.placingBuild) {
      placeBuilding(state, state.placingBuild, wp.x, wp.y);
      return;
    }

    if (state.settingRally) {
      setRallyPoint(wp.x, wp.y);
      return;
    }

    state.pointer.down = true;
    state.pointer.dragging = false;
    state.pointer.startX = wp.x;
    state.pointer.startY = wp.y;
    state.pointer.currX = wp.x;
    state.pointer.currY = wp.y;
  });

  window.addEventListener('pointermove', (e) => {
    if (!state) return;
    const wp = screenToWorld(e.clientX, e.clientY);
    state.pointer.x = wp.x;
    state.pointer.y = wp.y;
    if (state.pointer.down) {
      state.pointer.currX = wp.x;
      state.pointer.currY = wp.y;
      if (Math.hypot(wp.x - state.pointer.startX, wp.y - state.pointer.startY) > 12) {
        state.pointer.dragging = true;
      }
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!state || !state.pointer.down) return;
    const wp = screenToWorld(e.clientX, e.clientY);
    const wasDragging = state.pointer.dragging;
    state.pointer.down = false;
    state.pointer.dragging = false;

    if (state.mode !== 'playing') return;

    if (wasDragging) {
      const minX = Math.min(state.pointer.startX, wp.x);
      const maxX = Math.max(state.pointer.startX, wp.x);
      const minY = Math.min(state.pointer.startY, wp.y);
      const maxY = Math.max(state.pointer.startY, wp.y);
      state.selectedUnitIds.clear();
      closeBuildingPanel();
      for (const u of state.units) {
        if (u.team === 'player' && u.x >= minX && u.x <= maxX && u.y >= minY && u.y <= maxY) {
          state.selectedUnitIds.add(u.id);
        }
      }
      if (state.selectedUnitIds.size > 0) {
        showToast(`${state.selectedUnitIds.size} kelinci dipilih! Klik kanan / tap tujuan untuk arahkan.`, 'normal', 2.4);
      }
      return;
    }

    // Quick click / tap: check friendly unit, then friendly building, else move selected units
    const clickedUnit = state.units.find(
      (u) => u.team === 'player' && Math.hypot(u.x - wp.x, u.y - wp.y) <= u.r + 14
    );
    if (clickedUnit) {
      closeBuildingPanel();
      state.selectedUnitIds.clear();
      state.selectedUnitIds.add(clickedUnit.id);
      return;
    }

    const clickedBuild = state.buildings.find(
      (b) => b.team === 'player' && Math.hypot(b.x - wp.x, b.y - wp.y) <= b.r + 12
    );
    if (clickedBuild) {
      state.selectedUnitIds.clear();
      openBuildingPanel(clickedBuild);
      return;
    }

    closeBuildingPanel();
    if (state.selectedUnitIds.size > 0) {
      issueMoveOrRally(wp.x, wp.y);
    }
  });

  function setRallyPoint(wx, wy) {
    if (!state) return;
    state.rallyPoint.x = Math.max(120, Math.min(WORLD_W - 180, wx));
    state.rallyPoint.y = Math.max(210, Math.min(WORLD_H - 60, wy));
    state.settingRally = false;
    state.indicators.push({ x: state.rallyPoint.x, y: state.rallyPoint.y, color: '#ffcf5c', life: 0.7, maxLife: 0.7 });
    showToast('🚩 Titik kumpul pasukan dipindahkan!', 'normal', 2.0);
  }

  function issueMoveOrRally(wx, wy) {
    if (!state) return;
    const tx = Math.max(70, Math.min(WORLD_W - 70, wx));
    const ty = Math.max(200, Math.min(WORLD_H - 55, wy));

    if (state.selectedUnitIds.size > 0) {
      let idx = 0;
      for (const u of state.units) {
        if (state.selectedUnitIds.has(u.id)) {
          const ox = ((idx % 3) - 1) * 24;
          const oy = (Math.floor(idx / 3) - 1) * 24;
          u.orderPos = { x: tx + ox, y: ty + oy };
          idx++;
        }
      }
      state.indicators.push({ x: tx, y: ty, color: '#43a047', life: 0.65, maxLife: 0.65 });
      SoundFX.playSpawn();
    } else {
      setRallyPoint(tx, ty);
    }
  }

  // UI Button Wiring
  stageCards.forEach((card) => {
    card.addEventListener('click', () => {
      selectedStageIdx = Number(card.getAttribute('data-stage'));
      stageCards.forEach((c) => c.classList.toggle('selected', c === card));
    });
  });

  // Guest Player & Leaderboard UI Wiring
  const guestDisplayRow = document.getElementById('guestDisplayRow');
  const guestInputRow = document.getElementById('guestInputRow');
  const guestNameLabel = document.getElementById('guestNameLabel');
  const guestBestBadge = document.getElementById('guestBestBadge');
  const inputUsername = document.getElementById('inputUsername');
  const guestError = document.getElementById('guestError');
  const leaderboardModal = document.getElementById('leaderboardModal');

  function refreshGuestUi() {
    if (!window.GuestSystem) return;
    const guest = window.GuestSystem.loadGuest();
    const bestToday = window.GuestSystem.getLocalBestToday();
    if (guest) {
      guestNameLabel.textContent = guest.username;
      guestBestBadge.textContent = `Rekor Hari Ini: ${bestToday.toLocaleString('id-ID')}`;
      guestDisplayRow.classList.remove('hidden');
      guestInputRow.classList.add('hidden');
      guestError.classList.add('hidden');
    } else {
      guestDisplayRow.classList.add('hidden');
      guestInputRow.classList.remove('hidden');
    }
  }

  function ensureGuestBeforePlay() {
    if (!window.GuestSystem) return { guestId: 'local', username: 'Kelinci' };
    let guest = window.GuestSystem.loadGuest();
    if (guest && guestInputRow.classList.contains('hidden')) {
      return guest;
    }
    const res = window.GuestSystem.saveGuest(inputUsername.value);
    if (!res.ok) {
      guestError.textContent = res.reason;
      guestError.classList.remove('hidden');
      inputUsername.focus();
      return null;
    }
    refreshGuestUi();
    return res.guest;
  }

  document.getElementById('btnSaveUsername').addEventListener('click', () => {
    ensureGuestBeforePlay();
  });

  inputUsername.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      ensureGuestBeforePlay();
    }
  });

  document.getElementById('btnEditUsername').addEventListener('click', () => {
    const guest = window.GuestSystem ? window.GuestSystem.loadGuest() : null;
    inputUsername.value = guest ? guest.username : '';
    guestDisplayRow.classList.add('hidden');
    guestInputRow.classList.remove('hidden');
    inputUsername.focus();
  });

  async function openLeaderboardModal() {
    leaderboardModal.classList.remove('hidden');
    const listWrap = document.getElementById('lbListWrap');
    listWrap.innerHTML = '<div class="lb-empty">Memuat peringkat harian...</div>';
    const guest = window.GuestSystem ? window.GuestSystem.loadGuest() : null;
    if (window.LeaderboardClient) {
      const data = await window.LeaderboardClient.fetchLeaderboard(guest);
      window.LeaderboardClient.renderLeaderboardModal(data, guest);
    }
  }

  document.getElementById('btnOpenLeaderboardStart').addEventListener('click', openLeaderboardModal);
  document.getElementById('btnOpenLeaderboardEnd').addEventListener('click', openLeaderboardModal);
  document.getElementById('btnRefreshLb').addEventListener('click', openLeaderboardModal);
  document.getElementById('btnCloseLeaderboard').addEventListener('click', () => {
    leaderboardModal.classList.add('hidden');
  });

  function startMatch(stageIdx) {
    const guest = ensureGuestBeforePlay();
    if (!guest) return;

    SoundFX.ensure();
    state = createInitialState(stageIdx);
    startModal.classList.add('hidden');
    endModal.classList.add('hidden');
    infoModal.classList.add('hidden');
    leaderboardModal.classList.add('hidden');
    closeBuildingPanel();
    topHud.classList.remove('hidden');
    bottomDock.classList.remove('hidden');
    btnPause.textContent = '⏸️';
    btnSpeed.textContent = '1x';
    btnStance.textContent = '⚔️ Serbu';
    btnStance.className = 'tactic-btn active-attack';
    updateViewport();
    showToast('🌾 Kirim Pekerja & bangun Balai Rekrutmen untuk pasukan lengkap!', 'good', 4.0);

    if (window.LeaderboardClient) {
      window.LeaderboardClient.startSession(guest, stageIdx);
    }
  }

  function backToMenu() {
    state = null;
    closeBuildingPanel();
    topHud.classList.add('hidden');
    bottomDock.classList.add('hidden');
    toastBanner.classList.add('hidden');
    infoModal.classList.add('hidden');
    endModal.classList.add('hidden');
    leaderboardModal.classList.add('hidden');
    refreshGuestUi();
    startModal.classList.remove('hidden');
    updateViewport();
  }

  document.getElementById('btnStartGame').addEventListener('click', () => startMatch(selectedStageIdx));
  document.getElementById('btnPlayAgain').addEventListener('click', () => startMatch(state ? state.stageIdx : selectedStageIdx));
  document.getElementById('btnNextStage').addEventListener('click', () => {
    const nextIdx = state ? Math.min(STAGES.length - 1, state.stageIdx + 1) : 0;
    startMatch(nextIdx);
  });
  document.getElementById('btnEndMenu').addEventListener('click', backToMenu);
  document.getElementById('btnMenuTop').addEventListener('click', backToMenu);

  buildCards.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!state || state.mode !== 'playing') return;
      const kind = btn.getAttribute('data-build');
      state.settingRally = false;
      closeBuildingPanel();
      if (state.placingBuild === kind) {
        state.placingBuild = null;
      } else {
        state.placingBuild = kind;
        showToast(`Klik area hijau untuk bangun ${BUILD_DEFS[kind].name} (Klik kanan batal)`, 'normal', 2.8);
      }
    });
  });

  unitCards.forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.getAttribute('data-unit');
      trainUnit(kind);
    });
  });

  btnStance.addEventListener('click', () => {
    if (!state) return;
    state.stance = state.stance === 'attack' ? 'defend' : 'attack';
    if (state.stance === 'attack') {
      btnStance.textContent = '⚔️ Serbu';
      btnStance.className = 'tactic-btn active-attack';
      showToast('⚔️ Pasukan otomatis maju menyerbu musuh!', 'normal', 2.0);
    } else {
      btnStance.textContent = '🛡️ Siaga';
      btnStance.className = 'tactic-btn active-defend';
      showToast('🛡️ Pasukan bertahan menjaga Titik Kumpul!', 'normal', 2.0);
    }
  });

  document.getElementById('btnSelectAll').addEventListener('click', () => {
    if (!state) return;
    state.selectedUnitIds.clear();
    for (const u of state.units) {
      if (u.team === 'player' && u.kind !== 'pekerja') {
        state.selectedUnitIds.add(u.id);
      }
    }
    if (state.selectedUnitIds.size > 0) {
      showToast(`👥 ${state.selectedUnitIds.size} pasukan tempur dipilih!`, 'normal', 2.0);
    } else {
      showToast('Belum ada pasukan tempur.', 'warn', 1.8);
    }
  });

  btnRally.addEventListener('click', () => {
    if (!state) return;
    state.placingBuild = null;
    state.settingRally = !state.settingRally;
    if (state.settingRally) {
      showToast('🚩 Klik peta untuk memindahkan Titik Kumpul pasukan.', 'normal', 2.5);
    }
  });

  btnSkill.addEventListener('click', activateSkill);

  btnSpeed.addEventListener('click', () => {
    if (!state) return;
    const speeds = [1, 1.5, 2];
    const idx = speeds.indexOf(state.speedMult);
    state.speedMult = speeds[(idx + 1) % speeds.length];
    btnSpeed.textContent = state.speedMult + 'x';
    btnSpeed.classList.toggle('active', state.speedMult > 1);
  });

  function togglePause() {
    if (!state || state.mode === 'ended') return;
    if (state.mode === 'playing') {
      state.mode = 'paused';
      btnPause.textContent = '▶️';
      document.getElementById('infoTitle').textContent = 'Permainan Dijeda';
      infoModal.classList.remove('hidden');
    } else if (state.mode === 'paused') {
      state.mode = 'playing';
      btnPause.textContent = '⏸️';
      infoModal.classList.add('hidden');
    }
  }

  btnPause.addEventListener('click', togglePause);
  document.getElementById('btnHelp').addEventListener('click', () => {
    if (!state) return;
    if (state.mode === 'playing') {
      state.mode = 'paused';
      btnPause.textContent = '▶️';
    }
    document.getElementById('infoTitle').textContent = 'Panduan Bermain';
    infoModal.classList.remove('hidden');
  });
  document.getElementById('btnResumeInfo').addEventListener('click', () => {
    if (state && state.mode === 'paused') togglePause();
    else infoModal.classList.add('hidden');
  });
  document.getElementById('btnRestartFromInfo').addEventListener('click', () => startMatch(state ? state.stageIdx : selectedStageIdx));
  document.getElementById('btnBackMenuFromInfo').addEventListener('click', backToMenu);

  btnSound.addEventListener('click', () => {
    SoundFX.muted = !SoundFX.muted;
    btnSound.textContent = SoundFX.muted ? '🔇' : '🔊';
  });

  document.getElementById('btnCloseBuildPanel').addEventListener('click', closeBuildingPanel);
  document.getElementById('btnUpgradeBuild').addEventListener('click', upgradeSelectedBuilding);
  document.getElementById('btnRepairBuild').addEventListener('click', repairSelectedBuilding);
  document.getElementById('btnSellBuild').addEventListener('click', sellSelectedBuilding);

  // Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    if (!state) return;
    const k = e.key.toLowerCase();
    if (k === 'escape') {
      state.placingBuild = null;
      state.settingRally = false;
      state.selectedUnitIds.clear();
      closeBuildingPanel();
      if (state.mode === 'paused') togglePause();
      return;
    }
    if (k === 'p') { togglePause(); return; }
    if (k === 'm') { btnSound.click(); return; }
    if (state.mode !== 'playing') return;

    if (k === '1') document.querySelector('[data-build="pos"]').click();
    else if (k === '2') document.querySelector('[data-build="barak"]').click();
    else if (k === '3') document.querySelector('[data-build="penahan"]').click();
    else if (k === '4') document.querySelector('[data-build="menara"]').click();
    else if (k === 'q') trainUnit('pekerja');
    else if (k === 'w') trainUnit('pejuang');
    else if (k === 'e') trainUnit('pemanah');
    else if (k === 'r') trainUnit('kesatria');
    else if (k === 'a') document.getElementById('btnSelectAll').click();
    else if (k === 't') btnStance.click();
    else if (k === 'f') btnSpeed.click();
    else if (e.code === 'Space') { e.preventDefault(); activateSkill(); }
  });

  refreshGuestUi();
  refreshStageStars();
  updateViewport();
  requestAnimationFrame(loop);
})();
