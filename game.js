/**
 * Daily Survival — Survive in India
 * Core game loop, physics, fair obstacle spawning, collision detection,
 * score/distance/health tracking, localStorage best records, and PC/mobile inputs.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'daily_survival_best_v1';

  // DOM References
  const canvas = document.getElementById('gameCanvas');
  const hud = document.getElementById('hud');
  const healthPill = document.getElementById('healthPill');
  const healthFill = document.getElementById('healthFill');
  const healthValue = document.getElementById('healthValue');
  const speedValue = document.getElementById('speedValue');
  const scoreValue = document.getElementById('scoreValue');
  const distanceValue = document.getElementById('distanceValue');
  const calloutLayer = document.getElementById('calloutLayer');

  const menuOverlay = document.getElementById('menuOverlay');
  const menuBestScore = document.getElementById('menuBestScore');
  const menuBestDist = document.getElementById('menuBestDist');
  const btnStart = document.getElementById('btnStart');
  const btnMenuSound = document.getElementById('btnMenuSound');

  const pauseOverlay = document.getElementById('pauseOverlay');
  const pauseScore = document.getElementById('pauseScore');
  const pauseDist = document.getElementById('pauseDist');
  const pauseHealth = document.getElementById('pauseHealth');
  const btnResume = document.getElementById('btnResume');
  const btnPauseRestart = document.getElementById('btnPauseRestart');
  const btnPauseMenu = document.getElementById('btnPauseMenu');

  const gameoverOverlay = document.getElementById('gameoverOverlay');
  const crashReason = document.getElementById('crashReason');
  const newBestBadge = document.getElementById('newBestBadge');
  const finalScore = document.getElementById('finalScore');
  const finalDist = document.getElementById('finalDist');
  const finalBest = document.getElementById('finalBest');
  const finalDodged = document.getElementById('finalDodged');
  const btnRestart = document.getElementById('btnRestart');
  const btnGameoverMenu = document.getElementById('btnGameoverMenu');

  const btnMute = document.getElementById('btnMute');
  const btnHorn = document.getElementById('btnHorn');
  const btnPause = document.getElementById('btnPause');

  const touchControls = document.getElementById('touchControls');
  const touchUp = document.getElementById('touchUp');
  const touchDown = document.getElementById('touchDown');
  const touchBrake = document.getElementById('touchBrake');
  const touchJump = document.getElementById('touchJump');
  const rotateTip = document.getElementById('rotateTip');

  const sound = new SoundEngine();
  const renderer = new StreetRenderer(canvas);

  const isTouchCapable = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches;

  // Obstacle templates
  const OBSTACLE_DEFS = {
    pothole: {
      w: 76,
      hitW: 54,
      jumpClearZ: 28,
      damage: 18,
      score: 30,
      extraSpeed: 0,
      groundHazard: true,
      label: 'Swallowed by a pothole!',
    },
    broken: {
      w: 112,
      hitW: 84,
      jumpClearZ: 34,
      damage: 22,
      score: 45,
      extraSpeed: 0,
      groundHazard: true,
      label: 'Wrecked on broken road!',
    },
    barricade: {
      w: 62,
      hitW: 40,
      jumpClearZ: 44,
      damage: 24,
      score: 40,
      extraSpeed: 0,
      groundHazard: true,
      label: 'Clipped a road barricade!',
    },
    cow: {
      w: 84,
      hitW: 56,
      jumpClearZ: 54,
      damage: 26,
      score: 60,
      extraSpeed: 18,
      groundHazard: true,
      label: 'Stray cow crossing!',
    },
    auto: {
      w: 96,
      hitW: 78,
      jumpClearZ: 999, // Tall vehicle: switch lanes!
      damage: 30,
      score: 65,
      extraSpeed: 115,
      groundHazard: false,
      label: 'Collided with an auto-rickshaw!',
    },
    bus: {
      w: 248,
      hitW: 218,
      jumpClearZ: 999, // Tall vehicle: switch lanes!
      damage: 35,
      score: 90,
      extraSpeed: 155,
      groundHazard: false,
      label: 'Head-on with a city bus!',
    },
  };

  // Persistent high score
  let best = loadBest();

  function loadBest() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          score: Number(parsed.score) || 0,
          dist: Number(parsed.dist) || 0,
        };
      }
    } catch (_) {}
    return { score: 0, dist: 0 };
  }

  function saveBest() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(best));
    } catch (_) {}
  }

  // Input state
  const keys = {
    left: false,
    right: false,
    jumpHeld: false,
  };

  // Game state
  const state = {
    mode: 'menu', // 'menu' | 'playing' | 'paused' | 'gameover'
    time: 0,
    scroll: 0,
    baseSpeed: 310, // px/s
    speedPx: 290,
    distance: 0, // meters
    score: 0,
    bonusScore: 0,
    health: 100,
    maxHealth: 100,
    dodged: 0,
    shake: 0,
    damageFlash: 0,
    hitFlash: 0,
    spawnTimer: 1.0,
    pickupTimer: 11.0,
    lastSpawnLane: -1,
    sameLaneCount: 0,
    gameoverLock: 0,
    lastCrashLabel: 'HIT AN OBSTACLE',
    firstHintShown: false,
    player: {
      x: 220,
      y: 0,
      lane: 1, // 0 = upper, 1 = lower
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
      xOffset: 0, // -1..1 horizontal nudge
    },
    obstacles: [],
    pickups: [],
    particles: [],
    floatingTexts: [],
  };

  // Physics constants
  const GRAVITY = 1980;
  const JUMP_VEL = 815;
  const MAX_SPEED_PX = 620;

  // Viewport resize
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.resize(w, h, dpr);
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
    const y0 = layout.laneYs[0];
    const y1 = layout.laneYs[1];
    state.player.y = y0 + (y1 - y0) * state.player.laneBlend;
    state.player.scale = layout.laneScales[0] + (layout.laneScales[1] - layout.laneScales[0]) * state.player.laneBlend;
  }

  function updateRotateTip() {
    if (isTouchCapable && window.innerHeight > window.innerWidth && state.mode === 'menu') {
      rotateTip.classList.add('visible');
    } else {
      rotateTip.classList.remove('visible');
    }
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function showCallout(text, kind = '') {
    const el = document.createElement('div');
    el.className = `callout-badge ${kind}`;
    el.textContent = text;
    calloutLayer.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }

  function addFloatingText(x, y, text, color = '#ffe59c', size = 20) {
    state.floatingTexts.push({
      x,
      y,
      text,
      color,
      size,
      life: 0.9,
      maxLife: 0.9,
      vy: -56,
    });
  }

  function spawnDust(x, y, count = 4, color = '#b59d7a', speed = 90) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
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

  function spawnSparks(x, y, count = 14, color = '#ffca62') {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 210;
      state.particles.push({
        x,
        y,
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

  // UI Sync
  function updateSoundUI() {
    btnMute.classList.toggle('muted', sound.muted);
    btnMenuSound.textContent = sound.muted ? 'SOUND: OFF' : 'SOUND: ON';
  }

  function updateBestUI() {
    menuBestScore.textContent = best.score.toLocaleString();
    menuBestDist.textContent = `${best.dist}m`;
  }

  function updateHUD() {
    const hp = Math.max(0, Math.round(state.health));
    healthValue.textContent = hp;
    healthFill.style.width = `${hp}%`;
    healthFill.classList.toggle('warn', hp <= 55 && hp > 30);
    healthFill.classList.toggle('danger', hp <= 30);

    const kmh = Math.round(state.speedPx * 0.135);
    speedValue.textContent = kmh;
    scoreValue.textContent = Math.floor(state.score).toLocaleString();
    distanceValue.textContent = `${Math.floor(state.distance)}m`;
  }

  function setTouchControlsVisible(show) {
    if (show && isTouchCapable) {
      touchControls.classList.remove('hidden');
    } else {
      touchControls.classList.add('hidden');
    }
  }

  // Game Transitions
  function resetRun() {
    state.baseSpeed = 320;
    state.speedPx = 320;
    state.distance = 0;
    state.score = 0;
    state.bonusScore = 0;
    state.health = 100;
    state.dodged = 0;
    state.shake = 0;
    state.damageFlash = 0;
    state.hitFlash = 0;
    state.spawnTimer = 1.1;
    state.pickupTimer = 12.0;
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

    updatePlayerBaseX();
    syncPlayerY();
    updateHUD();
  }

  function startGame() {
    sound.unlock();
    resetRun();
    state.mode = 'playing';
    menuOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    hud.classList.remove('hidden');
    setTouchControlsVisible(true);
    updateRotateTip();

    if (!state.firstHintShown) {
      state.firstHintShown = true;
      showCallout(isTouchCapable ? 'Switch Lanes & Jump!' : '↑↓ Lanes  •  Space Jump');
    }
  }

  function pauseGame() {
    if (state.mode !== 'playing') return;
    state.mode = 'paused';
    pauseScore.textContent = Math.floor(state.score).toLocaleString();
    pauseDist.textContent = `${Math.floor(state.distance)}m`;
    pauseHealth.textContent = Math.max(0, Math.round(state.health));
    pauseOverlay.classList.remove('hidden');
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
    state.mode = 'menu';
    resetRun();
    hud.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    menuOverlay.classList.remove('hidden');
    setTouchControlsVisible(false);
    sound.updateEngine(false, 0, false, 0);
    updateBestUI();
    updateRotateTip();
  }

  function triggerGameOver() {
    state.mode = 'gameover';
    state.gameoverLock = 0.45;
    sound.updateEngine(false, 0, false, 0);
    sound.playGameOver();

    const finalSc = Math.floor(state.score);
    const finalDi = Math.floor(state.distance);
    let isNewBest = false;
    if (finalSc > best.score) {
      best.score = finalSc;
      isNewBest = true;
    }
    if (finalDi > best.dist) {
      best.dist = finalDi;
    }
    saveBest();
    updateBestUI();

    crashReason.textContent = state.lastCrashLabel;
    finalScore.textContent = finalSc.toLocaleString();
    finalDist.textContent = `${finalDi}m`;
    finalBest.textContent = best.score.toLocaleString();
    finalDodged.textContent = state.dodged;
    newBestBadge.classList.toggle('hidden', !isNewBest);

    setTouchControlsVisible(false);
    gameoverOverlay.classList.remove('hidden');
  }

  // Player Actions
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
    // Slight fun touch: startle any nearby cow ahead into bobbing & giving a tiny extra jump cue
    for (const obs of state.obstacles) {
      if (obs.type === 'cow' && obs.x > state.player.x && obs.x < state.player.x + 340) {
        obs.phase += 2.2;
        addFloatingText(obs.x, obs.y - 68, 'MOO!', '#fff0cf', 15);
      }
    }
  }

  // Obstacle Spawning (guaranteed fair escape lane)
  function chooseObstacleType() {
    const dist = state.distance;
    const r = Math.random();
    if (dist < 120) {
      // Gentle intro: potholes, auto, cow, barricade
      if (r < 0.34) return 'pothole';
      if (r < 0.56) return 'barricade';
      if (r < 0.78) return 'cow';
      return 'auto';
    }
    if (dist < 350) {
      if (r < 0.22) return 'pothole';
      if (r < 0.40) return 'broken';
      if (r < 0.56) return 'barricade';
      if (r < 0.72) return 'cow';
      if (r < 0.88) return 'auto';
      return 'bus';
    }
    // Full rush hour!
    if (r < 0.17) return 'pothole';
    if (r < 0.34) return 'broken';
    if (r < 0.48) return 'barricade';
    if (r < 0.63) return 'cow';
    if (r < 0.82) return 'auto';
    return 'bus';
  }

  function spawnObstacle() {
    const layout = renderer.getLayout();
    const type = chooseObstacleType();
    const def = OBSTACLE_DEFS[type];

    // Pick lane with fairness guard so both lanes are never sealed simultaneously
    let lane = Math.random() < 0.5 ? 0 : 1;
    if (lane === state.lastSpawnLane && state.sameLaneCount >= 2) {
      lane = 1 - lane;
    }

    // Check if opposite lane currently holds a tall vehicle near spawn zone
    const spawnX = renderer.width + def.w * 0.7 + 90;
    const otherLaneBlocked = state.obstacles.some(
      (o) => o.lane === 1 - lane && !OBSTACLE_DEFS[o.type].groundHazard && o.x > spawnX - 360
    );
    const sameLaneCrowded = state.obstacles.some(
      (o) => o.lane === lane && o.x > spawnX - (def.w * 0.5 + OBSTACLE_DEFS[o.type].w * 0.5 + 150)
    );

    if (sameLaneCrowded && !otherLaneBlocked) {
      lane = 1 - lane;
    } else if (!def.groundHazard && otherLaneBlocked) {
      // Downgrade to a jumpable ground hazard so player always has a fair path
      const fallbackType = Math.random() < 0.5 ? 'pothole' : 'barricade';
      return createObstacle(fallbackType, lane, spawnX, layout);
    }

    if (lane === state.lastSpawnLane) {
      state.sameLaneCount++;
    } else {
      state.lastSpawnLane = lane;
      state.sameLaneCount = 1;
    }

    // Occasional distant bus horn warning for atmosphere!
    if (type === 'bus' && Math.random() < 0.55) {
      sound.playHorn('bus');
    }

    createObstacle(type, lane, spawnX, layout);
  }

  function createObstacle(type, lane, x, layout) {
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
      extraSpeed: def.extraSpeed,
      groundHazard: def.groundHazard,
      label: def.label,
      variant: Math.random() < 0.5 ? 0 : 1,
      phase: Math.random() * Math.PI * 2,
      hit: false,
      passed: false,
    });
  }

  function spawnPickup() {
    const layout = renderer.getLayout();
    const lane = Math.random() < 0.5 ? 0 : 1;
    const x = renderer.width + 80;
    // Don't spawn right inside a bus
    const blocked = state.obstacles.some((o) => o.lane === lane && Math.abs(o.x - x) < 160);
    if (blocked) return;
    state.pickups.push({
      lane,
      x,
      y: layout.laneYs[lane],
      phase: Math.random() * Math.PI * 2,
    });
  }

  // Update Loop
  function update(dt) {
    state.time += dt;

    if (state.gameoverLock > 0) {
      state.gameoverLock = Math.max(0, state.gameoverLock - dt);
    }

    // Decay screen flashes and shake
    state.shake = Math.max(0, state.shake - dt * 28);
    state.damageFlash = Math.max(0, state.damageFlash - dt * 2.1);
    state.hitFlash = Math.max(0, state.hitFlash - dt * 3.8);

    // Update particles & floating texts even during gameover briefly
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

    if (state.mode === 'menu') {
      // Gentle living street demo cruise
      const demoSpeed = 230;
      state.scroll += demoSpeed * dt;
      state.speedPx = demoSpeed;
      state.player.wheelAngle += (demoSpeed * dt) / 16;
      state.player.suspension = Math.sin(state.time * 7) * 0.08;
      state.player.tilt = Math.sin(state.time * 2.1) * 0.01;
      state.player.lean = 0.05;
      syncPlayerY();
      if (Math.random() < 0.25) {
        spawnDust(state.player.x - 36, state.player.y + 1, 1, '#c9b492', 75);
      }
      return;
    }

    if (state.mode !== 'playing') return;

    const layout = renderer.getLayout();
    const p = state.player;

    // Gradual speed progression over distance
    state.baseSpeed = Math.min(MAX_SPEED_PX, 320 + state.distance * 0.34);

    // Horizontal throttle / brake input
    const throttle = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const targetOffset = throttle;
    p.xOffset += (targetOffset - p.xOffset) * Math.min(1, dt * 6.5);
    updatePlayerBaseX();

    const speedMod = throttle > 0 ? 1.2 : throttle < 0 ? 0.78 : 1;
    state.speedPx += (state.baseSpeed * speedMod - state.speedPx) * Math.min(1, dt * 5.2);

    // Advance world scroll, distance & score
    const dx = state.speedPx * dt;
    state.scroll += dx;
    const meters = dx * 0.038;
    state.distance += meters;
    state.score = state.distance * 2.4 + state.bonusScore;

    // Wheel spin & suspension decay
    p.wheelAngle += dx / 15.5;
    p.suspension = Math.max(0, p.suspension - dt * 3.8);
    p.lean += (throttle * 0.65 - p.lean) * Math.min(1, dt * 8);

    // Smooth lane transition
    const laneDiff = p.lane - p.laneBlend;
    p.laneBlend += laneDiff * Math.min(1, dt * 13.5);
    syncPlayerY();

    // Coyote time & jump buffer
    if (p.grounded) {
      p.coyote = 0.09;
    } else {
      p.coyote = Math.max(0, p.coyote - dt);
    }
    if (p.jumpBuffer > 0) {
      p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    }

    if (p.jumpBuffer > 0 && p.coyote > 0) {
      p.vz = JUMP_VEL;
      p.grounded = false;
      p.coyote = 0;
      p.jumpBuffer = 0;
      p.suspension = 0.7;
      sound.playJump();
      spawnDust(p.x - 16, p.y + 3, 6, '#bda583', 110);
    }

    // Vertical jump arc
    if (!p.grounded) {
      const gravityMult = (!keys.jumpHeld && p.vz > 0) ? 1.24 : 1.0;
      p.vz -= GRAVITY * gravityMult * dt;
      p.z += p.vz * dt;
      // Pitch bike naturally with jump arc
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
      // Subtle road surface vibration + lane lean tilt
      const targetTilt = laneDiff * 0.09 - throttle * 0.03 + Math.sin(state.time * 18) * 0.008;
      p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 12);
      if (Math.random() < 0.35) {
        spawnDust(p.x - 36, p.y + 2, 1, '#bfa989', state.speedPx * 0.28);
      }
      if (state.health < 35 && Math.random() < 0.25) {
        spawnDust(p.x - 42, p.y - 12, 1, '#48423d', 80);
      }
    }

    if (p.invuln > 0) {
      p.invuln = Math.max(0, p.invuln - dt);
    }

    // Engine sound update
    sound.updateEngine(true, clamp((state.speedPx - 240) / 420, 0, 1), !p.grounded, throttle);

    // Spawn obstacles
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      const difficulty = clamp(state.distance / 1100, 0, 1);
      const minGap = 1.15 - difficulty * 0.42;
      const maxGap = 2.05 - difficulty * 0.72;
      state.spawnTimer = minGap + Math.random() * (maxGap - minGap);
    }

    // Spawn cutting chai health pickup occasionally
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      if (state.health < 95 || Math.random() < 0.45) {
        spawnPickup();
      }
      state.pickupTimer = 14 + Math.random() * 8;
    }

    // Update obstacles & collision detection
    const playerHalfW = 28 * p.scale;
    for (let i = state.obstacles.length - 1; i >= 0; i--) {
      const obs = state.obstacles[i];
      obs.x -= (state.speedPx + obs.extraSpeed) * dt;
      obs.y = layout.laneYs[obs.lane];

      // Subtle exhaust puff from oncoming auto/bus
      if ((obs.type === 'auto' || obs.type === 'bus') && Math.random() < 0.14) {
        spawnDust(obs.x + obs.w * 0.48, obs.y - 10, 1, '#6f6a64', -40);
      }

      // Check collision if same lane (forgiving lane threshold so switching feels responsive!)
      const sameLane = Math.abs(p.laneBlend - obs.lane) < 0.44;
      if (!obs.hit && sameLane) {
        const dxCenter = Math.abs(p.x - obs.x);
        const hitDist = playerHalfW + obs.hitW * 0.44;
        if (dxCenter < hitDist) {
          if (p.z < obs.jumpClearZ) {
            if (p.invuln <= 0) {
              obs.hit = true;
              applyHit(obs);
              if (state.mode !== 'playing') return;
            }
          } else if (!obs.passed && obs.groundHazard) {
            // Clean jump over hazard!
            obs.passed = true;
            state.dodged++;
            state.bonusScore += obs.score;
            addFloatingText(p.x, p.y - p.z - 68, `+${obs.score} JUMP`, '#ffe59c', 19);
          }
        }
      }

      // Check passed / dodged bonus
      if (!obs.hit && !obs.passed && obs.x + obs.w * 0.5 < p.x - 24) {
        obs.passed = true;
        state.dodged++;
        state.bonusScore += obs.score;
        if (obs.type === 'bus' || obs.type === 'auto') {
          addFloatingText(p.x + 12, p.y - p.z - 60, `+${obs.score}`, '#f7d890', 17);
        }
      }

      if (obs.x < -obs.w - 140) {
        state.obstacles.splice(i, 1);
      }
    }

    // Update chai pickups
    for (let i = state.pickups.length - 1; i >= 0; i--) {
      const pk = state.pickups[i];
      pk.x -= state.speedPx * dt;
      pk.y = layout.laneYs[pk.lane];

      const sameLane = Math.abs(p.laneBlend - pk.lane) < 0.5;
      if (sameLane && Math.abs(pk.x - p.x) < 42 && p.z < 75) {
        const heal = Math.min(20, state.maxHealth - state.health);
        state.health = Math.min(state.maxHealth, state.health + 20);
        state.bonusScore += 80;
        sound.playPickup();
        spawnSparks(pk.x, pk.y - 24, 10, '#9be8b0');
        addFloatingText(pk.x, pk.y - 54, heal > 0 ? `+${Math.round(heal)} HP CHAI!` : '+80 CHAI!', '#9ef0b6', 20);
        state.pickups.splice(i, 1);
        continue;
      }
      if (pk.x < -80) {
        state.pickups.splice(i, 1);
      }
    }

    updateHUD();
  }

  function applyHit(obs) {
    state.health = Math.max(0, state.health - obs.damage);
    state.lastCrashLabel = obs.label.toUpperCase();
    state.shake = obs.type === 'bus' ? 14 : 9;
    state.damageFlash = 1.0;
    state.hitFlash = 0.85;
    state.player.invuln = 1.35;
    state.player.suspension = 1.0;
    state.player.vz = Math.max(state.player.vz, 210);
    state.player.grounded = false;

    sound.playHit(obs.type);
    spawnSparks(state.player.x + 12, state.player.y - 22, 16);
    spawnDust(state.player.x, state.player.y, 10, '#9c8364', 150);
    addFloatingText(state.player.x, state.player.y - 78, `-${obs.damage} HP`, '#ff8a75', 24);

    healthPill.classList.remove('pulse');
    void healthPill.offsetWidth;
    healthPill.classList.add('pulse');

    updateHUD();

    if (state.health <= 0) {
      triggerGameOver();
    }
  }

  // Main Animation Loop
  let lastTs = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;

    update(dt);
    renderer.render(state);

    requestAnimationFrame(frame);
  }

  // Keyboard Controls
  window.addEventListener('keydown', (e) => {
    const code = e.code;
    const isSpace = code === 'Space' || e.key === ' ';
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code) || isSpace) {
      e.preventDefault();
    }

    if (state.mode === 'menu' && (code === 'Enter' || isSpace)) {
      startGame();
      return;
    }

    if (state.mode === 'gameover' && state.gameoverLock <= 0 && (code === 'Enter' || isSpace)) {
      startGame();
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

    if (code === 'ArrowUp' || code === 'KeyW') {
      switchLane(0);
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      switchLane(1);
    } else if (isSpace) {
      if (!e.repeat) requestJump();
    } else if (code === 'ArrowLeft' || code === 'KeyA') {
      keys.left = true;
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      keys.right = true;
    }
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

  // Button Events
  btnStart.addEventListener('click', startGame);
  btnRestart.addEventListener('click', startGame);
  btnPauseRestart.addEventListener('click', startGame);
  btnResume.addEventListener('click', resumeGame);
  btnPauseMenu.addEventListener('click', returnToMenu);
  btnGameoverMenu.addEventListener('click', returnToMenu);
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

  // Mobile Touch Button Bindings (multi-touch safe)
  function bindTouchButton(el, onDown, onUp) {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      sound.unlock();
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
  bindTouchButton(touchJump, () => requestJump(), () => releaseJump());

  // Canvas swipe-up/down for natural mobile lane switching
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
  updateBestUI();
  requestAnimationFrame(frame);
})();
