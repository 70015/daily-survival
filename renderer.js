/**
 * Realistic 2D Canvas Renderer for Daily Survival: Survive in India.
 * Supports 3 time-of-day mission palettes (Morning, Sunset, Dusk),
 * parallax Indian street scenery, sidewalk pedestrians, procedural weathered
 * asphalt, goal arrival gates, detailed motorcycle + rider, buses, trucks,
 * auto-rickshaws, cars, oncoming bikes, cows, dogs, potholes, broken roads,
 * waterlogging, road construction, barricades, chai pickups, and particles.
 */
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const rad = Math.min(Array.isArray(r) ? r[0] : (r || 0), Math.abs(w) / 2, Math.abs(h) / 2);
    this.moveTo(x + rad, y);
    this.arcTo(x + w, y, x + w, y + h, rad);
    this.arcTo(x + w, y + h, x, y + h, rad);
    this.arcTo(x, y + h, x, y, rad);
    this.arcTo(x, y, x + w, y, rad);
    this.closePath();
    return this;
  };
}

class StreetRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1280;
    this.height = 720;
    this.dpr = 1;

    this.asphaltPattern = null;
    this.asphaltTile = null;
    this._buildTextures();

    this.skyline = this._generateSkyline();
    this.trees = this._generateTrees();
    this.shops = this._generateShops();
    this.clouds = this._generateClouds();
    this.birds = this._generateBirds();
    this.pedestrians = this._generatePedestrians();
    this.stars = this._generateStars();
  }

  resize(width, height, dpr) {
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _buildTextures() {
    const tile = document.createElement('canvas');
    tile.width = 160;
    tile.height = 160;
    const tctx = tile.getContext('2d');

    tctx.fillStyle = '#3b3733';
    tctx.fillRect(0, 0, 160, 160);

    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 950; i++) {
      const x = rand() * 160;
      const y = rand() * 160;
      const s = 1 + rand() * 1.8;
      const shade = rand() > 0.5 ? `rgba(255,244,225,${0.03 + rand() * 0.05})` : `rgba(12,10,8,${0.12 + rand() * 0.16})`;
      tctx.fillStyle = shade;
      tctx.fillRect(x, y, s, s * 0.75);
    }

    for (let i = 0; i < 18; i++) {
      const y = rand() * 160;
      tctx.fillStyle = `rgba(20,17,14,${0.08 + rand() * 0.08})`;
      tctx.fillRect(0, y, 160, 1 + rand() * 1.5);
    }

    this.asphaltTile = tile;
    this.asphaltPattern = this.ctx.createPattern(tile, 'repeat');
  }

  _generateStars() {
    const list = [];
    let s = 9187;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    for (let i = 0; i < 42; i++) {
      list.push({ x: rand(), y: rand() * 0.42, r: 0.7 + rand() * 1.3, p: rand() * 6.28 });
    }
    return list;
  }

  _generateClouds() {
    return [
      { x: 0.12, y: 0.14, w: 180, h: 24, speed: 5 },
      { x: 0.48, y: 0.21, w: 230, h: 20, speed: 3.8 },
      { x: 0.80, y: 0.11, w: 160, h: 22, speed: 6.2 },
      { x: 0.30, y: 0.28, w: 140, h: 14, speed: 4.5 },
    ];
  }

  _generateBirds() {
    return [
      { x: 0.65, y: 0.19, speed: 18, phase: 0 },
      { x: 0.67, y: 0.175, speed: 18, phase: 1.2 },
      { x: 0.69, y: 0.205, speed: 18, phase: 2.1 },
      { x: 0.24, y: 0.13, speed: 14, phase: 0.7 },
      { x: 0.26, y: 0.145, speed: 14, phase: 1.9 },
    ];
  }

  _generateSkyline() {
    const items = [];
    let x = 0;
    const shapes = ['block', 'block', 'apartment', 'watertank', 'temple', 'block', 'dome', 'apartment'];
    let idx = 0;
    while (x < 2400) {
      const w = 68 + ((idx * 37) % 68);
      const h = 62 + ((idx * 53) % 92);
      const kind = shapes[idx % shapes.length];
      items.push({ x, w, h, kind, dishes: (idx % 3) + 1 });
      x += w + 8 + ((idx * 17) % 24);
      idx++;
    }
    return { items, totalWidth: x };
  }

  _generateTrees() {
    const items = [];
    let x = 0;
    let i = 0;
    while (x < 2200) {
      const r = 36 + ((i * 29) % 26);
      items.push({
        x,
        r,
        trunkH: 48 + ((i * 19) % 28),
        kind: i % 5 === 2 ? 'gulmohar' : i % 3 === 0 ? 'banyan' : 'neem',
      });
      x += 170 + ((i * 61) % 130);
      i++;
    }
    return { items, totalWidth: x };
  }

  _generateShops() {
    const catalog = [
      { name: 'SHARMA CHAI', sub: 'TEA & SNACKS', wall: '#d6b68c', awning: '#b8422b', signBg: '#f4e3c1', signFg: '#7c2114', w: 196, h: 122, marigold: true },
      { name: 'MEDICAL STORE', sub: '24 HRS CHEMIST', wall: '#cad8d3', awning: '#1f6a56', signBg: '#1c5d4c', signFg: '#f5f2e8', w: 174, h: 138, cross: true },
      { name: 'AUTO WORKS', sub: 'TYRE • PUNCTURE', wall: '#c7a47b', awning: '#2f5372', signBg: '#f2c146', signFg: '#1f2326', w: 204, h: 112, bicycle: true },
      { name: 'BHARAT BAKERY', sub: 'CAKES & RUSK', wall: '#dfb79c', awning: '#8c3329', signBg: '#4d2219', signFg: '#f9e3bd', w: 184, h: 132 },
      { name: 'KIRANA BAZAR', sub: 'DAILY NEEDS', wall: '#d4c9a8', awning: '#c46a24', signBg: '#274460', signFg: '#fff3d6', w: 190, h: 128, marigold: true },
      { name: 'XEROX & PAN', sub: 'RECHARGE • PRINT', wall: '#c9b8a1', awning: '#386b42', signBg: '#d4482f', signFg: '#fff6e4', w: 162, h: 118 },
      { name: 'APNA DHABA', sub: 'TANDOOR • THALI', wall: '#d99e6e', awning: '#962f26', signBg: '#f6cf59', signFg: '#641b12', w: 214, h: 134, marigold: true, bicycle: true },
      { name: 'MOBILE CARE', sub: 'REPAIR & SIM', wall: '#b8c4c9', awning: '#264b68', signBg: '#1b3850', signFg: '#f7d892', w: 170, h: 142 },
    ];
    const items = [];
    let x = 0;
    let i = 0;
    while (x < 2400) {
      const def = catalog[i % catalog.length];
      items.push({
        ...def,
        x,
        gap: 10 + ((i * 23) % 16),
        upperFloor: i % 2 === 0,
        shutterOpen: i % 6 !== 4,
      });
      x += def.w + 10 + ((i * 23) % 16);
      i++;
    }
    return { items, totalWidth: x };
  }

  _generatePedestrians() {
    const colors = ['#c44f3a', '#3c6e8f', '#d99c38', '#4d7a56', '#7a4d62'];
    const list = [];
    for (let i = 0; i < 6; i++) {
      list.push({
        offset: i * 380 + (i % 2) * 90,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 14 + (i % 3) * 6,
        shirt: colors[i % colors.length],
        phase: i * 1.3,
      });
    }
    return list;
  }

  _getThemePalette(theme) {
    if (theme === 'morning') {
      return {
        skyStops: ['#4b86b4', '#8fb6cf', '#e8ccb0', '#f7e0be'],
        sunColor: '#fff8de',
        sunYRatio: 0.30,
        haze: 'rgba(246, 224, 188, 0.30)',
        buildingTint: '#a69487',
        ambientOverlay: null,
        lampGlow: 0.14,
        headlightAlpha: 0.22,
        isDark: false,
      };
    }
    if (theme === 'dusk') {
      return {
        skyStops: ['#1b233a', '#3d3c5c', '#995346', '#d87d45'],
        sunColor: '#ffd296',
        sunYRatio: 0.62,
        haze: 'rgba(186, 102, 68, 0.24)',
        buildingTint: '#594e5a',
        ambientOverlay: 'rgba(18, 20, 42, 0.24)',
        lampGlow: 0.78,
        headlightAlpha: 0.56,
        isDark: true,
      };
    }
    // default 'sunset' (golden hour)
    return {
      skyStops: ['#4f7396', '#959ba0', '#e2b684', '#f4d3a4'],
      sunColor: '#fff3cf',
      sunYRatio: 0.42,
      haze: 'rgba(242, 206, 158, 0.34)',
      buildingTint: '#9e897b',
      ambientOverlay: null,
      lampGlow: 0.32,
      headlightAlpha: 0.34,
      isDark: false,
    };
  }

  getLayout() {
    const h = this.height;
    const roadTop = Math.round(h * 0.61);
    const roadBottom = Math.round(h * 0.93);
    const roadHeight = roadBottom - roadTop;
    const lane0Y = Math.round(roadTop + roadHeight * 0.36);
    const lane1Y = Math.round(roadTop + roadHeight * 0.77);
    return {
      roadTop,
      roadBottom,
      roadHeight,
      horizonY: roadTop - 18,
      curbY: roadTop - 10,
      sidewalkTop: roadTop - 32,
      laneYs: [lane0Y, lane1Y],
      laneScales: [0.90, 1.03],
    };
  }

  render(state) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const layout = this.getLayout();
    const palette = this._getThemePalette(state.theme || 'sunset');

    ctx.save();
    if (state.shake > 0.2) {
      const sx = (Math.random() - 0.5) * state.shake * 2;
      const sy = (Math.random() - 0.5) * state.shake * 1.4;
      ctx.translate(sx, sy);
    }

    this._drawSky(ctx, w, layout, state.time, state.scroll, palette);
    this._drawSkyline(ctx, w, layout, state.scroll, palette);
    this._drawMetroAndTrees(ctx, w, layout, state.scroll, palette);
    this._drawShopfronts(ctx, w, layout, state.scroll, state.time, palette);
    this._drawSidewalkAndCurb(ctx, w, layout, state.scroll, state.time, palette);
    this._drawPolesAndWires(ctx, w, layout, state.scroll, palette);
    this._drawRoad(ctx, w, h, layout, state.scroll, palette);

    // Draw approaching destination arch when near mission completion
    if (state.goalArchX !== null && state.goalArchX < w + 260) {
      this._drawGoalArch(ctx, state.goalArchX, layout, state.goalLabel || 'OFFICE', state.time, palette);
    }

    const renderables = [];
    for (const obs of state.obstacles) {
      renderables.push({ y: obs.y, kind: 'obstacle', data: obs });
    }
    for (const p of state.pickups) {
      renderables.push({ y: p.y, kind: 'pickup', data: p });
    }
    renderables.push({ y: state.player.y, kind: 'player', data: state.player });

    renderables.sort((a, b) => a.y - b.y);

    for (const item of renderables) {
      if (item.kind === 'obstacle') {
        this._drawObstacle(ctx, item.data, layout, state.time, palette);
      } else if (item.kind === 'pickup') {
        this._drawPickup(ctx, item.data, state.time);
      } else {
        this._drawPlayer(ctx, item.data, state.time, state.speedPx, palette);
      }
    }

    this._drawParticles(ctx, state.particles);
    this._drawFloatingTexts(ctx, state.floatingTexts);
    this._drawAtmosphere(ctx, w, h, state.speedPx, state.time, state.damageFlash, state.hitFlash, palette, state.health, state.mode);

    ctx.restore();
  }

  _drawSky(ctx, w, layout, time, scroll, palette) {
    const skyH = layout.roadTop;
    const grad = ctx.createLinearGradient(0, 0, 0, skyH);
    grad.addColorStop(0, palette.skyStops[0]);
    grad.addColorStop(0.38, palette.skyStops[1]);
    grad.addColorStop(0.72, palette.skyStops[2]);
    grad.addColorStop(1, palette.skyStops[3]);
    ctx.fillStyle = grad;
    ctx.fillRect(-20, -20, w + 40, skyH + 30);

    // Subtle twinkling stars at dusk
    if (palette.isDark) {
      for (const st of this.stars) {
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 2 + st.p));
        ctx.fillStyle = `rgba(255, 245, 220, ${tw * 0.7})`;
        ctx.beginPath();
        ctx.arc(st.x * w, st.y * skyH, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const sunX = w * 0.74;
    const sunY = skyH * palette.sunYRatio;
    const glow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, Math.min(w, skyH) * 0.62);
    glow.addColorStop(0, 'rgba(255, 244, 210, 0.90)');
    glow.addColorStop(0.16, palette.isDark ? 'rgba(245, 130, 62, 0.48)' : 'rgba(255, 219, 152, 0.54)');
    glow.addColorStop(0.48, palette.isDark ? 'rgba(210, 90, 48, 0.14)' : 'rgba(245, 174, 96, 0.16)');
    glow.addColorStop(1, 'rgba(245, 174, 96, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, skyH);

    ctx.fillStyle = palette.sunColor;
    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.max(20, skyH * 0.068), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.isDark ? 'rgba(235, 175, 145, 0.18)' : 'rgba(255, 240, 216, 0.34)';
    for (const c of this.clouds) {
      const cx = ((c.x * w - scroll * 0.02 - time * c.speed) % (w + c.w * 2) + (w + c.w * 2)) % (w + c.w * 2) - c.w;
      const cy = c.y * skyH;
      ctx.beginPath();
      ctx.ellipse(cx, cy, c.w * 0.5, c.h * 0.45, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + c.w * 0.24, cy - c.h * 0.18, c.w * 0.28, c.h * 0.38, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - c.w * 0.26, cy + c.h * 0.1, c.w * 0.26, c.h * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = palette.isDark ? 'rgba(30, 22, 26, 0.5)' : 'rgba(65, 48, 36, 0.45)';
    ctx.lineWidth = 1.4;
    for (const b of this.birds) {
      const bx = ((b.x * w - time * b.speed) % (w + 120) + (w + 120)) % (w + 120) - 60;
      const by = b.y * skyH + Math.sin(time * 2.2 + b.phase) * 3;
      const flap = Math.sin(time * 7 + b.phase) * 3.5;
      ctx.beginPath();
      ctx.moveTo(bx - 6, by + flap);
      ctx.quadraticCurveTo(bx - 2, by - 2, bx, by);
      ctx.quadraticCurveTo(bx + 2, by - 2, bx + 6, by + flap);
      ctx.stroke();
    }
  }

  _drawSkyline(ctx, w, layout, scroll, palette) {
    const base = layout.sidewalkTop + 4;
    const total = this.skyline.totalWidth;
    const offset = (scroll * 0.08) % total;
    const scaleY = Math.max(0.65, Math.min(1.25, layout.roadTop / 360));

    for (let rep = -1; rep <= Math.ceil(w / total) + 1; rep++) {
      for (const b of this.skyline.items) {
        const bx = b.x - offset + rep * total;
        if (bx + b.w < -20 || bx > w + 20) continue;
        const bh = b.h * scaleY;

        ctx.fillStyle = palette.buildingTint;
        ctx.fillRect(bx, base - bh, b.w, bh);

        ctx.fillStyle = palette.isDark ? 'rgba(255, 160, 100, 0.08)' : 'rgba(255, 224, 178, 0.16)';
        ctx.fillRect(bx + b.w - 6, base - bh, 6, bh);

        if (b.kind === 'watertank') {
          ctx.fillStyle = palette.isDark ? '#423945' : '#8b7769';
          ctx.fillRect(bx + 12, base - bh - 12 * scaleY, 16, 12 * scaleY);
          ctx.fillRect(bx + b.w - 26, base - bh - 18 * scaleY, 14, 18 * scaleY);
        } else if (b.kind === 'temple') {
          ctx.fillStyle = palette.isDark ? '#544149' : '#a07f66';
          ctx.beginPath();
          ctx.moveTo(bx + b.w * 0.25, base - bh);
          ctx.quadraticCurveTo(bx + b.w * 0.5, base - bh - 44 * scaleY, bx + b.w * 0.75, base - bh);
          ctx.closePath();
          ctx.fill();
          ctx.fillRect(bx + b.w * 0.49, base - bh - 48 * scaleY, 2, 12 * scaleY);
        } else if (b.kind === 'dome') {
          ctx.fillStyle = palette.isDark ? '#4f4048' : '#9b8373';
          ctx.beginPath();
          ctx.arc(bx + b.w * 0.5, base - bh, b.w * 0.22, Math.PI, 0);
          ctx.fill();
        }

        ctx.fillStyle = palette.isDark ? 'rgba(255, 210, 120, 0.45)' : 'rgba(242, 212, 166, 0.2)';
        const rows = Math.floor(bh / (18 * scaleY));
        const cols = Math.max(2, Math.floor((b.w - 14) / 14));
        for (let r = 0; r < rows - 1; r++) {
          for (let c = 0; c < cols; c++) {
            if ((r + c + b.dishes) % 3 === 0) continue;
            ctx.fillRect(bx + 8 + c * 14, base - bh + 10 + r * 16 * scaleY, 7, 8 * scaleY);
          }
        }
      }
    }

    const haze = ctx.createLinearGradient(0, base - 120 * scaleY, 0, base);
    haze.addColorStop(0, 'rgba(242, 206, 158, 0)');
    haze.addColorStop(1, palette.haze);
    ctx.fillStyle = haze;
    ctx.fillRect(0, base - 120 * scaleY, w, 120 * scaleY);
  }

  _drawMetroAndTrees(ctx, w, layout, scroll, palette) {
    const base = layout.sidewalkTop + 4;
    const scaleY = Math.max(0.65, Math.min(1.18, layout.roadTop / 360));

    const viaductY = base - 118 * scaleY;
    const pillarGap = 240;
    const pOffset = (scroll * 0.22) % pillarGap;

    ctx.fillStyle = palette.isDark ? '#4a4650' : '#8b8075';
    ctx.fillRect(0, viaductY, w, 14 * scaleY);
    ctx.fillStyle = palette.isDark ? '#696268' : '#a39686';
    ctx.fillRect(0, viaductY, w, 3.5);
    ctx.fillStyle = palette.isDark ? '#322f38' : '#6c6258';
    ctx.fillRect(0, viaductY + 11 * scaleY, w, 3 * scaleY);

    for (let x = -pOffset - 40; x < w + 80; x += pillarGap) {
      ctx.fillStyle = palette.isDark ? '#45414b' : '#84786c';
      ctx.fillRect(x, viaductY + 12 * scaleY, 16, base - viaductY);
      ctx.beginPath();
      ctx.moveTo(x - 14, viaductY + 12 * scaleY);
      ctx.lineTo(x + 30, viaductY + 12 * scaleY);
      ctx.lineTo(x + 18, viaductY + 28 * scaleY);
      ctx.lineTo(x - 2, viaductY + 28 * scaleY);
      ctx.closePath();
      ctx.fill();
    }

    const total = this.trees.totalWidth;
    const tOffset = (scroll * 0.38) % total;
    for (let rep = -1; rep <= Math.ceil(w / total) + 1; rep++) {
      for (const t of this.trees.items) {
        const tx = t.x - tOffset + rep * total;
        if (tx < -120 || tx > w + 120) continue;

        const r = t.r * scaleY;
        const th = t.trunkH * scaleY;

        ctx.fillStyle = palette.isDark ? '#382c26' : '#5c4636';
        ctx.fillRect(tx - 5, base - th - r * 0.2, 10, th + r * 0.2);

        const dark = palette.isDark ? '#273126' : t.kind === 'gulmohar' ? '#614228' : '#3d5232';
        const mid = palette.isDark ? '#364430' : t.kind === 'gulmohar' ? '#b8492a' : '#4f6a3c';
        const light = palette.isDark ? '#545b3e' : t.kind === 'gulmohar' ? '#d96935' : '#6d874d';

        ctx.fillStyle = dark;
        ctx.beginPath();
        ctx.arc(tx, base - th - r * 0.55, r * 0.92, 0, Math.PI * 2);
        ctx.arc(tx - r * 0.6, base - th - r * 0.3, r * 0.68, 0, Math.PI * 2);
        ctx.arc(tx + r * 0.65, base - th - r * 0.28, r * 0.72, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = mid;
        ctx.beginPath();
        ctx.arc(tx - r * 0.15, base - th - r * 0.72, r * 0.72, 0, Math.PI * 2);
        ctx.arc(tx + r * 0.42, base - th - r * 0.52, r * 0.54, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = light;
        ctx.beginPath();
        ctx.arc(tx + r * 0.25, base - th - r * 0.9, r * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawShopfronts(ctx, w, layout, scroll, time, palette) {
    const base = layout.sidewalkTop + 4;
    const total = this.shops.totalWidth;
    const offset = (scroll * 0.68) % total;
    const s = Math.max(0.68, Math.min(1.08, layout.roadTop / 365));

    for (let rep = -1; rep <= Math.ceil(w / total) + 1; rep++) {
      for (const sh of this.shops.items) {
        const sw = sh.w * s;
        const shH = sh.h * s;
        const x = sh.x - offset + rep * total;
        if (x + sw < -40 || x > w + 40) continue;

        const top = base - shH;

        if (sh.upperFloor) {
          const uh = 56 * s;
          ctx.fillStyle = this._shadeColor(sh.wall, palette.isDark ? -48 : -12);
          ctx.fillRect(x + 2, top - uh, sw - 4, uh + 2);
          ctx.fillStyle = this._shadeColor(sh.wall, palette.isDark ? -58 : -28);
          ctx.fillRect(x, top - uh - 6 * s, sw, 7 * s);
          ctx.fillStyle = '#3b332d';
          const winW = 24 * s;
          const winH = 26 * s;
          ctx.fillRect(x + sw * 0.22, top - uh + 14 * s, winW, winH);
          ctx.fillRect(x + sw * 0.62, top - uh + 14 * s, winW, winH);
          ctx.fillStyle = palette.isDark ? 'rgba(255, 206, 108, 0.72)' : 'rgba(244, 198, 120, 0.25)';
          ctx.fillRect(x + sw * 0.22 + 3, top - uh + 17 * s, winW - 6, winH - 6);
          if (palette.isDark) {
            ctx.fillRect(x + sw * 0.62 + 3, top - uh + 17 * s, winW - 6, winH - 6);
          }
          ctx.fillStyle = palette.isDark ? '#8b8783' : '#d3cec4';
          ctx.fillRect(x + sw * 0.45, top - uh + 24 * s, 16 * s, 11 * s);
          ctx.fillStyle = '#55524d';
          ctx.beginPath();
          ctx.arc(x + sw * 0.45 + 6 * s, top - uh + 29.5 * s, 3.5 * s, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = palette.isDark ? this._shadeColor(sh.wall, -40) : sh.wall;
        ctx.fillRect(x, top, sw, shH);

        const grime = ctx.createLinearGradient(0, base - 24 * s, 0, base);
        grime.addColorStop(0, 'rgba(62, 46, 32, 0)');
        grime.addColorStop(1, 'rgba(62, 46, 32, 0.34)');
        ctx.fillStyle = grime;
        ctx.fillRect(x, base - 24 * s, sw, 24 * s);

        ctx.fillStyle = 'rgba(30, 20, 14, 0.16)';
        ctx.fillRect(x + sw - 5, top, 5, shH);

        const signH = 29 * s;
        const signY = top + 10 * s;
        ctx.fillStyle = sh.signBg;
        ctx.fillRect(x + 8 * s, signY, sw - 16 * s, signH);
        ctx.strokeStyle = 'rgba(20, 14, 10, 0.32)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 8 * s, signY, sw - 16 * s, signH);

        ctx.fillStyle = sh.signFg;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `800 ${Math.round(13.5 * s)}px "Barlow Condensed", sans-serif`;
        ctx.fillText(sh.name, x + sw * 0.5, signY + signH * 0.38);
        ctx.font = `600 ${Math.round(7.5 * s)}px "Outfit", sans-serif`;
        ctx.globalAlpha = 0.85;
        ctx.fillText(sh.sub, x + sw * 0.5, signY + signH * 0.78);
        ctx.globalAlpha = 1;

        if (sh.cross) {
          ctx.fillStyle = '#c83328';
          ctx.fillRect(x + 17 * s, signY + 9 * s, 4 * s, 12 * s);
          ctx.fillRect(x + 13 * s, signY + 13 * s, 12 * s, 4 * s);
        }

        const awnY = signY + signH + 3 * s;
        const awnH = 18 * s;
        ctx.fillStyle = palette.isDark ? this._shadeColor(sh.awning, -28) : sh.awning;
        ctx.beginPath();
        ctx.moveTo(x + 4 * s, awnY);
        ctx.lineTo(x + sw - 4 * s, awnY);
        ctx.lineTo(x + sw + 2 * s, awnY + awnH);
        ctx.lineTo(x - 2 * s, awnY + awnH);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 244, 222, 0.14)';
        for (let sx = x + 12 * s; sx < x + sw - 10 * s; sx += 18 * s) {
          ctx.fillRect(sx, awnY, 6 * s, awnH);
        }
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(x - 2 * s, awnY + awnH - 3, sw + 4 * s, 3);

        const doorX = x + 16 * s;
        const doorW = sw - 32 * s;
        const doorY = awnY + awnH;
        const doorH = base - doorY;
        if (sh.shutterOpen) {
          ctx.fillStyle = '#261f18';
          ctx.fillRect(doorX, doorY, doorW, doorH);
          const bg = ctx.createRadialGradient(
            doorX + doorW * 0.5,
            doorY + 10 * s,
            2,
            doorX + doorW * 0.5,
            doorY + 18 * s,
            doorW * 0.72
          );
          bg.addColorStop(0, palette.isDark ? 'rgba(255, 214, 120, 0.85)' : 'rgba(255, 212, 130, 0.45)');
          bg.addColorStop(1, 'rgba(255, 190, 90, 0)');
          ctx.fillStyle = bg;
          ctx.fillRect(doorX, doorY, doorW, doorH);

          ctx.fillStyle = '#6b4f38';
          ctx.fillRect(doorX + 6 * s, base - 22 * s, doorW - 12 * s, 22 * s);
          ctx.fillStyle = '#8b6a4e';
          ctx.fillRect(doorX + 4 * s, base - 24 * s, doorW - 8 * s, 4 * s);
        } else {
          ctx.fillStyle = palette.isDark ? '#4a4e52' : '#6b6f70';
          ctx.fillRect(doorX, doorY, doorW, doorH);
          ctx.strokeStyle = 'rgba(20, 22, 24, 0.4)';
          ctx.lineWidth = 1;
          for (let ly = doorY + 6; ly < base; ly += 6 * s) {
            ctx.beginPath();
            ctx.moveTo(doorX, ly);
            ctx.lineTo(doorX + doorW, ly);
            ctx.stroke();
          }
        }

        if (sh.marigold) {
          ctx.strokeStyle = '#e88b1e';
          ctx.lineWidth = 3 * s;
          ctx.beginPath();
          const swy = Math.sin(time * 1.8 + sh.x) * 1.5;
          ctx.moveTo(x + 8 * s, awnY + awnH + 2);
          ctx.quadraticCurveTo(x + sw * 0.5, awnY + awnH + 14 * s + swy, x + sw - 8 * s, awnY + awnH + 2);
          ctx.stroke();
          ctx.fillStyle = '#f5bc2e';
          for (let g = 0; g < 6; g++) {
            const t = (g + 0.5) / 6;
            const gx = x + 8 * s + t * (sw - 16 * s);
            const gy = awnY + awnH + 2 + Math.sin(t * Math.PI) * (12 * s + swy);
            ctx.beginPath();
            ctx.arc(gx, gy, 2.3 * s, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Parked bicycle prop near select shops
        if (sh.bicycle) {
          const bx = x + sw - 28 * s;
          const by = base - 2;
          ctx.strokeStyle = '#2d2b29';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(bx - 10 * s, by - 6 * s, 6 * s, 0, Math.PI * 2);
          ctx.arc(bx + 10 * s, by - 6 * s, 6 * s, 0, Math.PI * 2);
          ctx.moveTo(bx - 10 * s, by - 6 * s);
          ctx.lineTo(bx - 2 * s, by - 14 * s);
          ctx.lineTo(bx + 7 * s, by - 14 * s);
          ctx.lineTo(bx + 10 * s, by - 6 * s);
          ctx.stroke();
        }
      }
    }
    ctx.textAlign = 'left';
  }

  _drawSidewalkAndCurb(ctx, w, layout, scroll, time, palette) {
    ctx.fillStyle = palette.isDark ? '#695f55' : '#a2927d';
    ctx.fillRect(0, layout.sidewalkTop, w, layout.curbY - layout.sidewalkTop);

    const slabW = 54;
    const sOff = (scroll * 0.92) % slabW;
    ctx.strokeStyle = 'rgba(58, 46, 36, 0.25)';
    ctx.lineWidth = 1;
    for (let x = -sOff; x < w + slabW; x += slabW) {
      ctx.beginPath();
      ctx.moveTo(x, layout.sidewalkTop);
      ctx.lineTo(x - 8, layout.curbY);
      ctx.stroke();
    }

    // Strolling sidewalk pedestrians for living street feel
    const span = 2280;
    for (const ped of this.pedestrians) {
      const px = ((ped.offset + time * ped.speed * ped.dir - scroll * 0.92) % span + span) % span - 100;
      if (px < -30 || px > w + 30) continue;
      const py = layout.curbY - 3;
      const stride = Math.sin(time * 5.2 + ped.phase) * 3.5;

      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(px, py + 1, 7, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Legs
      ctx.strokeStyle = '#2d3038';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px - 1, py - 12);
      ctx.lineTo(px - 1 + stride, py);
      ctx.moveTo(px + 1, py - 12);
      ctx.lineTo(px + 1 - stride, py);
      ctx.stroke();
      // Torso
      ctx.fillStyle = ped.shirt;
      ctx.beginPath();
      ctx.roundRect(px - 5, py - 24, 10, 14, 3);
      ctx.fill();
      // Head
      ctx.fillStyle = '#a67a58';
      ctx.beginPath();
      ctx.arc(px, py - 28, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Painted yellow-and-black Indian curb stones
    const blockW = 46;
    const cOff = scroll % (blockW * 2);
    const curbH = layout.roadTop - layout.curbY;
    for (let x = -cOff - blockW; x < w + blockW * 2; x += blockW) {
      const idx = Math.round((x + cOff) / blockW);
      ctx.fillStyle = Math.abs(idx) % 2 === 0 ? '#d8a62a' : '#2e2925';
      ctx.fillRect(x, layout.curbY, blockW, curbH);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(x, layout.curbY, blockW, 2);
    }

    const mileGap = 760;
    const mOff = scroll % mileGap;
    for (let x = -mOff + 220; x < w + 80; x += mileGap) {
      const my = layout.curbY + 2;
      ctx.fillStyle = '#ebe4d6';
      ctx.fillRect(x, my - 24, 24, 22);
      ctx.fillStyle = '#d98f22';
      ctx.fillRect(x, my - 24, 24, 8);
      ctx.fillStyle = '#2d2620';
      ctx.font = '700 8px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NH', x + 12, my - 17);
      ctx.fillText('48', x + 12, my - 8);
    }
    ctx.textAlign = 'left';
  }

  _drawPolesAndWires(ctx, w, layout, scroll, palette) {
    const gap = 310;
    const offset = (scroll * 0.85) % gap;
    const base = layout.sidewalkTop + 12;
    const topY = Math.max(24, layout.sidewalkTop - 165);

    ctx.strokeStyle = palette.isDark ? 'rgba(18, 16, 20, 0.72)' : 'rgba(26, 22, 18, 0.62)';
    ctx.lineWidth = 1.3;
    for (let x = -offset - gap; x < w + gap; x += gap) {
      for (let wIdx = 0; wIdx < 3; wIdx++) {
        const sag = 18 + wIdx * 10;
        const yOff = wIdx * 7;
        ctx.beginPath();
        ctx.moveTo(x, topY + yOff);
        ctx.quadraticCurveTo(x + gap * 0.5, topY + yOff + sag, x + gap, topY + yOff);
        ctx.stroke();
      }
    }

    for (let x = -offset - gap; x < w + gap; x += gap) {
      if (x < -80 || x > w + 80) continue;
      ctx.fillStyle = palette.isDark ? '#54504c' : '#756f68';
      ctx.fillRect(x - 4, topY - 4, 8, base - topY + 4);
      ctx.fillStyle = palette.isDark ? '#706a64' : '#999085';
      ctx.fillRect(x - 4, topY - 4, 2.5, base - topY + 4);

      ctx.fillStyle = '#4e4943';
      ctx.fillRect(x - 16, topY + 4, 32, 4);

      ctx.strokeStyle = '#57514a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, topY + 18);
      ctx.quadraticCurveTo(x + 12, topY - 6, x + 32, topY + 2);
      ctx.stroke();

      ctx.fillStyle = '#3a352f';
      ctx.fillRect(x + 26, topY, 13, 5);
      ctx.fillStyle = `rgba(255, 226, 152, ${Math.min(1, palette.lampGlow + 0.35)})`;
      ctx.fillRect(x + 28, topY + 4, 9, 2.5);

      // Warm sodium streetlamp pool falling onto asphalt at dusk/sunset
      if (palette.lampGlow > 0.28) {
        const cone = ctx.createLinearGradient(x + 32, topY + 6, x + 32, layout.roadTop + 85);
        cone.addColorStop(0, `rgba(255, 212, 128, ${palette.lampGlow * 0.38})`);
        cone.addColorStop(1, 'rgba(255, 200, 110, 0)');
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(x + 26, topY + 6);
        ctx.lineTo(x + 38, topY + 6);
        ctx.lineTo(x + 108, layout.roadTop + 85);
        ctx.lineTo(x - 42, layout.roadTop + 85);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  _drawRoad(ctx, w, h, layout, scroll, palette) {
    ctx.save();
    if (this.asphaltPattern) {
      const tx = -(scroll % 160);
      ctx.translate(tx, layout.roadTop);
      ctx.fillStyle = this.asphaltPattern;
      ctx.fillRect(-tx, 0, w + 160, layout.roadHeight);
    } else {
      ctx.fillStyle = '#3b3733';
      ctx.fillRect(0, layout.roadTop, w, layout.roadHeight);
    }
    ctx.restore();

    const rg = ctx.createLinearGradient(0, layout.roadTop, 0, layout.roadBottom);
    rg.addColorStop(0, palette.isDark ? 'rgba(8, 10, 18, 0.50)' : 'rgba(18, 14, 10, 0.34)');
    rg.addColorStop(0.18, 'rgba(248, 210, 152, 0.05)');
    rg.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
    rg.addColorStop(0.88, 'rgba(248, 210, 152, 0.06)');
    rg.addColorStop(1, palette.isDark ? 'rgba(8, 10, 18, 0.55)' : 'rgba(18, 14, 10, 0.42)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, layout.roadTop, w, layout.roadHeight);

    ctx.fillStyle = 'rgba(220, 206, 178, 0.32)';
    ctx.fillRect(0, layout.roadTop + 4, w, 3);

    const midY = layout.roadTop + layout.roadHeight * 0.52;
    const dashLen = 58;
    const gapLen = 52;
    const stride = dashLen + gapLen;
    const dOff = scroll % stride;
    ctx.fillStyle = 'rgba(236, 224, 194, 0.62)';
    for (let x = -dOff - dashLen; x < w + stride; x += stride) {
      ctx.fillRect(x, midY - 2.5, dashLen, 5);
    }

    ctx.fillStyle = 'rgba(220, 206, 178, 0.38)';
    ctx.fillRect(0, layout.roadBottom - 7, w, 3);

    const dirtGrad = ctx.createLinearGradient(0, layout.roadBottom, 0, h);
    dirtGrad.addColorStop(0, palette.isDark ? '#42352b' : '#6a553f');
    dirtGrad.addColorStop(0.3, palette.isDark ? '#30251e' : '#52402e');
    dirtGrad.addColorStop(1, palette.isDark ? '#1c1512' : '#31251b');
    ctx.fillStyle = dirtGrad;
    ctx.fillRect(0, layout.roadBottom, w, h - layout.roadBottom + 20);

    const gStride = 90;
    const gOff = scroll % gStride;
    ctx.fillStyle = 'rgba(210, 184, 145, 0.28)';
    for (let x = -gOff; x < w + gStride; x += gStride) {
      ctx.fillRect(x + 12, layout.roadBottom + 8, 6, 3);
      ctx.fillRect(x + 52, layout.roadBottom + 16, 4, 2.5);
    }
  }

  _drawGoalArch(ctx, x, layout, label, time, palette) {
    const topY = layout.roadTop - 135;
    const bottomY = layout.roadBottom + 4;
    const isHosp = label.includes('HOSPITAL');
    const isHome = label.includes('HOME');
    const accent = isHosp ? '#2f8ae0' : isHome ? '#e68a2e' : '#2f8f66';

    ctx.save();
    // Pillars
    ctx.fillStyle = '#e8dfd0';
    ctx.fillRect(x - 10, topY, 18, layout.roadTop - topY + 6);
    ctx.fillStyle = accent;
    ctx.fillRect(x - 10, topY + 26, 18, 12);

    // Checkered finish strip painted on asphalt
    for (let row = 0; row < 2; row++) {
      for (let y = layout.roadTop + 8; y < layout.roadBottom - 10; y += 16) {
        const alt = ((Math.round((y - layout.roadTop) / 16) + row) % 2) === 0;
        ctx.fillStyle = alt ? 'rgba(255,248,232,0.75)' : 'rgba(28,24,20,0.75)';
        ctx.fillRect(x - 14 + row * 12, y, 12, 16);
      }
    }

    // Overhead banner sign
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(x - 86, topY - 26, 172, 42, 8);
    ctx.fill();
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle beacon pulse
    const pulse = 0.5 + 0.5 * Math.sin(time * 8);
    ctx.fillStyle = `rgba(255, 244, 196, ${0.4 + pulse * 0.6})`;
    ctx.beginPath();
    ctx.arc(x - 68, topY - 5, 5, 0, Math.PI * 2);
    ctx.arc(x + 68, topY - 5, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff8ea';
    ctx.font = '800 18px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, topY - 5);

    // Near ground marker shadow
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x - 10, bottomY - 4, 20, 6);
    ctx.restore();
  }

  _drawObstacle(ctx, obs, layout, time, palette) {
    const scale = layout.laneScales[obs.lane] || 1;
    ctx.save();
    ctx.translate(obs.x, obs.y);
    ctx.scale(scale, scale);

    switch (obs.type) {
      case 'pothole': this._drawPothole(ctx, obs); break;
      case 'broken': this._drawBrokenRoad(ctx, obs); break;
      case 'waterlog': this._drawWaterlog(ctx, obs, time); break;
      case 'construction': this._drawConstruction(ctx, obs, time); break;
      case 'barricade': this._drawBarricade(ctx, obs); break;
      case 'cow': this._drawCow(ctx, obs, time); break;
      case 'dog': this._drawDog(ctx, obs, time); break;
      case 'bike': this._drawOncomingBike(ctx, obs, time, palette); break;
      case 'car': this._drawCar(ctx, obs, time, palette); break;
      case 'auto': this._drawAuto(ctx, obs, time, palette); break;
      case 'truck': this._drawTruck(ctx, obs, time, palette); break;
      case 'bus': this._drawBus(ctx, obs, time, palette); break;
    }

    ctx.restore();
  }

  _drawPothole(ctx, obs) {
    const w = obs.w;
    const h = 24;
    ctx.fillStyle = '#25211d';
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.56, h * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5a4a38';
    ctx.beginPath();
    ctx.ellipse(0, 1, w * 0.48, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const water = ctx.createLinearGradient(-w * 0.3, -h * 0.3, w * 0.3, h * 0.3);
    water.addColorStop(0, '#4f5d66');
    water.addColorStop(0.55, '#6a5b46');
    water.addColorStop(1, '#33291e');
    ctx.fillStyle = water;
    ctx.beginPath();
    ctx.ellipse(0, 2, w * 0.4, h * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 224, 168, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-w * 0.1, -1, w * 0.18, h * 0.12, -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7e7060';
    ctx.fillRect(-w * 0.55, -8, 5, 3);
    ctx.fillRect(w * 0.42, 8, 6, 3);
    ctx.fillRect(-w * 0.22, 12, 4, 3);
  }

  _drawBrokenRoad(ctx, obs) {
    const w = obs.w;
    ctx.fillStyle = '#241d16';
    ctx.beginPath();
    ctx.moveTo(-w * 0.52, -4);
    ctx.lineTo(-w * 0.38, -17);
    ctx.lineTo(w * 0.4, -15);
    ctx.lineTo(w * 0.52, 2);
    ctx.lineTo(w * 0.42, 16);
    ctx.lineTo(-w * 0.44, 15);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#8b623c';
    ctx.beginPath();
    ctx.ellipse(0, 1, w * 0.42, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#9c3e2b';
    ctx.fillRect(-w * 0.26, -6, 12, 7);
    ctx.fillRect(w * 0.08, -2, 14, 7);
    ctx.fillStyle = '#6f6960';
    ctx.fillRect(-w * 0.08, 3, 16, 6);
    ctx.fillRect(w * 0.24, -7, 10, 6);

    this._drawCone(ctx, -w * 0.36, -2, 1);
    this._drawCone(ctx, w * 0.36, -2, 0.8);
  }

  _drawWaterlog(ctx, obs, time) {
    const w = obs.w;
    const h = 29;
    // Wide muddy monsoon flood pool
    const grad = ctx.createLinearGradient(-w * 0.5, -h * 0.5, w * 0.5, h * 0.5);
    grad.addColorStop(0, 'rgba(62, 92, 108, 0.88)');
    grad.addColorStop(0.5, 'rgba(84, 108, 118, 0.90)');
    grad.addColorStop(1, 'rgba(54, 74, 86, 0.88)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 2, w * 0.52, h * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rim foam & murky edge
    ctx.strokeStyle = 'rgba(182, 210, 224, 0.32)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Animated ripples
    const rPhase = (time * 1.8 + obs.phase) % 1;
    ctx.strokeStyle = `rgba(220, 240, 250, ${(1 - rPhase) * 0.45})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-18, 1, 10 + rPhase * 24, 4 + rPhase * 7, 0, 0, Math.PI * 2);
    ctx.stroke();

    const rPhase2 = (time * 1.4 + obs.phase + 0.5) % 1;
    ctx.strokeStyle = `rgba(255, 224, 175, ${(1 - rPhase2) * 0.38})`;
    ctx.beginPath();
    ctx.ellipse(22, 4, 8 + rPhase2 * 22, 3 + rPhase2 * 6, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Sky reflection glint
    ctx.fillStyle = 'rgba(255, 232, 188, 0.22)';
    ctx.beginPath();
    ctx.ellipse(-w * 0.14, -4, w * 0.22, 4.5, -0.05, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawConstruction(ctx, obs, time) {
    const w = obs.w;
    // Excavated dirt pile
    ctx.fillStyle = '#6f5133';
    ctx.beginPath();
    ctx.ellipse(12, 4, w * 0.38, 14, 0, Math.PI, 0);
    ctx.ellipse(12, 4, w * 0.38, 7, 0, 0, Math.PI);
    ctx.fill();

    // Shadow under barrier
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 6, w * 0.48, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Orange-white striped A-frame barrier
    ctx.strokeStyle = '#3c3834';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-36, 5);
    ctx.lineTo(-28, -36);
    ctx.moveTo(36, 5);
    ctx.lineTo(28, -36);
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.rect(-42, -38, 84, 16);
    ctx.clip();
    ctx.fillStyle = '#e86122';
    ctx.fillRect(-42, -38, 84, 16);
    ctx.fillStyle = '#f9f2e4';
    for (let sx = -52; sx < 52; sx += 18) {
      ctx.beginPath();
      ctx.moveTo(sx, -38);
      ctx.lineTo(sx + 8, -38);
      ctx.lineTo(sx + 1, -22);
      ctx.lineTo(sx - 7, -22);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = '#241e18';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-42, -38, 84, 16);

    // Blinking amber beacon lamp on top
    const on = Math.sin(time * 9 + obs.phase) > 0;
    ctx.fillStyle = '#332f2b';
    ctx.fillRect(-5, -46, 10, 8);
    ctx.fillStyle = on ? '#ffc645' : '#8a5912';
    ctx.beginPath();
    ctx.arc(0, -49, 5.5, 0, Math.PI * 2);
    ctx.fill();
    if (on) {
      const g = ctx.createRadialGradient(0, -49, 2, 0, -49, 22);
      g.addColorStop(0, 'rgba(255, 198, 68, 0.65)');
      g.addColorStop(1, 'rgba(255, 165, 32, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -49, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    this._drawCone(ctx, -48, 3, 0.85);
    this._drawCone(ctx, 48, 3, 0.85);
  }

  _drawCone(ctx, cx, cy, s) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.fillStyle = '#24201c';
    ctx.fillRect(-10, 4, 20, 4);
    ctx.fillStyle = '#e85e22';
    ctx.beginPath();
    ctx.moveTo(-7, 4);
    ctx.lineTo(-2, -22);
    ctx.lineTo(2, -22);
    ctx.lineTo(7, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8f2e6';
    ctx.fillRect(-4.5, -11, 9, 4);
    ctx.restore();
  }

  _drawBarricade(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 34, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3f3d3a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-22, 4);
    ctx.lineTo(-18, -32);
    ctx.moveTo(22, 4);
    ctx.lineTo(18, -32);
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.rect(-30, -34, 60, 15);
    ctx.clip();
    ctx.fillStyle = '#f0a623';
    ctx.fillRect(-30, -34, 60, 15);
    ctx.fillStyle = '#24201c';
    for (let sx = -40; sx < 40; sx += 16) {
      ctx.beginPath();
      ctx.moveTo(sx, -34);
      ctx.lineTo(sx + 8, -34);
      ctx.lineTo(sx + 1, -19);
      ctx.lineTo(sx - 7, -19);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = '#2a2218';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-30, -34, 60, 15);
  }

  _drawCow(ctx, obs, time) {
    const bob = Math.sin(time * 3.5 + obs.phase) * 1.4;
    const coat = obs.variant === 1 ? '#b88c62' : '#e6dfd1';
    const shade = obs.variant === 1 ? '#8c6642' : '#c4bab0';

    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 42, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const walk = Math.sin(time * 4.2 + obs.phase) * 2.5;
    ctx.fillStyle = shade;
    ctx.fillRect(-28 + walk, -22, 6, 25);
    ctx.fillRect(14 - walk, -22, 6, 25);
    ctx.fillStyle = coat;
    ctx.fillRect(-20 - walk, -22, 6.5, 26);
    ctx.fillRect(22 + walk, -22, 6.5, 26);
    ctx.fillStyle = '#2e2620';
    ctx.fillRect(-29 + walk, 1, 8, 3);
    ctx.fillRect(13 - walk, 1, 8, 3);
    ctx.fillRect(-21 - walk, 2, 8, 3);
    ctx.fillRect(21 + walk, 2, 8, 3);

    const tailSway = Math.sin(time * 5 + obs.phase) * 5;
    ctx.strokeStyle = shade;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(31, -38);
    ctx.quadraticCurveTo(40, -24, 38 + tailSway, -12);
    ctx.stroke();
    ctx.fillStyle = '#3d3024';
    ctx.beginPath();
    ctx.ellipse(38 + tailSway, -10, 2.5, 4.5, 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.roundRect(-30, -48, 62, 30, 12);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(-18, -50, 13, 10, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(70, 54, 40, 0.16)';
    ctx.beginPath();
    ctx.ellipse(2, -23, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.moveTo(-26, -46);
    ctx.lineTo(-44, -50 + bob);
    ctx.lineTo(-40, -30 + bob);
    ctx.lineTo(-22, -26);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#b23b2c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-31, -48 + bob * 0.4);
    ctx.lineTo(-28, -28 + bob * 0.4);
    ctx.stroke();

    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.ellipse(-45, -44 + bob, 11, 8, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e4038';
    ctx.beginPath();
    ctx.ellipse(-53, -38 + bob, 4.5, 3.8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f1812';
    ctx.beginPath();
    ctx.arc(-44, -47 + bob, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8b7b66';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-40, -50 + bob);
    ctx.quadraticCurveTo(-36, -62 + bob, -42, -64 + bob);
    ctx.stroke();
    ctx.fillStyle = '#c8422b';
    ctx.beginPath();
    ctx.arc(-42, -64 + bob, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.ellipse(-38, -45 + bob, 5, 2.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawDog(ctx, obs, time) {
    const run = Math.sin(time * 16 + obs.phase);
    const bounce = Math.abs(run) * -2.8;
    const fur = obs.variant === 1 ? '#a87142' : '#c99e6b';
    const dark = '#6e4728';

    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 3, 24, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, bounce);

    // Animated running legs
    ctx.strokeStyle = dark;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -13); ctx.lineTo(-14 - run * 8, 1);
    ctx.moveTo(-7, -13); ctx.lineTo(-8 + run * 7, 1);
    ctx.moveTo(9, -13); ctx.lineTo(10 + run * 8, 1);
    ctx.moveTo(14, -13); ctx.lineTo(15 - run * 7, 1);
    ctx.stroke();

    // Curled wagging tail
    ctx.strokeStyle = fur;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(17, -19);
    ctx.quadraticCurveTo(25, -28 + run * 4, 21, -33);
    ctx.stroke();

    // Body
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.roundRect(-16, -24, 34, 13, 6);
    ctx.fill();

    // Collar
    ctx.fillStyle = '#c43528';
    ctx.fillRect(-15, -23, 4, 10);

    // Head facing left
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(-20, -24, 8, 6.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Snout
    ctx.beginPath();
    ctx.ellipse(-27, -22, 4.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241b15';
    ctx.beginPath();
    ctx.arc(-30.5, -22.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
    // Eye & floppy ear
    ctx.beginPath();
    ctx.arc(-21, -26, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(-16, -25, 3.2, 5.5, 0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawOncomingBike(ctx, obs, time, palette) {
    const wheelRot = -time * 18;
    const bounce = Math.sin(time * 14 + obs.phase) * 0.9;
    const bodyCol = obs.variant === 1 ? '#295d8a' : '#2d7a58';

    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 38, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, bounce);

    // Headlight beam facing left
    const hg = ctx.createLinearGradient(-28, -32, -135, -18);
    hg.addColorStop(0, `rgba(255, 236, 178, ${palette.headlightAlpha + 0.08})`);
    hg.addColorStop(1, 'rgba(255, 232, 160, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-28, -35);
    ctx.lineTo(-135, -52);
    ctx.lineTo(-135, 4);
    ctx.lineTo(-28, -28);
    ctx.closePath();
    ctx.fill();

    this._drawWheel(ctx, -24, -12, 12.5, wheelRot, '#1b1815', '#a9a299', true);
    this._drawWheel(ctx, 25, -12, 12.5, wheelRot, '#1b1815', '#a9a299', true);

    // Scooter/commuter body
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.roundRect(-24, -34, 48, 14, 5);
    ctx.fill();
    ctx.fillStyle = '#22201e';
    ctx.fillRect(-1, -37, 28, 7);

    // Headlamp
    ctx.fillStyle = '#fff5cf';
    ctx.beginPath();
    ctx.arc(-26, -32, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Rider silhouette
    ctx.fillStyle = '#2f3d52';
    ctx.fillRect(0, -34, 9, 18);
    ctx.fillStyle = obs.variant === 1 ? '#b85038' : '#d49a3a';
    ctx.beginPath();
    ctx.roundRect(1, -56, 15, 24, 5);
    ctx.fill();
    // Helmet
    ctx.fillStyle = '#e2dbd0';
    ctx.beginPath();
    ctx.arc(4, -64, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f2830';
    ctx.fillRect(-5, -66, 6, 5);

    ctx.restore();
  }

  _drawCar(ctx, obs, time, palette) {
    const bounce = Math.sin(time * 12 + obs.phase) * 0.8;
    const wheelRot = -time * 16;
    const isTaxi = obs.variant === 1;
    const body = isTaxi ? '#262422' : '#c95c3c';
    const roof = isTaxi ? '#e8b62c' : '#c95c3c';

    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 5, 68, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, bounce);

    // Lower chassis facing left
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.roundRect(-64, -38, 128, 28, [12, 8, 5, 5]);
    ctx.fill();

    // Cabin / greenhouse
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(-36, -36);
    ctx.lineTo(-18, -60);
    ctx.lineTo(36, -60);
    ctx.lineTo(54, -36);
    ctx.closePath();
    ctx.fill();

    // Tinted windows
    ctx.fillStyle = '#2d414d';
    ctx.beginPath();
    ctx.moveTo(-29, -37);
    ctx.lineTo(-15, -55);
    ctx.lineTo(12, -55);
    ctx.lineTo(12, -37);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16, -37);
    ctx.lineTo(16, -55);
    ctx.lineTo(32, -55);
    ctx.lineTo(46, -37);
    ctx.closePath();
    ctx.fill();

    // Taxi roof sign
    if (isTaxi) {
      ctx.fillStyle = '#fff1b8';
      ctx.fillRect(2, -67, 18, 7);
      ctx.fillStyle = '#222';
      ctx.font = '800 5.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TAXI', 11, -61.5);
    }

    // Headlight & beam
    ctx.fillStyle = '#fff2be';
    ctx.fillRect(-66, -30, 5, 8);
    const hg = ctx.createLinearGradient(-66, -26, -185, -18);
    hg.addColorStop(0, `rgba(255, 232, 160, ${palette.headlightAlpha + 0.06})`);
    hg.addColorStop(1, 'rgba(255, 232, 160, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-66, -30);
    ctx.lineTo(-185, -52);
    ctx.lineTo(-185, 6);
    ctx.lineTo(-66, -22);
    ctx.closePath();
    ctx.fill();

    // Taillight
    ctx.fillStyle = '#d93628';
    ctx.fillRect(61, -30, 4, 8);

    // Chrome trim
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(-56, -26, 112, 2.5);

    ctx.restore();

    this._drawWheel(ctx, -38, -9, 13, wheelRot, '#1b1917', '#b2aba0');
    this._drawWheel(ctx, 38, -9, 13, wheelRot, '#1b1917', '#b2aba0');
    ctx.textAlign = 'left';
  }

  _drawAuto(ctx, obs, time, palette) {
    const bounce = Math.sin(time * 16 + obs.phase) * 1.1;
    const wheelRot = -time * 14;

    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 52, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, bounce);

    ctx.fillStyle = '#1c6d3e';
    ctx.beginPath();
    ctx.roundRect(-42, -40, 84, 34, [14, 10, 6, 8]);
    ctx.fill();

    ctx.fillStyle = '#ebb62d';
    ctx.fillRect(-42, -43, 84, 11);

    ctx.fillStyle = '#e5b126';
    ctx.beginPath();
    ctx.moveTo(-36, -42);
    ctx.lineTo(-28, -74);
    ctx.lineTo(36, -74);
    ctx.lineTo(40, -42);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#241e19';
    ctx.fillRect(-20, -68, 44, 24);
    ctx.fillStyle = '#6f3224';
    ctx.fillRect(10, -56, 12, 12);

    ctx.fillStyle = '#232325';
    ctx.beginPath();
    ctx.moveTo(-31, -72);
    ctx.quadraticCurveTo(4, -84, 41, -72);
    ctx.lineTo(40, -66);
    ctx.lineTo(-30, -66);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#89a7b4';
    ctx.beginPath();
    ctx.moveTo(-34, -44);
    ctx.lineTo(-28, -68);
    ctx.lineTo(-21, -68);
    ctx.lineTo(-26, -44);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1c6d3e';
    ctx.beginPath();
    ctx.arc(-34, -10, 14, Math.PI, Math.PI * 1.9);
    ctx.fill();
    ctx.fillStyle = '#fff0b2';
    ctx.beginPath();
    ctx.arc(-43, -30, 5, 0, Math.PI * 2);
    ctx.fill();
    const hg = ctx.createLinearGradient(-43, -30, -125, -22);
    hg.addColorStop(0, `rgba(255, 232, 160, ${palette.headlightAlpha})`);
    hg.addColorStop(1, 'rgba(255, 232, 160, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-43, -33);
    ctx.lineTo(-125, -48);
    ctx.lineTo(-125, -2);
    ctx.lineTo(-43, -27);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#222120';
    ctx.fillRect(-46, -15, 10, 4);

    ctx.fillStyle = '#2d241b';
    ctx.font = '700 8px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AUTO', 4, -34);

    ctx.restore();

    this._drawWheel(ctx, -30, -7, 10, wheelRot, '#1e1c1a', '#8c8a85');
    this._drawWheel(ctx, 26, -7, 10.5, wheelRot, '#1e1c1a', '#8c8a85');
    ctx.textAlign = 'left';
  }

  _drawTruck(ctx, obs, time, palette) {
    const bounce = Math.sin(time * 8 + obs.phase) * 1.2;
    const wheelRot = -time * 10;
    const cabCol = obs.variant === 1 ? '#1e6e78' : '#d67824';

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 126, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, bounce);

    // Tall wooden slatted Indian cargo body
    ctx.fillStyle = '#5c4129';
    ctx.beginPath();
    ctx.roundRect(-42, -124, 158, 98, [6, 6, 4, 4]);
    ctx.fill();
    // Colorful painted bands
    ctx.fillStyle = '#e5a928';
    ctx.fillRect(-42, -108, 158, 12);
    ctx.fillStyle = '#b83226';
    ctx.fillRect(-42, -64, 158, 11);
    ctx.fillStyle = '#1f7a5a';
    ctx.fillRect(-42, -53, 158, 7);

    // Vertical wooden slats
    ctx.strokeStyle = 'rgba(28, 18, 12, 0.45)';
    ctx.lineWidth = 2;
    for (let sx = -24; sx < 108; sx += 22) {
      ctx.beginPath();
      ctx.moveTo(sx, -124);
      ctx.lineTo(sx, -26);
      ctx.stroke();
    }

    // Blue tarp mound on top
    ctx.fillStyle = '#2d577a';
    ctx.beginPath();
    ctx.moveTo(-36, -124);
    ctx.quadraticCurveTo(38, -142, 112, -124);
    ctx.closePath();
    ctx.fill();

    // Painted iconic truck slogan
    ctx.fillStyle = '#fff3cf';
    ctx.font = '800 13px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HORN OK PLEASE', 36, -80);

    // Cab facing left
    ctx.fillStyle = cabCol;
    ctx.beginPath();
    ctx.roundRect(-116, -98, 76, 78, [12, 4, 4, 6]);
    ctx.fill();
    // Decorative crown roof
    ctx.fillStyle = '#f2c146';
    ctx.fillRect(-110, -108, 66, 12);
    ctx.fillStyle = '#a82a23';
    ctx.fillRect(-106, -104, 58, 4);

    // Windshield
    ctx.fillStyle = '#273c48';
    ctx.beginPath();
    ctx.roundRect(-112, -88, 38, 28, 3);
    ctx.fill();
    // Side window
    ctx.fillRect(-70, -88, 22, 26);

    // Heavy front bumper & grill
    ctx.fillStyle = '#2b2824';
    ctx.fillRect(-122, -26, 20, 11);
    ctx.fillStyle = '#f0a623';
    ctx.fillRect(-120, -24, 16, 4);

    // Headlight & strong beam
    ctx.fillStyle = '#fff2be';
    ctx.fillRect(-119, -38, 5, 10);
    const hg = ctx.createLinearGradient(-119, -33, -245, -18);
    hg.addColorStop(0, `rgba(255, 232, 160, ${palette.headlightAlpha + 0.1})`);
    hg.addColorStop(1, 'rgba(255, 232, 160, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-119, -39);
    ctx.lineTo(-245, -68);
    ctx.lineTo(-245, 6);
    ctx.lineTo(-119, -24);
    ctx.closePath();
    ctx.fill();

    // Hanging orange mirror tassels
    ctx.strokeStyle = '#e05828';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-110, -56);
    ctx.lineTo(-114, -44);
    ctx.stroke();

    // Chassis underbody
    ctx.fillStyle = '#211e1b';
    ctx.fillRect(-42, -26, 152, 8);

    ctx.restore();

    this._drawWheel(ctx, -78, -14, 18.5, wheelRot, '#1b1917', '#a89f94');
    this._drawWheel(ctx, 44, -14, 18.5, wheelRot, '#1b1917', '#a89f94');
    this._drawWheel(ctx, 84, -14, 18.5, wheelRot, '#1b1917', '#a89f94');
    ctx.textAlign = 'left';
  }

  _drawBus(ctx, obs, time, palette) {
    const bounce = Math.sin(time * 9 + obs.phase) * 1;
    const wheelRot = -time * 11;
    const isBlue = obs.variant === 1;
    const bodyMain = isBlue ? '#275987' : '#a82a23';
    const bodyTop = '#dfd4c0';
    const stripe = isBlue ? '#e8b339' : '#e59a32';

    ctx.fillStyle = 'rgba(0,0,0,0.44)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 128, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, bounce);

    ctx.fillStyle = bodyMain;
    ctx.beginPath();
    ctx.roundRect(-124, -124, 248, 108, [10, 10, 6, 6]);
    ctx.fill();

    ctx.fillStyle = bodyTop;
    ctx.fillRect(-124, -112, 248, 46);

    ctx.fillStyle = stripe;
    ctx.fillRect(-124, -66, 248, 7);

    ctx.strokeStyle = '#3d3832';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-72, -133, 148, 9);
    ctx.fillStyle = '#4e6f58';
    ctx.beginPath();
    ctx.roundRect(-30, -141, 62, 13, 5);
    ctx.fill();

    ctx.fillStyle = '#1d1c19';
    ctx.fillRect(-118, -120, 64, 13);
    ctx.fillStyle = '#f6c34d';
    ctx.font = '700 8.5px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isBlue ? 'AC 108 EXPRESS' : '428 CITY BUS', -86, -111);

    for (let i = 0; i < 6; i++) {
      const wx = -96 + i * 35;
      ctx.fillStyle = palette.isDark ? '#4a5a52' : '#30434e';
      ctx.beginPath();
      ctx.roundRect(wx, -104, 28, 30, 3);
      ctx.fill();
      ctx.fillStyle = palette.isDark ? 'rgba(255, 212, 128, 0.35)' : 'rgba(255, 224, 174, 0.18)';
      ctx.beginPath();
      ctx.moveTo(wx + 2, -104);
      ctx.lineTo(wx + 12, -104);
      ctx.lineTo(wx + 4, -74);
      ctx.lineTo(wx, -74);
      ctx.closePath();
      ctx.fill();
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(18, 22, 26, 0.55)';
        ctx.beginPath();
        ctx.arc(wx + 14, -88, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(wx + 7, -83, 14, 9);
      }
    }

    ctx.fillStyle = '#253945';
    ctx.beginPath();
    ctx.roundRect(-124, -104, 22, 34, [2, 4, 4, 2]);
    ctx.fill();

    ctx.fillStyle = '#fff1b8';
    ctx.fillRect(-126, -34, 5, 11);
    ctx.fillStyle = '#f28c28';
    ctx.fillRect(-125, -42, 4, 5);
    const bh = ctx.createLinearGradient(-126, -30, -250, -18);
    bh.addColorStop(0, `rgba(255, 232, 160, ${palette.headlightAlpha + 0.08})`);
    bh.addColorStop(1, 'rgba(255, 232, 160, 0)');
    ctx.fillStyle = bh;
    ctx.beginPath();
    ctx.moveTo(-126, -35);
    ctx.lineTo(-250, -64);
    ctx.lineTo(-250, 2);
    ctx.lineTo(-126, -22);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#23201e';
    ctx.fillRect(-128, -20, 12, 7);
    ctx.fillRect(118, -20, 9, 7);

    ctx.fillStyle = 'rgba(255, 240, 210, 0.85)';
    ctx.font = '800 13px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isBlue ? 'METRO EXPRESS' : 'CITY TRANSPORT', 14, -40);

    ctx.fillStyle = '#181512';
    ctx.beginPath();
    ctx.arc(-74, -16, 22, Math.PI, 0);
    ctx.arc(68, -16, 22, Math.PI, 0);
    ctx.fill();

    ctx.restore();

    this._drawWheel(ctx, -74, -15, 18.5, wheelRot, '#1b1917', '#a89f94');
    this._drawWheel(ctx, 68, -15, 18.5, wheelRot, '#1b1917', '#a89f94');
    ctx.textAlign = 'left';
  }

  _drawPickup(ctx, p, time) {
    const bob = Math.sin(time * 5 + p.phase) * 5;
    ctx.fillStyle = 'rgba(246, 178, 72, 0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 4, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(p.x, p.y - 26 + bob);

    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 26);
    g.addColorStop(0, 'rgba(255, 218, 128, 0.52)');
    g.addColorStop(1, 'rgba(255, 180, 64, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 250, 240, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-9, -11);
    ctx.lineTo(9, -11);
    ctx.lineTo(7, 12);
    ctx.lineTo(-7, 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#c57a3b';
    ctx.beginPath();
    ctx.moveTo(-7.5, -5);
    ctx.lineTo(7.5, -5);
    ctx.lineTo(6, 10.5);
    ctx.lineTo(-6, 10.5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-8, -11, 16, 23);

    ctx.strokeStyle = 'rgba(255, 248, 232, 0.72)';
    ctx.lineWidth = 1.6;
    const s1 = Math.sin(time * 6) * 2.5;
    ctx.beginPath();
    ctx.moveTo(-3, -14);
    ctx.quadraticCurveTo(-5 + s1, -20, -2, -25);
    ctx.moveTo(3, -14);
    ctx.quadraticCurveTo(5 - s1, -19, 2, -24);
    ctx.stroke();

    ctx.fillStyle = '#a8f0bc';
    ctx.font = '800 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+CHAI', 0, 23);

    ctx.restore();
  }

  _drawPlayer(ctx, player, time, speedPx, palette) {
    const scale = player.scale || 1;
    const blink = player.invuln > 0 && !player.crashed && Math.floor(time * 16) % 2 === 0;
    const wheelRot = player.wheelAngle;
    const compress = player.suspension * 5;

    const shadowFactor = Math.max(0.42, 1 - player.z / 210);
    ctx.fillStyle = `rgba(0, 0, 0, ${0.42 * shadowFactor})`;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 4, 48 * scale * shadowFactor, 9.5 * scale * shadowFactor, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(player.x, player.y - player.z);
    ctx.scale(scale, scale);
    ctx.rotate(player.tilt);

    if (blink) ctx.globalAlpha = 0.55;

    const hg = ctx.createLinearGradient(36, -34 + compress, 200, -18);
    hg.addColorStop(0, `rgba(255, 232, 165, ${palette.headlightAlpha + 0.08})`);
    hg.addColorStop(1, 'rgba(255, 232, 165, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(36, -38 + compress);
    ctx.lineTo(205, -58);
    ctx.lineTo(205, 8);
    ctx.lineTo(36, -30 + compress);
    ctx.closePath();
    ctx.fill();

    this._drawWheel(ctx, -30, -14, 15.5, wheelRot, '#1b1815', '#b9b2a8', true);
    this._drawWheel(ctx, 32, -14, 15.5, wheelRot, '#1b1815', '#b9b2a8', true);

    ctx.strokeStyle = '#c8c4bc';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8, -17 + compress);
    ctx.lineTo(-42, -14 + compress);
    ctx.stroke();

    ctx.fillStyle = '#2d2b28';
    ctx.beginPath();
    ctx.roundRect(-12, -31 + compress, 28, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#75716b';
    for (let f = 0; f < 4; f++) {
      ctx.fillRect(-8, -29 + f * 3.5 + compress, 18, 1.5);
    }

    ctx.strokeStyle = '#b4b0a8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(32, -14);
    ctx.lineTo(22, -46 + compress);
    ctx.stroke();

    ctx.fillStyle = '#262320';
    ctx.beginPath();
    ctx.arc(-30, -14, 18, Math.PI * 1.15, Math.PI * 1.72);
    ctx.stroke();
    ctx.fillStyle = '#e03a28';
    ctx.fillRect(-43, -33 + compress, 5, 6);

    ctx.fillStyle = '#a82222';
    ctx.beginPath();
    ctx.moveTo(-6, -34 + compress);
    ctx.quadraticCurveTo(10, -50 + compress, 25, -40 + compress);
    ctx.lineTo(22, -30 + compress);
    ctx.lineTo(-4, -30 + compress);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#efc05e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -37 + compress);
    ctx.quadraticCurveTo(12, -44 + compress, 21, -37 + compress);
    ctx.stroke();

    ctx.fillStyle = '#211f1d';
    ctx.beginPath();
    ctx.roundRect(-36, -36 + compress, 34, 8, [4, 2, 2, 4]);
    ctx.fill();

    ctx.fillStyle = '#33302c';
    ctx.beginPath();
    ctx.arc(31, -40 + compress, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5cf';
    ctx.beginPath();
    ctx.arc(34, -40 + compress, 4.2, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.fill();
    ctx.strokeStyle = '#262422';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(22, -46 + compress);
    ctx.lineTo(15, -54 + compress);
    ctx.stroke();

    const lean = player.lean;
    ctx.strokeStyle = '#2f4562';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -37 + compress);
    ctx.lineTo(4, -29 + compress);
    ctx.lineTo(-2, -16 + compress);
    ctx.stroke();
    ctx.fillStyle = '#2b2019';
    ctx.beginPath();
    ctx.roundRect(-7, -17 + compress, 12, 6, 2);
    ctx.fill();

    const flutter = Math.sin(time * (14 + speedPx * 0.02)) * 5;
    ctx.strokeStyle = '#e07a2c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-14 + lean * 8, -64 + compress);
    ctx.quadraticCurveTo(-28, -61 + flutter + compress, -42, -55 - flutter * 0.6 + compress);
    ctx.stroke();

    ctx.save();
    ctx.translate(-14, -38 + compress);
    ctx.rotate(0.28 + lean * 0.25);
    ctx.fillStyle = '#4c5742';
    ctx.beginPath();
    ctx.roundRect(-9, -28, 19, 30, 7);
    ctx.fill();
    ctx.strokeStyle = '#2c241d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(2, -26);
    ctx.lineTo(4, -4);
    ctx.stroke();
    ctx.fillStyle = '#36322d';
    ctx.beginPath();
    ctx.roundRect(-16, -25, 11, 21, 4);
    ctx.fill();

    ctx.strokeStyle = '#4c5742';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(3, -21);
    ctx.lineTo(15, -14);
    ctx.lineTo(28, -14 - lean * 4);
    ctx.stroke();

    ctx.fillStyle = '#d9d0c0';
    ctx.beginPath();
    ctx.arc(3, -39, 11, 0, Math.PI * 2);
    ctx.fill();
    // Racing stripe on helmet
    ctx.strokeStyle = '#b43525';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(3, -39, 9.5, -Math.PI * 0.85, -Math.PI * 0.35);
    ctx.stroke();
    // Visor
    ctx.fillStyle = '#1f2830';
    ctx.beginPath();
    ctx.moveTo(7, -43);
    ctx.quadraticCurveTo(15, -42, 13, -35);
    ctx.lineTo(6, -35);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 200, 0.38)';
    ctx.fillRect(8, -41, 4, 2);

    ctx.restore();
    ctx.restore();
  }

  _drawWheel(ctx, x, y, r, angle, tireColor, rimColor, spoked = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.fillStyle = tireColor;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = rimColor;
    ctx.lineWidth = spoked ? 2.2 : 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
    ctx.stroke();

    if (spoked) {
      ctx.strokeStyle = 'rgba(205, 198, 186, 0.6)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#332f2b';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rimColor;
      ctx.fillRect(-r * 0.4, -1.5, r * 0.8, 3);
    }

    ctx.fillStyle = '#d4cec4';
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawParticles(ctx, particles) {
    for (const p of particles) {
      const alpha = Math.max(0, Math.min(1, p.life / (p.maxLife || 1)));
      const radius = Math.max(0.1, p.size * (p.grow ? 1 + (1 - alpha) * 1.4 : alpha));
      ctx.globalAlpha = alpha * p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawFloatingTexts(ctx, texts) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of texts) {
      const a = Math.max(0, Math.min(1, t.life / (t.maxLife || 1)));
      ctx.globalAlpha = a;
      ctx.font = `800 ${t.size || 18}px "Barlow Condensed", sans-serif`;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillText(t.text, t.x + 1, t.y + 2);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  _drawAtmosphere(ctx, w, h, speedPx, time, damageFlash, hitFlash, palette, health, mode) {
    if (palette.ambientOverlay) {
      ctx.fillStyle = palette.ambientOverlay;
      ctx.fillRect(0, 0, w, h);
    }

    // Crisp speed streaks scaling noticeably as gameplay accelerates
    if (speedPx > 330) {
      const intensity = Math.min(1, (speedPx - 330) / 360);
      ctx.strokeStyle = `rgba(255, 244, 222, ${0.22 * intensity})`;
      ctx.lineWidth = 1.4;
      const count = 4 + Math.floor(intensity * 6);
      for (let i = 0; i < count; i++) {
        const y = ((i * 127 + 60) % h);
        const len = 45 + ((i * 31) % 60) + intensity * 40;
        const x = w - (((time * (520 + speedPx * 0.9 + i * 75) + i * 240) % (w + 200)) - 100);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + len, y);
        ctx.stroke();
      }
    }

    const vg = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.35, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, palette.isDark ? 'rgba(10, 8, 16, 0.45)' : 'rgba(20, 12, 6, 0.34)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);

    // Subtle low-health danger pulse while playing
    const lowAlpha = mode === 'playing' && health <= 30 ? (0.14 + 0.14 * Math.abs(Math.sin(time * 5.2))) : 0;
    const redAlpha = Math.max(damageFlash * 0.58, lowAlpha);
    if (redAlpha > 0.01) {
      const dg = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
      dg.addColorStop(0, 'rgba(200, 34, 22, 0)');
      dg.addColorStop(1, `rgba(198, 32, 20, ${redAlpha})`);
      ctx.fillStyle = dg;
      ctx.fillRect(0, 0, w, h);
    }

    if (hitFlash > 0.01) {
      ctx.fillStyle = `rgba(255, 228, 178, ${hitFlash * 0.16})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  _shadeColor(hex, percent) {
    const num = parseInt(hex.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const r = Math.max(0, Math.min(255, (num >> 16) + amt));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 0x00ff) + amt));
    const b = Math.max(0, Math.min(255, (num & 0x0000ff) + amt));
    return `rgb(${r},${g},${b})`;
  }
}
