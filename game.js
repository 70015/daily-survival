/**
 * Daily Survival — Survive in India
 * Upgraded game engine with:
 *   - 3 progressive missions with story cutscenes, unlocking & rewards
 *   - Progressive speed scaling with distance + score and playable speed cap
 *   - 12 obstacle/vehicle types + fair lane guarantees + surprise events
 *   - Near-miss bonuses, crash slide animation, recovery feedback
 *   - Full PC keyboard + mobile multi-touch / swipe controls
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'daily_survival_save_v2';

  // ==================== MISSIONS CONFIG ====================
  const MISSIONS = [
    {
      id: 0,
      badge: 'M1',
      title: 'Home to Office',
      route: 'HOME → OFFICE',
      goalLabel: 'OFFICE GATE',
      targetDist: 450,
      theme: 'morning',
      startSpeed: 220,     // Slow, comfortable morning start (~30 km/h)
      maxSpeed: 590,       // Strong progressive ramp (~80 km/h)
      trafficSpeedMult: 1.0,
      spawnMin: 1.05,
      spawnMax: 2.05,
      reward: 300,
      introScene: 'intro_m1',
      completeScene: 'complete_m1',
      briefing: 'Navigate morning traffic, potholes, autos, cows & buses to reach Bharat Tech Park.',
      pool: [
        ['pothole', 0.24],
        ['barricade', 0.14],
        ['cow', 0.15],
        ['bike', 0.14],
        ['car', 0.12],
        ['auto', 0.13],
        ['bus', 0.08],
      ],
      surpriseEvents: ['cow_crossing', 'jam'],
    },
    {
      id: 1,
      badge: 'M2',
      title: 'Office to Home',
      route: 'OFFICE → HOME',
      goalLabel: 'SWEET HOME',
      targetDist: 650,
      theme: 'sunset',
      startSpeed: 285,     // Faster evening rush start (~38 km/h)
      maxSpeed: 665,       // Harder Mission 2 cap (~90 km/h)
      trafficSpeedMult: 1.18,
      spawnMin: 0.84,
      spawnMax: 1.62,
      reward: 500,
      introScene: 'intro_m2',
      completeScene: 'complete_m2',
      briefing: 'Evening rush hits hard with trucks, stray dogs, waterlogging, construction & traffic jams.',
      pool: [
        ['pothole', 0.11],
        ['broken', 0.10],
        ['waterlog', 0.11],
        ['construction', 0.09],
        ['barricade', 0.07],
        ['cow', 0.08],
        ['dog', 0.09],
        ['bike', 0.09],
        ['car', 0.08],
        ['auto', 0.07],
        ['truck', 0.06],
        ['bus', 0.05],
      ],
      surpriseEvents: ['jam', 'waterlog', 'dog_dash', 'construction'],
    },
    {
      id: 2,
      badge: 'M3',
      title: 'Emergency Journey',
      route: 'HOME → HOSPITAL',
      goalLabel: 'CITY HOSPITAL',
      targetDist: 850,
      theme: 'dusk',
      startSpeed: 345,     // Urgent dusk dash (~47 km/h)
      maxSpeed: 740,       // Maximum playable cap (~100 km/h)
      trafficSpeedMult: 1.32,
      spawnMin: 0.68,
      spawnMax: 1.34,
      reward: 800,
      introScene: 'intro_m3',
      completeScene: 'complete_m3',
      briefing: 'Dusk settles in. Fast oncoming trucks, dogs, roadblocks & surprise jams on the way to City Hospital!',
      pool: [
        ['pothole', 0.08],
        ['broken', 0.10],
        ['waterlog', 0.10],
        ['construction', 0.10],
        ['cow', 0.08],
        ['dog', 0.11],
        ['bike', 0.10],
        ['car', 0.08],
        ['auto', 0.07],
        ['truck', 0.09],
        ['bus', 0.09],
      ],
      surpriseEvents: ['jam', 'dog_dash', 'construction', 'waterlog', 'cow_crossing'],
    },
  ];

  // ==================== OBSTACLE DEFINITIONS ====================
  const OBSTACLE_DEFS = {
    pothole:      { w: 76,  hitW: 54,  jumpClearZ: 28,  damage: 16, score: 30, extraSpeed: 0,   groundHazard: true,  label: 'Swallowed by a pothole!' },
    broken:       { w: 112, hitW: 84,  jumpClearZ: 34,  damage: 20, score: 45, extraSpeed: 0,   groundHazard: true,  label: 'Wrecked on broken road!' },
    waterlog:     { w: 126, hitW: 96,  jumpClearZ: 24,  damage: 14, score: 40, extraSpeed: 0,   groundHazard: true,  label: 'Skidded in waterlogging!' },
    construction: { w: 114, hitW: 86,  jumpClearZ: 44,  damage: 24, score: 55, extraSpeed: 0,   groundHazard: true,  label: 'Hit road construction!' },
    barricade:    { w: 62,  hitW: 40,  jumpClearZ: 44,  damage: 22, score: 40, extraSpeed: 0,   groundHazard: true,  label: 'Clipped a road barricade!' },
    cow:          { w: 84,  hitW: 56,  jumpClearZ: 54,  damage: 24, score: 60, extraSpeed: 18,  groundHazard: true,  label: 'Stray cow crossing!' },
    dog:          { w: 56,  hitW: 38,  jumpClearZ: 36,  damage: 18, score: 55, extraSpeed: 85,  groundHazard: true,  label: 'Stray dog darted out!' },
    bike:         { w: 72,  hitW: 52,  jumpClearZ: 999, damage: 24, score: 65, extraSpeed: 135, groundHazard: false, label: 'Clipped oncoming bike!' },
    car:          { w: 132, hitW: 112, jumpClearZ: 999, damage: 30, score: 75, extraSpeed: 145, groundHazard: false, label: 'Crashed into a car!' },
    auto:         { w: 96,  hitW: 78,  jumpClearZ: 999, damage: 28, score: 65, extraSpeed: 110, groundHazard: false, label: 'Collided with an auto!' },
    truck:        { w: 238, hitW: 210, jumpClearZ: 999, damage: 38, score: 100,extraSpeed: 130, groundHazard: false, label: 'Hit a highway truck!' },
    bus:          { w: 248, hitW: 218, jumpClearZ: 999, damage: 36, score: 95, extraSpeed: 145, groundHazard: false, label: 'Head-on with a city bus!' },
  };

  // ==================== DOM REFERENCES ====================
  const canvas = document.getElementById('gameCanvas');
  const hud = document.getElementById('hud');
  const healthPill = document.getElementById('healthPill');
  const healthGhost = document.getElementById('healthGhost');
  const healthFill = document.getElementById('healthFill');
  const healthValue = document.getElementById('healthValue');
  const speedPill = document.getElementById('speedPill');
  const speedValue = document.getElementById('speedValue');
  const missionBadge = document.getElementById('missionBadge');
  const missionRoute = document.getElementById('missionRoute');
  const missionProgressFill = document.getElementById('missionProgressFill');
  const scoreValue = document.getElementById('scoreValue');
  const distanceValue = document.getElementById('distanceValue');
  const warningBanner = document.getElementById('warningBanner');
  const warningText = document.getElementById('warningText');
  const calloutLayer = document.getElementById('calloutLayer');

  const cutsceneOverlay = document.getElementById('cutsceneOverlay');
  const btnSkipCutscene = document.getElementById('btnSkipCutscene');

  const menuOverlay = document.getElementById('menuOverlay');
  const menuBestScore = document.getElementById('menuBestScore');
  const menuBestDist = document.getElementById('menuBestDist');
  const menuBestNear = document.getElementById('menuBestNear');
  const btnStart = document.getElementById('btnStart');
  const btnStartLabel = document.getElementById('btnStartLabel');
  const btnMenuSound = document.getElementById('btnMenuSound');
  const missionCards = Array.from(document.querySelectorAll('.mission-card'));

  const pauseOverlay = document.getElementById('pauseOverlay');
  const pauseMissionLabel = document.getElementById('pauseMissionLabel');
  const pauseScore = document.getElementById('pauseScore');
  const pauseDist = document.getElementById('pauseDist');
  const pauseHealth = document.getElementById('pauseHealth');
  const btnResume = document.getElementById('btnResume');
  const btnPauseRestart = document.getElementById('btnPauseRestart');
  const btnPauseMenu = document.getElementById('btnPauseMenu');

  const completeOverlay = document.getElementById('completeOverlay');
  const completeKicker = document.getElementById('completeKicker');
  const completeTitle = document.getElementById('completeTitle');
  const completeRewardBadge = document.getElementById('completeRewardBadge');
  const completeScore = document.getElementById('completeScore');
  const completeHealthBonus = document.getElementById('completeHealthBonus');
  const completeNear = document.getElementById('completeNear');
  const completeDodged = document.getElementById('completeDodged');
  const briefingLabel = document.getElementById('briefingLabel');
  const briefingTitle = document.getElementById('briefingTitle');
  const briefingDesc = document.getElementById('briefingDesc');
  const btnNextMission = document.getElementById('btnNextMission');
  const btnCompleteReplay = document.getElementById('btnCompleteReplay');
  const btnCompleteMenu = document.getElementById('btnCompleteMenu');

  const gameoverOverlay = document.getElementById('gameoverOverlay');
  const crashReason = document.getElementById('crashReason');
  const newBestBadge = document.getElementById('newBestBadge');
  const finalScore = document.getElementById('finalScore');
  const finalDist = document.getElementById('finalDist');
  const finalBest = document.getElementById('finalBest');
  const finalNear = document.getElementById('finalNear');
  const finalMissionLabel = document.getElementById('finalMissionLabel');
  const finalMissionPct = document.getElementById('finalMissionPct');
  const finalMissionFill = document.getElementById('finalMissionFill');
  const btnRestart = document.getElementById('btnRestart');
  const btnGameoverMenu = document.getElementById('btnGameoverMenu');

  const btnMute = document.getElementById('btnMute');
  const btnHorn = document.getElementById('btnHorn');
  const btnPause = document.getElementById('btnPause');

  const touchControls = document.getElementById('touchControls');
  const touchUp = document.getElementById('touchUp');
  const touchDown = document.getElementById('touchDown');
  const touchBrake = document.getElementById('touchBrake');
  const touchGas = document.getElementById('touchGas');
  const touchJump = document.getElementById('touchJump');
  const rotateTip = document.getElementById('rotateTip');

  const sound = new SoundEngine();
  const renderer = new StreetRenderer(canvas);
  const cutscenes = new CutscenePlayer(canvas, sound);

  const isTouchCapable = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches;

  // ==================== PERSISTENT SAVE ====================
  let save = loadSave();

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return {
          unlocked: Math.max(1, Math.min(3, Number(p.unlocked) || 1)),
          completed: Array.isArray(p.completed) ? p.completed : [false, false, false],
          bestScore: Number(p.bestScore) || 0,
          bestDist: Number(p.bestDist) || 0,
          bestNear: Number(p.bestNear) || 0,
        };
      }
      // Migrate old v1 best score if present
      const legacy = localStorage.getItem('daily_survival_best_v1');
      if (legacy) {
        const l = JSON.parse(legacy);
        return {
          unlocked: 1,
          completed: [false, false, false],
          bestScore: Number(l.score) || 0,
          bestDist: Number(l.dist) || 0,
          bestNear: 0,
        };
      }
    } catch (_) {}
    return {
      unlocked: 1,
      completed: [false, false, false],
      bestScore: 0,
      bestDist: 0,
      bestNear: 0,
    };
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (_) {}
  }

  // ==================== STATE ====================
  const keys = { left: false, right: false, jumpHeld: false };

  const state = {
    mode: 'menu', // 'menu' | 'cutscene' | 'playing' | 'paused' | 'crashing' | 'complete' | 'gameover'
    missionIndex: 0,
    theme: 'morning',
    goalArchX: null,
    goalLabel: 'OFFICE GATE',
    time: 0,
    missionTime: 0,
    speedProgress: 0,
    scroll: 0,
    baseSpeed: 220,
    speedPx: 220,
    distance: 0,
    score: 0,
    bonusScore: 0,
    health: 100,
    maxHealth: 100,
    dodged: 0,
    nearMisses: 0,
    shake: 0,
    damageFlash: 0,
    hitFlash: 0,
    hitStopTimer: 0,
    spawnTimer: 1.0,
    pickupTimer: 11.0,
    surpriseTimer: 13.0,
    ambientHornTimer: 7.5,
    warningTimer: 0,
    crashTimer: 0,
    gameOverHandled: false,
    lastSpawnLane: -1,
    sameLaneCount: 0,
    gameoverLock: 0,
    cutsceneLock: 0,
    lastCrashLabel: 'HIT AN OBSTACLE',
    firstHintShown: false,
    slowTimer: 0,
    player: {
      x: 220,
      y: 0,
      lane: 1,
      laneBlend: 1,
      z: 0,
      vz: 0,
      grounded: true,
      coyote: 0,
      jumpBuffer: 0,
      tilt: 0,
      lean: 0,
      suspension: 0,
      wheelAngle: 0,
      scale: 1.03,
      invuln: 0,
      xOffset: 0,
      crashed: false,
    },
    obstacles: [],
    pickups: [],
    particles: [],
    floatingTexts: [],
  };

  const GRAVITY = 1980;
  const JUMP_VEL = 815;
  const PIXELS_PER_METER = 26.3;

  function currentMission() {
    return MISSIONS[state.missionIndex] || MISSIONS[0];
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  // ==================== VIEWPORT ====================
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.resize(window.innerWidth, window.innerHeight, dpr);
    updatePlayerBaseX();
    syncPlayerY();
    updateRotateTip();
  }

  function updatePlayerBaseX() {
    const w = renderer.width;
    const baseRatio = w < 640 ? 0.175 : 0.22;
    const minX = Math.max(58, w * 0.12);
    const maxX = Math.min(w * 0.42, 460);
    state.player.x = clamp(w * baseRatio + state.player.xOffset * (w < 640 ? 38 : 92), minX, maxX);
  }

  function syncPlayerY() {
    const layout = renderer.getLayout();
    state.player.y = layout.laneYs[0] + (layout.laneYs[1] - layout.laneYs[0]) * state.player.laneBlend;
    state.player.scale = layout.laneScales[0] + (layout.laneScales[1] - layout.laneScales[0]) * state.player.laneBlend;
  }

  function updateRotateTip() {
    rotateTip.classList.toggle('visible', isTouchCapable && window.innerHeight > window.innerWidth && state.mode === 'menu');
  }

  // ==================== FEEDBACK & FX ====================
  function showCallout(text, kind = '') {
    const el = document.createElement('div');
    el.className = `callout-badge ${kind}`;
    el.textContent = text;
    calloutLayer.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }

  function showWarning(text, duration = 2.0) {
    warningText.textContent = text;
    warningBanner.classList.remove('hidden');
    state.warningTimer = duration;
    sound.playWarning();
  }

  function addFloatingText(x, y, text, color = '#ffe59c', size = 20) {
    if (state.floatingTexts.length >= 12) state.floatingTexts.shift();
    state.floatingTexts.push({ x, y, text, color, size, life: 0.9, maxLife: 0.9, vy: -56 });
  }

  function pushParticle(pt) {
    if (state.particles.length >= 80) state.particles.shift();
    state.particles.push(pt);
  }

  function spawnDust(x, y, count = 4, color = '#b59d7a', speed = 90) {
    for (let i = 0; i < count; i++) {
      pushParticle({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 6,
        vx: -speed * (0.5 + Math.random() * 0.9),
        vy: -(12 + Math.random() * 44),
        size: 3 + Math.random() * 4,
        color,
        alpha: 0.55,
        life: 0.32 + Math.random() * 0.25,
        maxLife: 0.57,
        grow: true,
      });
    }
  }

  function spawnSplash(x, y, count = 16) {
    for (let i = 0; i < count; i++) {
      pushParticle({
        x: x + (Math.random() - 0.5) * 30,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.65) * 200,
        vy: -(90 + Math.random() * 165),
        size: 2.5 + Math.random() * 3.5,
        color: i % 2 === 0 ? '#a8d0e6' : '#d8ecf5',
        alpha: 0.85,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        grow: false,
      });
    }
  }

  function spawnSparks(x, y, count = 14, color = '#ffca62') {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 210;
      pushParticle({
        x, y,
        vx: Math.cos(angle) * spd - 40,
        vy: Math.sin(angle) * spd - 60,
        size: 2 + Math.random() * 3.2,
        color: i % 3 === 0 ? '#ff6a42' : color,
        alpha: 0.95,
        life: 0.24 + Math.random() * 0.28,
        maxLife: 0.52,
        grow: false,
      });
    }
  }

  // ==================== UI SYNC ====================
  function updateSoundUI() {
    btnMute.classList.toggle('muted', sound.muted);
    btnMenuSound.textContent = sound.muted ? 'SOUND: OFF' : 'SOUND: ON';
  }

  function updateMenuUI() {
    menuBestScore.textContent = save.bestScore.toLocaleString();
    menuBestDist.textContent = `${save.bestDist}m`;
    menuBestNear.textContent = save.bestNear;

    missionCards.forEach((card, idx) => {
      const unlocked = idx < save.unlocked;
      card.disabled = !unlocked;
      card.classList.toggle('locked', !unlocked);
      card.classList.toggle('selected', idx === state.missionIndex);
      const st = document.getElementById(`mState${idx}`);
      if (st) {
        if (!unlocked) st.textContent = 'LOCKED';
        else if (save.completed[idx]) st.textContent = 'CLEARED ✓';
        else st.textContent = 'READY';
      }
    });

    btnStartLabel.textContent = `PLAY MISSION ${state.missionIndex + 1}`;
  }

  const lastHud = { hp: -1, kmh: -1, score: -1, dist: -1, pct: -1, badge: '', speedTier: '' };

  function updateHUD(force = false) {
    const m = currentMission();
    const hp = clamp(Math.round(state.health), 0, state.maxHealth);
    if (force || hp !== lastHud.hp) {
      lastHud.hp = hp;
      healthValue.textContent = `${hp}/${state.maxHealth}`;
      healthFill.style.width = `${hp}%`;
      if (healthGhost) healthGhost.style.width = `${hp}%`;
      healthFill.classList.toggle('warn', hp <= 55 && hp > 30);
      healthFill.classList.toggle('danger', hp <= 30);
      healthPill.classList.toggle('low', hp <= 30 && hp > 0);
    }

    const kmh = Math.round(state.speedPx * 0.135);
    const ratio = clamp((state.speedPx - m.startSpeed) / Math.max(1, m.maxSpeed - m.startSpeed), 0, 1);
    const tier = ratio > 0.86 ? 'max' : ratio > 0.58 ? 'rush' : ratio > 0.28 ? 'fast' : '';
    if (force || kmh !== lastHud.kmh || tier !== lastHud.speedTier) {
      lastHud.kmh = kmh;
      lastHud.speedTier = tier;
      speedValue.textContent = kmh;
      if (speedPill) {
        speedPill.classList.toggle('fast', tier === 'fast');
        speedPill.classList.toggle('rush', tier === 'rush');
        speedPill.classList.toggle('max', tier === 'max');
      }
    }

    if (force || m.badge !== lastHud.badge) {
      lastHud.badge = m.badge;
      missionBadge.textContent = m.badge;
      missionRoute.textContent = m.route;
    }

    const pct = Math.min(100, Math.round((state.distance / m.targetDist) * 100));
    if (force || pct !== lastHud.pct) {
      lastHud.pct = pct;
      missionProgressFill.style.width = `${pct}%`;
    }

    const sc = Math.floor(state.score);
    if (force || sc !== lastHud.score) {
      lastHud.score = sc;
      scoreValue.textContent = sc.toLocaleString();
    }

    const di = Math.floor(state.distance);
    if (force || di !== lastHud.dist) {
      lastHud.dist = di;
      distanceValue.textContent = `${di}m`;
    }
  }

  function setTouchControlsVisible(show) {
    touchControls.classList.toggle('hidden', !(show && isTouchCapable));
  }

  function hideAllOverlays() {
    menuOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    completeOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    cutsceneOverlay.classList.add('hidden');
    warningBanner.classList.add('hidden');
  }

  // ==================== MISSION FLOW ====================
  let crashTimeoutId = null;

  function clearInputsAndTimers() {
    if (crashTimeoutId !== null) {
      clearTimeout(crashTimeoutId);
      crashTimeoutId = null;
    }
    keys.left = false;
    keys.right = false;
    keys.jumpHeld = false;
    [touchUp, touchDown, touchBrake, touchGas, touchJump].forEach((el) => {
      if (el) el.classList.remove('active');
    });
  }

  function resetRun() {
    clearInputsAndTimers();
    const m = currentMission();
    state.theme = m.theme;
    state.goalLabel = m.goalLabel;
    state.goalArchX = null;
    state.missionTime = 0;
    state.speedProgress = 0;
    state.baseSpeed = m.startSpeed;
    state.speedPx = m.startSpeed;
    state.distance = 0;
    state.score = 0;
    state.bonusScore = 0;
    state.health = state.maxHealth;
    state.dodged = 0;
    state.nearMisses = 0;
    state.shake = 0;
    state.damageFlash = 0;
    state.hitFlash = 0;
    state.hitStopTimer = 0;
    state.spawnTimer = 1.05;
    state.pickupTimer = 12.0;
    state.surpriseTimer = Math.max(9.5, 14.5 - m.id * 2.0);
    state.ambientHornTimer = 6.5;
    state.warningTimer = 0;
    state.crashTimer = 0;
    state.gameOverHandled = false;
    state.slowTimer = 0;
    state.lastSpawnLane = -1;
    state.sameLaneCount = 0;
    state.obstacles = [];
    state.pickups = [];
    state.particles = [];
    state.floatingTexts = [];
    state.lastCrashLabel = 'HIT AN OBSTACLE';

    const p = state.player;
    p.lane = 1;
    p.laneBlend = 1;
    p.z = 0;
    p.vz = 0;
    p.grounded = true;
    p.coyote = 0;
    p.jumpBuffer = 0;
    p.tilt = 0;
    p.lean = 0;
    p.suspension = 0;
    p.invuln = 0;
    p.xOffset = 0;
    p.crashed = false;

    healthPill.classList.remove('pulse', 'heal-pulse', 'low');
    updatePlayerBaseX();
    syncPlayerY();
    updateHUD(true);
  }

  function startMission(index, withIntro = true) {
    sound.unlock();
    state.missionIndex = clamp(index, 0, MISSIONS.length - 1);
    const m = currentMission();
    resetRun();
    hideAllOverlays();
    updateMenuUI();

    if (withIntro && m.introScene) {
      state.mode = 'cutscene';
      state.cutsceneLock = 0.25;
      hud.classList.add('hidden');
      setTouchControlsVisible(false);
      cutsceneOverlay.classList.remove('hidden');
      sound.updateEngine(false, 0, false, 0);
      cutscenes.start(m.introScene, () => beginActiveRide());
    } else {
      beginActiveRide();
    }
  }

  function beginActiveRide() {
    hideAllOverlays();
    state.mode = 'playing';
    hud.classList.remove('hidden');
    setTouchControlsVisible(true);
    updateRotateTip();
    lastTs = performance.now();

    const m = currentMission();
    showCallout(`${m.badge}: ${m.title.toUpperCase()}!`);
    if (!state.firstHintShown && m.id === 0) {
      state.firstHintShown = true;
      setTimeout(() => {
        if (state.mode === 'playing') {
          showCallout(isTouchCapable ? 'Swipe / ▲▼ Lanes • Tap JUMP' : '↑↓ Lanes  •  Space Jump');
        }
      }, 1100);
    }
  }

  function completeMission() {
    if (state.mode !== 'playing' || state.gameOverHandled) return;
    clearInputsAndTimers();
    const m = currentMission();
    state.mode = 'cutscene';
    state.cutsceneLock = 0.25;
    hud.classList.add('hidden');
    warningBanner.classList.add('hidden');
    setTouchControlsVisible(false);
    try {
      sound.updateEngine(false, 0, false, 0);
      sound.playMissionComplete();
    } catch (_) {}

    // Update save progress & records
    save.completed[m.id] = true;
    if (m.id + 1 < MISSIONS.length) {
      save.unlocked = Math.max(save.unlocked, m.id + 2);
    }
    const healthBonus = Math.round(state.health) * 3;
    const totalScore = Math.floor(state.score) + m.reward + healthBonus;
    if (totalScore > save.bestScore) save.bestScore = totalScore;
    if (Math.floor(state.distance) > save.bestDist) save.bestDist = Math.floor(state.distance);
    if (state.nearMisses > save.bestNear) save.bestNear = state.nearMisses;
    persistSave();

    cutsceneOverlay.classList.remove('hidden');
    cutscenes.start(m.completeScene, () => showCompleteModal(m, totalScore, healthBonus));
  }

  function showCompleteModal(m, totalScore, healthBonus) {
    hideAllOverlays();
    state.mode = 'complete';

    completeKicker.textContent = m.route;
    completeTitle.textContent = m.id === MISSIONS.length - 1 ? 'ALL MISSIONS COMPLETED!' : 'MISSION COMPLETED';
    completeRewardBadge.textContent = `+${m.reward} REWARD`;
    completeScore.textContent = totalScore.toLocaleString();
    completeHealthBonus.textContent = `+${healthBonus}`;
    completeNear.textContent = state.nearMisses;
    completeDodged.textContent = state.dodged;

    if (m.id + 1 < MISSIONS.length) {
      const next = MISSIONS[m.id + 1];
      briefingLabel.textContent = 'NEXT MISSION UNLOCKED';
      briefingTitle.textContent = `Mission ${next.id + 1}: ${next.title} (${next.targetDist}m)`;
      briefingDesc.textContent = next.briefing;
      btnNextMission.textContent = `START MISSION ${next.id + 1}`;
      btnNextMission.classList.remove('hidden');
    } else {
      briefingLabel.textContent = 'INDIAN ROAD CHAMPION';
      briefingTitle.textContent = 'You conquered every journey!';
      briefingDesc.textContent = 'Replay any mission anytime to chase a higher score and near-miss record.';
      btnNextMission.classList.add('hidden');
    }

    completeOverlay.classList.remove('hidden');
    updateMenuUI();
  }

  function pauseGame() {
    if (state.mode !== 'playing') return;
    const m = currentMission();
    state.mode = 'paused';
    pauseMissionLabel.textContent = `MISSION ${m.id + 1} • ${m.route}`;
    pauseScore.textContent = Math.floor(state.score).toLocaleString();
    pauseDist.textContent = `${Math.floor(state.distance)}m`;
    pauseHealth.textContent = Math.max(0, Math.round(state.health));
    pauseOverlay.classList.remove('hidden');
    warningBanner.classList.add('hidden');
    setTouchControlsVisible(false);
    sound.updateEngine(false, 0, false, 0);
  }

  function resumeGame() {
    if (state.mode !== 'paused') return;
    state.mode = 'playing';
    pauseOverlay.classList.add('hidden');
    setTouchControlsVisible(true);
    lastTs = performance.now();
  }

  function returnToMenu() {
    cutscenes.active = false;
    state.mode = 'menu';
    state.missionIndex = clamp(state.missionIndex, 0, save.unlocked - 1);
    resetRun();
    hideAllOverlays();
    hud.classList.add('hidden');
    menuOverlay.classList.remove('hidden');
    setTouchControlsVisible(false);
    sound.updateEngine(false, 0, false, 0);
    updateMenuUI();
    updateRotateTip();
  }

  function startCrashSequence() {
    if (state.gameOverHandled || state.mode === 'crashing' || state.mode === 'gameover') return;
    clearInputsAndTimers();
    state.health = 0;
    state.mode = 'crashing';
    state.crashTimer = 0.78;
    state.player.crashed = true;
    state.shake = 16;
    warningBanner.classList.add('hidden');
    setTouchControlsVisible(false);
    updateHUD(true);
    showCallout('CRASHED!', 'damage');
    try {
      sound.updateEngine(false, 0, false, 0);
      sound.playGameOver();
    } catch (_) {}
    spawnSparks(state.player.x + 12, state.player.y - 16, 22);
    spawnDust(state.player.x, state.player.y, 12, '#6f6254', 180);

    // Guarantee Game Over always appears even if a mobile tab suspends rAF mid-crash
    crashTimeoutId = setTimeout(() => {
      crashTimeoutId = null;
      if (state.mode === 'crashing' && !state.gameOverHandled) {
        triggerGameOver();
      }
    }, 950);
  }

  function triggerGameOver() {
    if (state.gameOverHandled) return;
    state.gameOverHandled = true;
    if (crashTimeoutId !== null) {
      clearTimeout(crashTimeoutId);
      crashTimeoutId = null;
    }
    clearInputsAndTimers();
    state.health = 0;
    state.mode = 'gameover';
    state.gameoverLock = 0.4;
    try {
      sound.updateEngine(false, 0, false, 0);
    } catch (_) {}

    const m = currentMission();
    const finalSc = Math.floor(state.score);
    const finalDi = Math.floor(state.distance);
    const pct = Math.min(100, Math.round((state.distance / Math.max(1, m.targetDist)) * 100));
    let isNewBest = false;
    if (finalSc > save.bestScore) {
      save.bestScore = finalSc;
      isNewBest = true;
    }
    if (finalDi > save.bestDist) save.bestDist = finalDi;
    if (state.nearMisses > save.bestNear) save.bestNear = state.nearMisses;
    persistSave();
    updateMenuUI();
    updateHUD(true);

    crashReason.textContent = state.lastCrashLabel;
    finalScore.textContent = finalSc.toLocaleString();
    finalDist.textContent = `${finalDi}m`;
    finalBest.textContent = save.bestScore.toLocaleString();
    finalNear.textContent = state.nearMisses;
    if (finalMissionLabel) finalMissionLabel.textContent = `${m.badge}: ${finalDi} / ${m.targetDist}m`;
    if (finalMissionPct) finalMissionPct.textContent = `${pct}%`;
    if (finalMissionFill) finalMissionFill.style.width = `${pct}%`;
    newBestBadge.classList.toggle('hidden', !isNewBest);

    hideAllOverlays();
    gameoverOverlay.classList.remove('hidden');
  }

  // ==================== PLAYER ACTIONS ====================
  function switchLane(targetLane) {
    if (state.mode !== 'playing') return;
    const clamped = clamp(targetLane, 0, 1);
    if (clamped !== state.player.lane) {
      state.player.lane = clamped;
      state.player.suspension = Math.max(state.player.suspension, 0.35);
      sound.playLaneShift();
    }
  }

  function requestJump() {
    if (state.mode !== 'playing') return;
    state.player.jumpBuffer = 0.13;
    keys.jumpHeld = true;
  }

  function releaseJump() {
    keys.jumpHeld = false;
  }

  function triggerHorn() {
    if (state.mode !== 'playing') return;
    sound.unlock();
    sound.playHorn('bike');
    for (const obs of state.obstacles) {
      if ((obs.type === 'cow' || obs.type === 'dog') && obs.x > state.player.x && obs.x < state.player.x + 360) {
        obs.phase += 2.2;
        addFloatingText(obs.x, obs.y - 62, obs.type === 'dog' ? 'WOOF!' : 'MOO!', '#fff0cf', 15);
      }
    }
  }

  // ==================== SPAWNING & SURPRISE EVENTS ====================
  function chooseObstacleType(mission) {
    let r = Math.random();
    for (const [type, weight] of mission.pool) {
      r -= weight;
      if (r <= 0) return type;
    }
    return mission.pool[0][0];
  }

  function spawnObstacle() {
    const layout = renderer.getLayout();
    const m = currentMission();
    const type = chooseObstacleType(m);
    const def = OBSTACLE_DEFS[type];

    let lane = Math.random() < 0.5 ? 0 : 1;
    if (lane === state.lastSpawnLane && state.sameLaneCount >= 2) lane = 1 - lane;

    const spawnX = renderer.width + def.w * 0.7 + 90;
    const otherLaneBlocked = state.obstacles.some(
      (o) => o.lane === 1 - lane && !o.groundHazard && o.x > spawnX - 380
    );
    const sameLaneCrowded = state.obstacles.some(
      (o) => o.lane === lane && o.x > spawnX - (def.w * 0.5 + o.w * 0.5 + 150)
    );

    if (sameLaneCrowded && !otherLaneBlocked) {
      lane = 1 - lane;
    } else if (!def.groundHazard && otherLaneBlocked) {
      const fallbacks = m.id >= 1 ? ['pothole', 'waterlog', 'dog'] : ['pothole', 'barricade'];
      return createObstacle(fallbacks[Math.floor(Math.random() * fallbacks.length)], lane, spawnX, layout, m.trafficSpeedMult);
    }

    if (lane === state.lastSpawnLane) state.sameLaneCount++;
    else {
      state.lastSpawnLane = lane;
      state.sameLaneCount = 1;
    }

    if ((type === 'bus' || type === 'truck' || type === 'auto') && Math.random() < 0.45) {
      sound.playHorn(type);
    }

    createObstacle(type, lane, spawnX, layout, m.trafficSpeedMult);
  }

  function triggerSurpriseEvent() {
    const m = currentMission();
    const ev = m.surpriseEvents[Math.floor(Math.random() * m.surpriseEvents.length)];
    const layout = renderer.getLayout();
    const lane = Math.random() < 0.5 ? 0 : 1;
    const sx = renderer.width + 180;

    if (ev === 'jam') {
      showWarning('SURPRISE: TRAFFIC JAM IN ONE LANE!');
      createObstacle('auto', lane, sx, layout, m.trafficSpeedMult * 0.85);
      createObstacle('car', lane, sx + 175, layout, m.trafficSpeedMult * 0.85);
      createObstacle('bike', lane, sx + 320, layout, m.trafficSpeedMult * 0.85);
      sound.playHorn('auto');
    } else if (ev === 'dog_dash') {
      showWarning('SURPRISE: STRAY DOGS DASHING!');
      createObstacle('dog', lane, sx, layout, m.trafficSpeedMult * 1.15);
      createObstacle('dog', 1 - lane, sx + 220, layout, m.trafficSpeedMult * 1.15);
    } else if (ev === 'waterlog') {
      showWarning('SURPRISE: WATERLOGGED STRETCH!');
      createObstacle('waterlog', lane, sx, layout, 1);
      createObstacle('waterlog', 1 - lane, sx + 210, layout, 1);
    } else if (ev === 'construction') {
      showWarning('SURPRISE: ROAD CONSTRUCTION AHEAD!');
      createObstacle('construction', lane, sx, layout, 1);
      createObstacle('broken', lane, sx + 185, layout, 1);
    } else {
      showWarning('SURPRISE: COWS CROSSING!');
      createObstacle('cow', lane, sx, layout, 1);
      createObstacle('cow', 1 - lane, sx + 240, layout, 1);
    }
    state.spawnTimer = 2.0; // Breathing room right after event
  }

  function createObstacle(type, lane, x, layout, speedMult = 1) {
    const def = OBSTACLE_DEFS[type];
    state.obstacles.push({
      type,
      lane,
      x,
      y: layout.laneYs[lane],
      w: def.w,
      hitW: def.hitW,
      jumpClearZ: def.jumpClearZ,
      damage: def.damage,
      score: def.score,
      extraSpeed: def.extraSpeed * speedMult,
      groundHazard: def.groundHazard,
      label: def.label,
      variant: Math.random() < 0.5 ? 0 : 1,
      phase: Math.random() * Math.PI * 2,
      hit: false,
      passed: false,
      nearMissed: false,
    });
  }

  function spawnPickup() {
    const layout = renderer.getLayout();
    const lane = Math.random() < 0.5 ? 0 : 1;
    const x = renderer.width + 80;
    if (state.obstacles.some((o) => o.lane === lane && Math.abs(o.x - x) < 160)) return;
    state.pickups.push({ lane, x, y: layout.laneYs[lane], phase: Math.random() * Math.PI * 2 });
  }

  // ==================== MAIN UPDATE ====================
  function update(dt) {
    state.time += dt;

    if (state.gameoverLock > 0) state.gameoverLock = Math.max(0, state.gameoverLock - dt);
    if (state.cutsceneLock > 0) state.cutsceneLock = Math.max(0, state.cutsceneLock - dt);

    state.shake = Math.max(0, state.shake - dt * 28);
    state.damageFlash = Math.max(0, state.damageFlash - dt * 2.1);
    state.hitFlash = Math.max(0, state.hitFlash - dt * 3.8);

    if (state.warningTimer > 0) {
      state.warningTimer -= dt;
      if (state.warningTimer <= 0) warningBanner.classList.add('hidden');
    }

    // Update particles & floating texts
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (!pt.grow) pt.vy += 420 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.vy *= 0.94;
      ft.life -= dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    if (state.mode === 'cutscene') {
      cutscenes.update(dt);
      return;
    }

    if (state.mode === 'menu') {
      state.theme = currentMission().theme;
      const demoSpeed = 230;
      state.scroll += demoSpeed * dt;
      state.speedPx = demoSpeed;
      state.player.wheelAngle += (demoSpeed * dt) / 16;
      state.player.suspension = Math.sin(state.time * 7) * 0.08;
      state.player.tilt = Math.sin(state.time * 2.1) * 0.01;
      state.player.lean = 0.05;
      syncPlayerY();
      if (Math.random() < 0.25) spawnDust(state.player.x - 36, state.player.y + 1, 1, '#c9b492', 75);
      return;
    }

    if (state.mode === 'crashing') {
      state.crashTimer -= dt;
      state.speedPx = Math.max(0, state.speedPx - dt * 420);
      state.scroll += state.speedPx * dt;
      state.player.tilt += (-0.62 - state.player.tilt) * Math.min(1, dt * 8);
      state.player.z = Math.max(0, state.player.z - dt * 160);
      state.player.wheelAngle += (state.speedPx * dt) / 16;
      if (Math.random() < 0.55) {
        spawnSparks(state.player.x - 8, state.player.y - 4, 2);
        spawnDust(state.player.x - 24, state.player.y, 2, '#5c5248', 110);
      }
      if (state.crashTimer <= 0 && !state.gameOverHandled) {
        triggerGameOver();
      }
      return;
    }

    if (state.mode !== 'playing') return;

    // Brief heavy-impact hit-stop micro-pause (never stops rAF!)
    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
      return;
    }

    const layout = renderer.getLayout();
    const p = state.player;
    const m = currentMission();

    // Progressive speed system: ramps continuously with distance, elapsed time, AND score
    state.missionTime += dt;
    const distProgress = clamp(state.distance / m.targetDist, 0, 1);
    const timeProgress = clamp(state.missionTime / 32, 0, 1);
    const scoreProgress = clamp(state.score / (m.targetDist * 4.2), 0, 1);
    const progressFactor = clamp(distProgress * 0.52 + timeProgress * 0.24 + scoreProgress * 0.24, 0, 1);
    state.speedProgress = progressFactor;
    const speedCurve = Math.pow(progressFactor, 0.85);
    state.baseSpeed = clamp(m.startSpeed + speedCurve * (m.maxSpeed - m.startSpeed), m.startSpeed, m.maxSpeed);

    const throttle = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    p.xOffset += (throttle - p.xOffset) * Math.min(1, dt * 6.5);
    updatePlayerBaseX();

    const waterSlow = state.slowTimer > 0 ? 0.72 : 1;
    if (state.slowTimer > 0) state.slowTimer = Math.max(0, state.slowTimer - dt);

    const speedMod = (throttle > 0 ? 1.18 : throttle < 0 ? 0.74 : 1) * waterSlow;
    const targetSpeed = Math.min(m.maxSpeed + 45, state.baseSpeed * speedMod);
    state.speedPx += (targetSpeed - state.speedPx) * Math.min(1, dt * 5.6);

    const dx = state.speedPx * dt;
    state.scroll += dx;
    const meters = dx / PIXELS_PER_METER;
    state.distance += meters;
    state.score = state.distance * 2.4 + state.bonusScore;

    // Show destination gate arch when within last ~34 meters
    const remaining = m.targetDist - state.distance;
    if (remaining <= 38) {
      state.goalArchX = p.x + remaining * PIXELS_PER_METER;
    } else {
      state.goalArchX = null;
    }

    if (state.distance >= m.targetDist) {
      completeMission();
      return;
    }

    p.wheelAngle += dx / 15.5;
    p.suspension = Math.max(0, p.suspension - dt * 3.8);
    p.lean += (throttle * 0.65 - p.lean) * Math.min(1, dt * 8);

    const laneDiff = p.lane - p.laneBlend;
    p.laneBlend += laneDiff * Math.min(1, dt * 13.5);
    syncPlayerY();

    if (p.grounded) p.coyote = 0.09;
    else p.coyote = Math.max(0, p.coyote - dt);
    if (p.jumpBuffer > 0) p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);

    if (p.jumpBuffer > 0 && p.coyote > 0) {
      p.vz = JUMP_VEL;
      p.grounded = false;
      p.coyote = 0;
      p.jumpBuffer = 0;
      p.suspension = 0.7;
      sound.playJump();
      spawnDust(p.x - 16, p.y + 3, 6, '#bda583', 110);
    }

    if (!p.grounded) {
      const gravityMult = (!keys.jumpHeld && p.vz > 0) ? 1.24 : 1.0;
      p.vz -= GRAVITY * gravityMult * dt;
      p.z += p.vz * dt;
      const targetTilt = clamp(-p.vz / 1600, -0.26, 0.22);
      p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 10);

      if (p.z <= 0) {
        p.z = 0;
        p.vz = 0;
        p.grounded = true;
        p.suspension = 1.0;
        sound.playLand();
        spawnDust(p.x - 20, p.y + 4, 7, '#a8906e', 120);
      }
    } else {
      const targetTilt = laneDiff * 0.09 - throttle * 0.03 + Math.sin(state.time * 18) * 0.008;
      p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 12);
      if (Math.random() < 0.35) spawnDust(p.x - 36, p.y + 2, 1, '#bfa989', state.speedPx * 0.28);
      if (state.health < 35 && Math.random() < 0.25) spawnDust(p.x - 42, p.y - 12, 1, '#48423d', 80);
    }

    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);

    sound.updateEngine(true, clamp((state.speedPx - 240) / 430, 0, 1), !p.grounded, throttle);

    // Subtle ambient distant street horn for Indian traffic atmosphere
    state.ambientHornTimer -= dt;
    if (state.ambientHornTimer <= 0) {
      sound.playHorn('ambient');
      state.ambientHornTimer = 6.5 + Math.random() * 6.0;
    }

    // Stop spawning new obstacles in the final 26m so arrival is clean
    if (remaining > 28) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnObstacle();
        const gap = m.spawnMax - state.speedProgress * (m.spawnMax - m.spawnMin);
        state.spawnTimer = Math.max(0.58, gap * (0.85 + Math.random() * 0.28));
      }

      state.surpriseTimer -= dt;
      if (state.surpriseTimer <= 0 && remaining > 95) {
        triggerSurpriseEvent();
        state.surpriseTimer = Math.max(11.0, 17.0 - m.id * 2.0) + Math.random() * 4.5;
      }
    }

    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0 && remaining > 60) {
      if (state.health < 95 || Math.random() < 0.45) spawnPickup();
      state.pickupTimer = 13 + Math.random() * 7;
    }

    const playerHalfW = 28 * p.scale;
    const trafficRamp = 1 + state.speedProgress * 0.55;
    for (let i = state.obstacles.length - 1; i >= 0; i--) {
      const obs = state.obstacles[i];
      obs.x -= (state.speedPx + obs.extraSpeed * trafficRamp) * dt;
      obs.y = layout.laneYs[obs.lane];

      if (['auto', 'bus', 'truck'].includes(obs.type) && Math.random() < 0.14) {
        spawnDust(obs.x + obs.w * 0.48, obs.y - 10, 1, '#6f6a64', -40);
      }

      const sameLane = Math.abs(p.laneBlend - obs.lane) < 0.44;
      const dxCenter = Math.abs(p.x - obs.x);
      const hitDist = playerHalfW + obs.hitW * 0.44;

      if (!obs.hit && sameLane && dxCenter < hitDist) {
        if (p.z < obs.jumpClearZ) {
          if (p.invuln <= 0) {
            obs.hit = true;
            applyHit(obs);
            if (state.mode !== 'playing') return;
          }
        } else if (!obs.passed && obs.groundHazard) {
          obs.passed = true;
          state.dodged++;
          state.bonusScore += obs.score;
          addFloatingText(p.x, p.y - p.z - 68, `+${obs.score} JUMP`, '#ffe59c', 19);
        }
      }

      // Near-miss bonus for squeezing past tall vehicles in the adjacent lane!
      if (!obs.hit && !obs.nearMissed && !obs.groundHazard && !sameLane && dxCenter < hitDist * 0.92 && Math.abs(p.laneBlend - obs.lane) < 1.15) {
        obs.nearMissed = true;
        state.nearMisses++;
        state.bonusScore += 40;
        sound.playNearMiss();
        addFloatingText(p.x + 8, p.y - p.z - 84, 'NEAR MISS! +40', '#8ef2c4', 18);
      }

      if (!obs.hit && !obs.passed && obs.x + obs.w * 0.5 < p.x - 24) {
        obs.passed = true;
        state.dodged++;
        state.bonusScore += obs.score;
      }

      if (obs.x < -obs.w - 160) state.obstacles.splice(i, 1);
    }

    for (let i = state.pickups.length - 1; i >= 0; i--) {
      const pk = state.pickups[i];
      pk.x -= state.speedPx * dt;
      pk.y = layout.laneYs[pk.lane];

      if (Math.abs(p.laneBlend - pk.lane) < 0.5 && Math.abs(pk.x - p.x) < 42 && p.z < 75) {
        const heal = Math.min(20, state.maxHealth - state.health);
        state.health = clamp(state.health + 20, 0, state.maxHealth);
        state.bonusScore += 80;
        try { sound.playPickup(); } catch (_) {}
        spawnSparks(pk.x, pk.y - 24, 10, '#9be8b0');
        addFloatingText(pk.x, pk.y - 54, heal > 0 ? `+${Math.round(heal)} HP CHAI!` : '+80 CHAI!', '#9ef0b6', 20);
        if (heal > 0) {
          healthPill.classList.remove('heal-pulse');
          void healthPill.offsetWidth;
          healthPill.classList.add('heal-pulse');
        }
        updateHUD(true);
        state.pickups.splice(i, 1);
        continue;
      }
      if (pk.x < -80) state.pickups.splice(i, 1);
    }

    updateHUD();
  }

  function applyHit(obs) {
    if (state.mode !== 'playing' || state.gameOverHandled) return;
    state.health = clamp(state.health - obs.damage, 0, state.maxHealth);
    state.lastCrashLabel = obs.label.toUpperCase();
    const isHeavy = obs.type === 'bus' || obs.type === 'truck' || obs.type === 'car';
    state.shake = obs.type === 'bus' || obs.type === 'truck' ? 15 : obs.type === 'waterlog' ? 6 : 9;
    state.damageFlash = 1.0;
    state.hitFlash = 0.85;
    state.player.invuln = 1.35;
    state.player.suspension = 1.0;
    if (isHeavy && state.health > 0) {
      state.hitStopTimer = 0.04;
    }

    if (obs.type === 'waterlog') {
      state.slowTimer = 1.1;
      spawnSplash(state.player.x + 8, state.player.y, 18);
    } else {
      state.player.vz = Math.max(state.player.vz, 220);
      state.player.grounded = false;
      spawnSparks(state.player.x + 12, state.player.y - 22, 16);
      spawnDust(state.player.x, state.player.y, 10, '#9c8364', 150);
    }

    try { sound.playHit(obs.type); } catch (_) {}
    addFloatingText(state.player.x, state.player.y - 78, `-${obs.damage} HP`, '#ff8a75', 24);

    healthPill.classList.remove('pulse');
    void healthPill.offsetWidth;
    healthPill.classList.add('pulse');
    updateHUD(true);

    if (state.health <= 0) {
      startCrashSequence();
    }
  }

  // ==================== LOOP ====================
  let lastTs = performance.now();
  function frame(ts) {
    requestAnimationFrame(frame);
    const now = typeof ts === 'number' && Number.isFinite(ts) ? ts : performance.now();
    const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;

    try {
      update(dt);
      if (state.mode === 'cutscene') {
        cutscenes.render(renderer.width, renderer.height);
      } else {
        renderer.render(state);
      }
    } catch (err) {
      // Never allow an unexpected frame exception to freeze the loop
      console.error('Frame error:', err);
      if (state.health <= 0 && !state.gameOverHandled) {
        triggerGameOver();
      }
    }
  }

  // ==================== INPUT HANDLERS ====================
  window.addEventListener('keydown', (e) => {
    const code = e.code;
    const isSpace = code === 'Space' || e.key === ' ';
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code) || isSpace) {
      e.preventDefault();
    }

    if (state.mode === 'cutscene' && state.cutsceneLock <= 0 && (isSpace || code === 'Enter' || code === 'Escape')) {
      cutscenes.skip();
      return;
    }

    if (state.mode === 'menu' && (code === 'Enter' || isSpace)) {
      startMission(state.missionIndex, true);
      return;
    }

    if (state.mode === 'gameover' && state.gameoverLock <= 0 && (code === 'Enter' || isSpace)) {
      startMission(state.missionIndex, false);
      return;
    }

    if (code === 'KeyP' || code === 'Escape') {
      if (state.mode === 'playing') pauseGame();
      else if (state.mode === 'paused') resumeGame();
      return;
    }

    if (code === 'KeyM') {
      sound.unlock();
      sound.toggleMute();
      updateSoundUI();
      return;
    }

    if (code === 'KeyH') {
      triggerHorn();
      return;
    }

    if (code === 'ArrowUp' || code === 'KeyW') switchLane(0);
    else if (code === 'ArrowDown' || code === 'KeyS') switchLane(1);
    else if (isSpace && !e.repeat) requestJump();
    else if (code === 'ArrowLeft' || code === 'KeyA') keys.left = true;
    else if (code === 'ArrowRight' || code === 'KeyD') keys.right = true;
  });

  window.addEventListener('keyup', (e) => {
    const code = e.code;
    if (code === 'Space' || e.key === ' ') releaseJump();
    else if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
    else if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
  });

  window.addEventListener('blur', () => {
    keys.left = false;
    keys.right = false;
    keys.jumpHeld = false;
    if (state.mode === 'playing') pauseGame();
  });

  // Mission selector buttons
  missionCards.forEach((card) => {
    card.addEventListener('click', () => {
      const idx = Number(card.dataset.mission);
      if (idx < save.unlocked) {
        state.missionIndex = idx;
        state.theme = currentMission().theme;
        updateMenuUI();
      }
    });
  });

  btnStart.addEventListener('click', () => startMission(state.missionIndex, true));
  btnSkipCutscene.addEventListener('click', () => cutscenes.skip());
  btnRestart.addEventListener('click', () => startMission(state.missionIndex, false));
  btnPauseRestart.addEventListener('click', () => startMission(state.missionIndex, false));
  btnResume.addEventListener('click', resumeGame);
  btnPauseMenu.addEventListener('click', returnToMenu);
  btnGameoverMenu.addEventListener('click', returnToMenu);
  btnCompleteMenu.addEventListener('click', returnToMenu);
  btnCompleteReplay.addEventListener('click', () => startMission(state.missionIndex, false));
  btnNextMission.addEventListener('click', () => {
    const nextIdx = Math.min(MISSIONS.length - 1, state.missionIndex + 1);
    startMission(nextIdx, true);
  });

  btnPause.addEventListener('click', () => {
    if (state.mode === 'playing') pauseGame();
    else if (state.mode === 'paused') resumeGame();
  });
  btnHorn.addEventListener('click', triggerHorn);

  const toggleSoundHandler = () => {
    sound.unlock();
    sound.toggleMute();
    updateSoundUI();
  };
  btnMute.addEventListener('click', toggleSoundHandler);
  btnMenuSound.addEventListener('click', toggleSoundHandler);

  // Mobile Touch Controls
  function bindTouchButton(el, onDown, onUp) {
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      try { sound.unlock(); } catch (_) {}
      el.classList.add('active');
      onDown();
    });
    const end = (e) => {
      e.preventDefault();
      el.classList.remove('active');
      if (onUp) onUp();
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('pointerleave', end);
  }

  bindTouchButton(touchUp, () => switchLane(0));
  bindTouchButton(touchDown, () => switchLane(1));
  bindTouchButton(touchBrake, () => { keys.left = true; }, () => { keys.left = false; });
  bindTouchButton(touchGas, () => { keys.right = true; }, () => { keys.right = false; });
  bindTouchButton(touchJump, () => requestJump(), () => releaseJump());

  let swipeStartY = null;
  let swipeStartX = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'playing') return;
    sound.unlock();
    swipeStartY = e.clientY;
    swipeStartX = e.clientX;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (swipeStartY === null || state.mode !== 'playing') return;
    const dy = e.clientY - swipeStartY;
    if (Math.abs(dy) > 34) {
      switchLane(dy < 0 ? 0 : 1);
      swipeStartY = e.clientY;
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (swipeStartY !== null && state.mode === 'playing') {
      const dy = Math.abs(e.clientY - swipeStartY);
      const dx = Math.abs(e.clientX - swipeStartX);
      if (dy < 14 && dx < 14 && e.clientX > renderer.width * 0.45) {
        requestJump();
        setTimeout(releaseJump, 120);
      }
    }
    swipeStartY = null;
    swipeStartX = null;
  });

  // Init
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));
  resize();
  updateSoundUI();
  updateMenuUI();
  requestAnimationFrame(frame);
})();
