/**
 * Lightweight 2D animated story cutscene engine for Daily Survival.
 * Renders short, expressive scenes directly on the game Canvas:
 *   - intro_m1: Waking up -> Bag & Helmet -> Starting motorcycle at home
 *   - complete_m1: Arriving at office -> Funny boss scold -> Mission completed
 *   - intro_m2: Leaving office at sunset -> Riding home
 *   - complete_m2: Arriving home -> Warm family welcome
 *   - intro_m3: Urgent emergency call -> Speeding out at dusk
 *   - complete_m3: Reaching City Hospital -> Hero celebration
 */
class CutscenePlayer {
  constructor(canvas, sound) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.active = false;
    this.sceneId = null;
    this.elapsed = 0;
    this.duration = 6;
    this.onDone = null;
    this.bossBeepPlayed = false;
    this.hornPlayed = false;
    this.captionEl = document.getElementById('cutsceneCaption');
    this.kickerEl = document.getElementById('cutsceneKicker');
    this.progressEl = document.getElementById('cutsceneProgressFill');
  }

  getDuration(sceneId) {
    switch (sceneId) {
      case 'intro_m1': return 6.4;
      case 'complete_m1': return 5.4;
      case 'intro_m2': return 4.2;
      case 'complete_m2': return 4.2;
      case 'intro_m3': return 4.4;
      case 'complete_m3': return 4.8;
      default: return 3.0;
    }
  }

  start(sceneId, onDone) {
    this.active = true;
    this.sceneId = sceneId;
    this.elapsed = 0;
    this.duration = this.getDuration(sceneId);
    this.onDone = onDone;
    this.bossBeepPlayed = false;
    this.hornPlayed = false;
  }

  skip() {
    if (!this.active) return;
    this._finish();
  }

  _finish() {
    const cb = this.onDone;
    this.active = false;
    this.sceneId = null;
    this.onDone = null;
    if (cb) cb();
  }

  update(dt) {
    if (!this.active) return;
    this.elapsed += dt;

    // Trigger subtle audio beats once per scene
    if (this.sceneId === 'intro_m1' && !this.hornPlayed && this.elapsed > 4.4) {
      this.hornPlayed = true;
      if (this.sound) this.sound.playHorn('bike');
    }
    if (this.sceneId === 'complete_m1' && !this.bossBeepPlayed && this.elapsed > 1.8) {
      this.bossBeepPlayed = true;
      if (this.sound) this.sound.playBossScold();
    }
    if (this.sceneId === 'intro_m3' && !this.hornPlayed && this.elapsed > 0.4) {
      this.hornPlayed = true;
      if (this.sound) this.sound.playWarning();
    }
    if (this.sceneId === 'complete_m3' && !this.hornPlayed && this.elapsed > 1.1) {
      this.hornPlayed = true;
      if (this.sound) this.sound.playMissionComplete();
    }

    if (this.progressEl) {
      const pct = Math.min(100, (this.elapsed / this.duration) * 100);
      this.progressEl.style.width = `${pct}%`;
    }

    if (this.elapsed >= this.duration) {
      this._finish();
    }
  }

  _setCaption(kicker, text) {
    if (this.kickerEl) this.kickerEl.textContent = kicker;
    if (this.captionEl) this.captionEl.textContent = text;
  }

  render(w, h) {
    if (!this.active) return;
    const ctx = this.ctx;
    const t = this.elapsed;

    ctx.save();
    switch (this.sceneId) {
      case 'intro_m1': this._renderIntroM1(ctx, w, h, t); break;
      case 'complete_m1': this._renderCompleteM1(ctx, w, h, t); break;
      case 'intro_m2': this._renderIntroM2(ctx, w, h, t); break;
      case 'complete_m2': this._renderCompleteM2(ctx, w, h, t); break;
      case 'intro_m3': this._renderIntroM3(ctx, w, h, t); break;
      case 'complete_m3': this._renderCompleteM3(ctx, w, h, t); break;
    }

    // Smooth fade-in and fade-out curtains
    let fade = 0;
    if (t < 0.35) fade = 1 - t / 0.35;
    else if (t > this.duration - 0.4) fade = (t - (this.duration - 0.4)) / 0.4;
    if (fade > 0) {
      ctx.fillStyle = `rgba(18, 13, 8, ${Math.min(1, fade)})`;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  // ==================== SCENE 1: OPENING (HOME -> BIKE) ====================
  _renderIntroM1(ctx, w, h, t) {
    if (t < 2.2) {
      // Beat 1: Bedroom wake-up!
      this._setCaption('MISSION 1 • 7:45 AM', 'Alarm rings! Time to rush to the office!');
      this._drawBedroom(ctx, w, h, t);
    } else if (t < 4.1) {
      // Beat 2: Grabbing bag & helmet
      this._setCaption('GETTING READY', 'Grab bag, strap helmet... no time for breakfast!');
      this._drawReadyRoom(ctx, w, h, t - 2.2);
    } else {
      // Beat 3: Starting motorcycle outside Indian home
      this._setCaption('LET’S RIDE', 'Kick-start the bike — survive the rush hour!');
      this._drawHomeDeparture(ctx, w, h, t - 4.1, 2.3);
    }
  }

  _drawBedroom(ctx, w, h, t) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#f2cfa0');
    grad.addColorStop(1, '#c9a078');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const floorY = h * 0.72;
    ctx.fillStyle = '#7e5c40';
    ctx.fillRect(0, floorY, w, h - floorY);

    const cx = w * 0.5;
    const scale = Math.min(1.2, Math.max(0.75, Math.min(w / 900, h / 560)));

    ctx.save();
    ctx.translate(cx, floorY);
    ctx.scale(scale, scale);

    // Sunny Indian window with curtains
    ctx.fillStyle = '#8ec5e8';
    ctx.fillRect(-190, -250, 130, 120);
    ctx.fillStyle = '#fff5cf';
    ctx.beginPath();
    ctx.arc(-105, -205, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5c4028';
    ctx.lineWidth = 6;
    ctx.strokeRect(-190, -250, 130, 120);
    ctx.beginPath();
    ctx.moveTo(-125, -250); ctx.lineTo(-125, -130);
    ctx.moveTo(-190, -190); ctx.lineTo(-60, -190);
    ctx.stroke();

    // Bedside table & buzzing alarm clock
    ctx.fillStyle = '#5f432c';
    ctx.fillRect(110, -82, 76, 82);
    const buzz = Math.sin(t * 42) * 3;
    ctx.save();
    ctx.translate(148 + buzz, -102);
    ctx.fillStyle = '#c43528';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8f0dc';
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    // Alarm bells
    ctx.fillStyle = '#e8b339';
    ctx.beginPath();
    ctx.arc(-12, -16, 6, 0, Math.PI * 2);
    ctx.arc(12, -16, 6, 0, Math.PI * 2);
    ctx.fill();
    // Clock hands
    ctx.strokeStyle = '#1f1b18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, -8);
    ctx.moveTo(0, 0); ctx.lineTo(7, 2);
    ctx.stroke();
    ctx.restore();

    // Comic ring lines + speech bubble
    if (t > 0.2) {
      this._drawSpeechBubble(ctx, 148, -168, 'RING! 7:45 AM!', '#fff3c4', '#9c2419');
    }

    // Wooden bed frame
    ctx.fillStyle = '#5a3d27';
    ctx.fillRect(-130, -90, 220, 90);
    ctx.fillRect(-138, -138, 18, 138);
    // Mattress & blanket
    ctx.fillStyle = '#f2e8d5';
    ctx.fillRect(-118, -96, 200, 32);
    ctx.fillStyle = '#2d6e62';
    ctx.beginPath();
    ctx.roundRect(-24, -100, 112, 42, 10);
    ctx.fill();

    // Character jumping awake!
    const jumpUp = t > 0.5 ? Math.min(1, (t - 0.5) * 3.2) : 0;
    const bounce = jumpUp > 0.8 ? Math.sin(t * 9) * 3 : 0;
    const charY = -98 - jumpUp * 36 + bounce;
    ctx.fillStyle = '#4c5742';
    ctx.beginPath();
    ctx.roundRect(-72, charY - 50, 38, 50, 10);
    ctx.fill();
    // Head
    ctx.fillStyle = '#b9865c';
    ctx.beginPath();
    ctx.arc(-53, charY - 72, 22, 0, Math.PI * 2);
    ctx.fill();
    // Messy hair
    ctx.fillStyle = '#241a14';
    ctx.beginPath();
    ctx.arc(-53, charY - 78, 22, Math.PI, 0);
    ctx.fill();
    // Wide startled eyes!
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-44, charY - 74, 5, 0, Math.PI * 2);
    ctx.arc(-58, charY - 74, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b1410';
    ctx.beginPath();
    ctx.arc(-43, charY - 74, 2.2, 0, Math.PI * 2);
    ctx.arc(-57, charY - 74, 2.2, 0, Math.PI * 2);
    ctx.fill();

    if (t > 0.7) {
      this._drawSpeechBubble(ctx, -56, charY - 134, 'OH NO! LATE!!', '#fff8e8', '#1d1610');
    }

    ctx.restore();
  }

  _drawReadyRoom(ctx, w, h, t) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#e8cfa9');
    grad.addColorStop(1, '#ba9166');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const floorY = h * 0.74;
    ctx.fillStyle = '#6c5039';
    ctx.fillRect(0, floorY, w, h - floorY);

    const scale = Math.min(1.2, Math.max(0.75, Math.min(w / 900, h / 560)));
    ctx.save();
    ctx.translate(w * 0.5, floorY);
    ctx.scale(scale, scale);

    // Front wooden door
    ctx.fillStyle = '#4e3320';
    ctx.fillRect(100, -230, 120, 230);
    ctx.strokeStyle = '#7c583c';
    ctx.lineWidth = 4;
    ctx.strokeRect(114, -214, 92, 198);
    ctx.fillStyle = '#e8b948';
    ctx.beginPath();
    ctx.arc(128, -110, 6, 0, Math.PI * 2);
    ctx.fill();

    // Character hustling toward door, grabbing backpack + helmet!
    const progress = Math.min(1, t / 1.6);
    const px = -140 + progress * 210;
    const step = Math.sin(t * 14) * 14;
    const hasGear = t > 0.45;
    const hasHelmet = t > 0.95;

    // Legs
    ctx.strokeStyle = '#2f4562';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px - 6, -64); ctx.lineTo(px - 6 + step, -6);
    ctx.moveTo(px + 6, -64); ctx.lineTo(px + 6 - step, -6);
    ctx.stroke();

    // Backpack
    if (hasGear) {
      ctx.fillStyle = '#36322d';
      ctx.beginPath();
      ctx.roundRect(px - 36, -124, 24, 48, 8);
      ctx.fill();
    } else {
      // Bag waiting on floor
      ctx.fillStyle = '#36322d';
      ctx.beginPath();
      ctx.roundRect(-80, -48, 28, 48, 7);
      ctx.fill();
    }

    // Torso jacket
    ctx.fillStyle = '#4c5742';
    ctx.beginPath();
    ctx.roundRect(px - 19, -128, 38, 66, 11);
    ctx.fill();

    // Head or Helmet
    if (hasHelmet) {
      ctx.fillStyle = '#d9d0c0';
      ctx.beginPath();
      ctx.arc(px + 2, -154, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b43525';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(px + 2, -154, 19, -Math.PI * 0.85, -Math.PI * 0.3);
      ctx.stroke();
      ctx.fillStyle = '#1f2830';
      ctx.fillRect(px + 8, -162, 16, 12);
    } else {
      ctx.fillStyle = '#b9865c';
      ctx.beginPath();
      ctx.arc(px + 2, -154, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#241a14';
      ctx.beginPath();
      ctx.arc(px + 2, -160, 21, Math.PI, 0);
      ctx.fill();
      // Helmet held in front or floating on shelf
      ctx.fillStyle = '#d9d0c0';
      ctx.beginPath();
      ctx.arc(px + 34, -108, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    if (hasHelmet) {
      this._drawSpeechBubble(ctx, px, -214, 'BAG ✓  HELMET ✓', '#e8ffe8', '#1b5a2f');
    }

    ctx.restore();
  }

  _drawHomeDeparture(ctx, w, h, t, dur) {
    this._drawStreetSceneBackdrop(ctx, w, h, 'morning', 'HOME', t);
    const roadY = h * 0.78;
    const progress = Math.max(0, (t - 0.8) / (dur - 0.8));
    const bikeX = w * 0.34 + progress * progress * w * 0.82;
    this._drawCutsceneBike(ctx, bikeX, roadY, t, t > 0.35, t > 0.7);
    if (t < 1.1) {
      this._drawSpeechBubble(ctx, bikeX + 10, roadY - 122, 'VROOM! OFF TO OFFICE!', '#fff5cf', '#8c3114');
    }
  }

  // ==================== SCENE 2: OFFICE ARRIVAL + BOSS SCOLD ====================
  _renderCompleteM1(ctx, w, h, t) {
    this._setCaption('MISSION 1 COMPLETE • OFFICE GATE', 'Boss spotted you checking in late...');
    const roadY = h * 0.78;
    const grad = ctx.createLinearGradient(0, 0, 0, roadY);
    grad.addColorStop(0, '#5a8eb8');
    grad.addColorStop(1, '#f0d6b2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, roadY);

    ctx.fillStyle = '#403b36';
    ctx.fillRect(0, roadY - 26, w, h - roadY + 26);
    ctx.fillStyle = '#a2927d';
    ctx.fillRect(0, roadY - 46, w, 24);

    const cx = w * 0.56;
    const s = Math.min(1.15, Math.max(0.72, Math.min(w / 920, h / 560)));
    ctx.save();
    ctx.translate(cx, roadY - 42);
    ctx.scale(s, s);

    // Modern Indian Office Building (TECH PARK)
    ctx.fillStyle = '#c8d2d6';
    ctx.fillRect(-40, -290, 290, 290);
    ctx.fillStyle = '#2d4e66';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillRect(-20 + c * 64, -264 + r * 54, 48, 36);
      }
    }
    ctx.fillStyle = '#1f5e4d';
    ctx.fillRect(36, -54, 130, 54);
    ctx.fillStyle = '#17384d';
    ctx.fillRect(10, -298, 190, 34);
    ctx.fillStyle = '#ffe59c';
    ctx.font = '800 18px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BHARAT TECH PARK', 105, -276);

    // Boss stepping out shaking fist!
    if (t > 1.2) {
      const bossEnter = Math.min(1, (t - 1.2) * 3);
      const bx = 46 - bossEnter * 42;
      const shake = Math.sin(t * 22) * 2.5;
      // Legs
      ctx.fillStyle = '#282c36';
      ctx.fillRect(bx - 10, -52, 8, 52);
      ctx.fillRect(bx + 2, -52, 8, 52);
      // Belly & white shirt + red tie
      ctx.fillStyle = '#f2eee6';
      ctx.beginPath();
      ctx.roundRect(bx - 18, -104, 36, 56, 10);
      ctx.fill();
      ctx.fillStyle = '#b82e24';
      ctx.fillRect(bx - 3, -98, 6, 36);
      // Bald head + mustache
      ctx.fillStyle = '#b8825a';
      ctx.beginPath();
      ctx.arc(bx + shake * 0.5, -122, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2b201a';
      ctx.fillRect(bx - 9, -118, 14, 4);
      // Pointing arm
      ctx.strokeStyle = '#f2eee6';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(bx - 14, -92);
      ctx.lineTo(bx - 42, -104 + shake);
      ctx.stroke();

      if (t > 1.55) {
        this._drawSpeechBubble(ctx, bx - 6, -172, "YOU'RE LATE AGAIN!!", '#ffe0d9', '#941f15');
      }
    }
    ctx.restore();

    // Rider rolling in and braking to a stop
    const stopX = w * 0.36;
    const bikeX = t < 1.3 ? -90 + (t / 1.3) * (stopX + 90) : stopX;
    this._drawCutsceneBike(ctx, bikeX, roadY, t, t < 1.3, false);

    if (t > 2.65) {
      this._setCaption('FUNNY EXCUSE', '“Sir, cow + pothole + 2 buses + chai break!”');
      this._drawSpeechBubble(ctx, bikeX + 6, roadY - 126, 'Sir... traffic jam! 😅', '#fff8e0', '#243a4d');
    }

    if (t > 3.85) {
      ctx.fillStyle = 'rgba(20, 14, 9, 0.55)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffe59c';
      ctx.textAlign = 'center';
      ctx.font = `800 ${Math.round(Math.min(58, w * 0.08))}px "Barlow Condensed", sans-serif`;
      ctx.fillText('MISSION 1 COMPLETED!', w * 0.5, h * 0.46);
    }
  }

  // ==================== SCENE 3: LEAVING OFFICE (SUNSET) ====================
  _renderIntroM2(ctx, w, h, t) {
    this._setCaption('MISSION 2 • 6:30 PM', 'Clocking out! Evening rush hour awaits...');
    this._drawStreetSceneBackdrop(ctx, w, h, 'sunset', 'TECH PARK', t);
    const roadY = h * 0.78;
    const progress = Math.max(0, (t - 1.1) / 3.1);
    const bikeX = w * 0.28 + progress * progress * w * 0.85;
    this._drawCutsceneBike(ctx, bikeX, roadY, t, true, t > 1.0);
    if (t < 1.8) {
      this._drawSpeechBubble(ctx, bikeX + 12, roadY - 122, 'FINALLY HOME TIME!', '#ffeec4', '#7a2e14');
    }
  }

  // ==================== SCENE 4: ARRIVING HOME (EVENING) ====================
  _renderCompleteM2(ctx, w, h, t) {
    this._setCaption('MISSION 2 COMPLETE • HOME', 'Made it through rush hour safely!');
    this._drawStreetSceneBackdrop(ctx, w, h, 'sunset', 'SWEET HOME', t);
    const roadY = h * 0.78;
    const stopX = w * 0.40;
    const bikeX = t < 1.5 ? -80 + (t / 1.5) * (stopX + 80) : stopX;
    this._drawCutsceneBike(ctx, bikeX, roadY, t, t < 1.5, false);

    if (t > 1.8) {
      this._drawSpeechBubble(ctx, bikeX + 14, roadY - 126, 'SAFE & SOUND! ☕', '#e8ffe8', '#1d5d32');
    }
    if (t > 2.8) {
      ctx.fillStyle = 'rgba(20, 14, 9, 0.55)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffe59c';
      ctx.textAlign = 'center';
      ctx.font = `800 ${Math.round(Math.min(58, w * 0.08))}px "Barlow Condensed", sans-serif`;
      ctx.fillText('MISSION 2 COMPLETED!', w * 0.5, h * 0.46);
    }
  }

  // ==================== SCENE 5: EMERGENCY CALL (DUSK) ====================
  _renderIntroM3(ctx, w, h, t) {
    this._setCaption('MISSION 3 • EMERGENCY CALL', 'Urgent call from City Hospital — ride fast!');
    this._drawStreetSceneBackdrop(ctx, w, h, 'dusk', 'EMERGENCY', t);
    const roadY = h * 0.78;
    const progress = Math.max(0, (t - 1.2) / 3.2);
    const bikeX = w * 0.24 + progress * progress * w * 0.92;
    this._drawCutsceneBike(ctx, bikeX, roadY, t, true, t > 0.9);
    if (t < 1.9) {
      this._drawSpeechBubble(ctx, bikeX + 20, roadY - 128, 'URGENT! HOSPITAL NOW!', '#ffd9d2', '#9e1911');
    }
  }

  // ==================== SCENE 6: HOSPITAL HERO (VICTORY) ====================
  _renderCompleteM3(ctx, w, h, t) {
    this._setCaption('MISSION 3 COMPLETE • CITY HOSPITAL', 'You beat the chaos and arrived just in time!');
    this._drawStreetSceneBackdrop(ctx, w, h, 'dusk', 'CITY HOSPITAL', t);
    const roadY = h * 0.78;
    const stopX = w * 0.42;
    const bikeX = t < 1.5 ? -80 + (t / 1.5) * (stopX + 80) : stopX;
    this._drawCutsceneBike(ctx, bikeX, roadY, t, t < 1.5, false);

    // Subtle celebration confetti particles
    if (t > 1.4) {
      const cols = ['#f6b348', '#58c97a', '#ff6e54', '#72b6f5', '#fff2c4'];
      for (let i = 0; i < 28; i++) {
        const px = (i * 97 + t * 28) % w;
        const py = ((t * (65 + (i % 5) * 20) + i * 43) % (h * 0.85));
        ctx.fillStyle = cols[i % cols.length];
        ctx.fillRect(px, py, 6, 4);
      }
      this._drawSpeechBubble(ctx, bikeX + 10, roadY - 128, 'RIGHT ON TIME! HERO!', '#e6f5ff', '#164d7a');
    }
    if (t > 2.9) {
      ctx.fillStyle = 'rgba(14, 16, 28, 0.6)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffe59c';
      ctx.textAlign = 'center';
      ctx.font = `800 ${Math.round(Math.min(58, w * 0.08))}px "Barlow Condensed", sans-serif`;
      ctx.fillText('ALL MISSIONS COMPLETED!', w * 0.5, h * 0.46);
    }
  }

  _drawStreetSceneBackdrop(ctx, w, h, theme, signText, t) {
    const roadY = h * 0.78;
    const sky = ctx.createLinearGradient(0, 0, 0, roadY);
    if (theme === 'morning') {
      sky.addColorStop(0, '#5a94c2');
      sky.addColorStop(1, '#f4d9b5');
    } else if (theme === 'dusk') {
      sky.addColorStop(0, '#192238');
      sky.addColorStop(1, '#b85c3a');
    } else {
      sky.addColorStop(0, '#546888');
      sky.addColorStop(1, '#eaad70');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, roadY);

    // Building facade
    const bw = Math.min(340, w * 0.44);
    const bx = w * 0.5 - bw * 0.5;
    const bh = Math.min(220, h * 0.42);
    const wall = signText === 'CITY HOSPITAL' ? '#d8e0e6' : signText === 'TECH PARK' ? '#b8c6cc' : '#d8ba93';
    ctx.fillStyle = wall;
    ctx.fillRect(bx, roadY - 40 - bh, bw, bh);

    // Signboard
    const sBg = signText === 'CITY HOSPITAL' ? '#1c639e' : signText === 'TECH PARK' ? '#1e5045' : '#9c3b24';
    ctx.fillStyle = sBg;
    ctx.fillRect(bx + 24, roadY - 40 - bh + 22, bw - 48, 36);
    ctx.fillStyle = '#fff5dc';
    ctx.font = '800 18px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(signText, bx + bw * 0.5, roadY - 40 - bh + 45);

    // Emergency rotating light halo at hospital
    if (signText === 'CITY HOSPITAL') {
      const pulse = 0.5 + 0.5 * Math.sin(t * 10);
      const g = ctx.createRadialGradient(bx + bw * 0.5, roadY - 40 - bh, 8, bx + bw * 0.5, roadY - 40 - bh, 110);
      g.addColorStop(0, `rgba(74, 165, 255, ${0.4 + pulse * 0.4})`);
      g.addColorStop(1, 'rgba(74, 165, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx + bw * 0.5, roadY - 40 - bh, 110, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sidewalk & road
    ctx.fillStyle = '#9e8d77';
    ctx.fillRect(0, roadY - 42, w, 22);
    ctx.fillStyle = '#3b3733';
    ctx.fillRect(0, roadY - 20, w, h - roadY + 20);
    ctx.fillStyle = 'rgba(236, 224, 194, 0.55)';
    for (let x = 20; x < w; x += 110) {
      ctx.fillRect(x, roadY + 24, 52, 5);
    }
  }

  _drawCutsceneBike(ctx, x, y, t, moving, headlightOn) {
    const bob = moving ? Math.sin(t * 18) * 1.5 : 0;
    const rot = moving ? t * 14 : 0;

    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(1.15, 1.15);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 48, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    if (headlightOn) {
      const hg = ctx.createLinearGradient(34, -34, 185, -18);
      hg.addColorStop(0, 'rgba(255, 232, 160, 0.45)');
      hg.addColorStop(1, 'rgba(255, 232, 160, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.moveTo(34, -38); ctx.lineTo(185, -56); ctx.lineTo(185, 8); ctx.lineTo(34, -28);
      ctx.closePath();
      ctx.fill();
    }

    // Wheels
    for (const wx of [-30, 32]) {
      ctx.save();
      ctx.translate(wx, -14);
      ctx.rotate(rot);
      ctx.fillStyle = '#1b1815';
      ctx.beginPath(); ctx.arc(0, 0, 15.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b9b2a8'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.fillRect(-10, -1, 20, 2);
      ctx.restore();
    }

    // Tank & body
    ctx.fillStyle = '#a82222';
    ctx.beginPath();
    ctx.moveTo(-6, -34); ctx.quadraticCurveTo(10, -50, 25, -40);
    ctx.lineTo(22, -30); ctx.lineTo(-4, -30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#211f1d';
    ctx.beginPath(); ctx.roundRect(-36, -36, 34, 8, 4); ctx.fill();
    ctx.fillStyle = '#fff5cf';
    ctx.beginPath(); ctx.arc(34, -40, 4.5, 0, Math.PI * 2); ctx.fill();

    // Rider
    ctx.fillStyle = '#4c5742';
    ctx.beginPath(); ctx.roundRect(-22, -66, 19, 30, 7); ctx.fill();
    ctx.fillStyle = '#d9d0c0';
    ctx.beginPath(); ctx.arc(-8, -77, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b43525'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(-8, -77, 9.5, -Math.PI * 0.85, -Math.PI * 0.35); ctx.stroke();
    ctx.fillStyle = '#1f2830';
    ctx.fillRect(-3, -81, 8, 6);

    ctx.restore();
  }

  _drawSpeechBubble(ctx, x, y, text, bg, fg) {
    ctx.save();
    ctx.font = '800 15px "Barlow Condensed", sans-serif';
    const tw = ctx.measureText(text).width;
    const bw = tw + 24;
    const bh = 32;
    ctx.fillStyle = bg;
    ctx.strokeStyle = 'rgba(20, 14, 10, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - bw * 0.5, y - bh, bw, bh, 8);
    ctx.fill();
    ctx.stroke();

    // Pointer triangle
    ctx.beginPath();
    ctx.moveTo(x - 6, y);
    ctx.lineTo(x + 6, y);
    ctx.lineTo(x, y + 9);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y - bh * 0.5 + 1);
    ctx.restore();
  }
}
