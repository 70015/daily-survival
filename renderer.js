/**
 * Realistic 2D Canvas Renderer for Daily Survival: Survive in India.
 * Draws golden-hour parallax Indian street scenery, procedural weathered asphalt,
 * shopfronts, metro pillars, utility wires, detailed motorcycle + rider, buses,
 * auto-rickshaws, Zebu cows, potholes, broken roads, barricades, and particles.
 */
class StreetRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1280;
    this.height = 720;
    this.dpr = 1;

    // Pre-generated procedural textures for crisp 60fps asphalt & plaster grain
    this.asphaltPattern = null;
    this.asphaltTile = null;
    this._buildTextures();

    // Deterministic parallax prop lists (populated on init)
    this.skyline = this._generateSkyline();
    this.trees = this._generateTrees();
    this.shops = this._generateShops();
    this.clouds = this._generateClouds();
    this.birds = this._generateBirds();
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

    // Subtle aggregate speckles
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

    // Horizontal subtle wear streaks
    for (let i = 0; i < 18; i++) {
      const y = rand() * 160;
      tctx.fillStyle = `rgba(20,17,14,${0.08 + rand() * 0.08})`;
      tctx.fillRect(0, y, 160, 1 + rand() * 1.5);
    }

    this.asphaltTile = tile;
    this.asphaltPattern = this.ctx.createPattern(tile, 'repeat');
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
        hasBillboard: i % 4 === 1,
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
      { name: 'AUTO WORKS', sub: 'TYRE • PUNCTURE', wall: '#c7a47b', awning: '#2f5372', signBg: '#f2c146', signFg: '#1f2326', w: 204, h: 112 },
      { name: 'BHARAT BAKERY', sub: 'CAKES & RUSK', wall: '#dfb79c', awning: '#8c3329', signBg: '#4d2219', signFg: '#f9e3bd', w: 184, h: 132 },
      { name: 'KIRANA BAZAR', sub: 'DAILY NEEDS', wall: '#d4c9a8', awning: '#c46a24', signBg: '#274460', signFg: '#fff3d6', w: 190, h: 128, marigold: true },
      { name: 'XEROX & PAN', sub: 'RECHARGE • PRINT', wall: '#c9b8a1', awning: '#386b42', signBg: '#d4482f', signFg: '#fff6e4', w: 162, h: 118 },
      { name: 'APNA DHABA', sub: 'TANDOOR • THALI', wall: '#d99e6e', awning: '#962f26', signBg: '#f6cf59', signFg: '#641b12', w: 214, h: 134, marigold: true },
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
        balcony: i % 3 === 0,
      });
      x += def.w + 10 + ((i * 23) % 16);
      i++;
    }
    return { items, totalWidth: x };
  }

  getLayout() {
    const h = this.height;
    const roadTop = Math.round(h * 0.61);
    const roadBottom = Math.round(h * 0.93);
    const roadHeight = roadBottom - roadTop;
    const lane0Y = Math.round(roadTop + roadHeight * 0.36); // Upper / far lane ground contact
    const lane1Y = Math.round(roadTop + roadHeight * 0.77); // Lower / near lane ground contact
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

    ctx.save();
    if (state.shake > 0.2) {
      const sx = (Math.random() - 0.5) * state.shake * 2;
      const sy = (Math.random() - 0.5) * state.shake * 1.4;
      ctx.translate(sx, sy);
    }

    this._drawSky(ctx, w, layout, state.time, state.scroll);
    this._drawSkyline(ctx, w, layout, state.scroll);
    this._drawMetroAndTrees(ctx, w, layout, state.scroll);
    this._drawShopfronts(ctx, w, layout, state.scroll, state.time);
    this._drawPolesAndWires(ctx, w, layout, state.scroll);
    this._drawSidewalkAndCurb(ctx, w, layout, state.scroll);
    this._drawRoad(ctx, w, h, layout, state.scroll);

    // Depth-sort entities by current ground Y so overlapping looks natural
    const renderables = [];

    for (const obs of state.obstacles) {
      renderables.push({
        y: obs.y,
        kind: 'obstacle',
        data: obs,
      });
    }

    for (const p of state.pickups) {
      renderables.push({
        y: p.y,
        kind: 'pickup',
        data: p,
      });
    }

    renderables.push({
      y: state.player.y,
      kind: 'player',
      data: state.player,
    });

    renderables.sort((a, b) => a.y - b.y);

    for (const item of renderables) {
      if (item.kind === 'obstacle') {
        this._drawObstacle(ctx, item.data, layout, state.time);
      } else if (item.kind === 'pickup') {
        this._drawPickup(ctx, item.data, state.time);
      } else {
        this._drawPlayer(ctx, item.data, state.time, state.speedPx, state.health);
      }
    }

    this._drawParticles(ctx, state.particles);
    this._drawFloatingTexts(ctx, state.floatingTexts);
    this._drawAtmosphere(ctx, w, h, state.speedPx, state.time, state.damageFlash, state.hitFlash);

    ctx.restore();
  }

  _drawSky(ctx, w, layout, time, scroll) {
    const skyH = layout.roadTop;
    const grad = ctx.createLinearGradient(0, 0, 0, skyH);
    grad.addColorStop(0, '#4f7396');
    grad.addColorStop(0.38, '#959ba0');
    grad.addColorStop(0.72, '#e2b684');
    grad.addColorStop(1, '#f4d3a4');
    ctx.fillStyle = grad;
    ctx.fillRect(-20, -20, w + 40, skyH + 30);

    // Warm golden Indian afternoon sun
    const sunX = w * 0.74;
    const sunY = skyH * 0.42;
    const glow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, Math.min(w, skyH) * 0.62);
    glow.addColorStop(0, 'rgba(255, 246, 214, 0.92)');
    glow.addColorStop(0.14, 'rgba(255, 219, 152, 0.56)');
    glow.addColorStop(0.45, 'rgba(245, 174, 96, 0.16)');
    glow.addColorStop(1, 'rgba(245, 174, 96, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, skyH);

    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.max(20, skyH * 0.068), 0, Math.PI * 2);
    ctx.fill();

    // Soft drifting cirrus clouds
    ctx.fillStyle = 'rgba(255, 240, 216, 0.34)';
    for (const c of this.clouds) {
      const cx = ((c.x * w - scroll * 0.02 - time * c.speed) % (w + c.w * 2) + (w + c.w * 2)) % (w + c.w * 2) - c.w;
      const cy = c.y * skyH;
      ctx.beginPath();
      ctx.ellipse(cx, cy, c.w * 0.5, c.h * 0.45, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + c.w * 0.24, cy - c.h * 0.18, c.w * 0.28, c.h * 0.38, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - c.w * 0.26, cy + c.h * 0.1, c.w * 0.26, c.h * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant birds
    ctx.strokeStyle = 'rgba(65, 48, 36, 0.45)';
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

  _drawSkyline(ctx, w, layout, scroll) {
    const base = layout.sidewalkTop + 4;
    const total = this.skyline.totalWidth;
    const offset = (scroll * 0.08) % total;
    const scaleY = Math.max(0.65, Math.min(1.25, layout.roadTop / 360));

    for (let rep = -1; rep <= Math.ceil(w / total) + 1; rep++) {
      for (const b of this.skyline.items) {
        const bx = b.x - offset + rep * total;
        if (bx + b.w < -20 || bx > w + 20) continue;
        const bh = b.h * scaleY;

        ctx.fillStyle = b.kind === 'apartment' ? '#9e897b' : '#ac9583';
        ctx.fillRect(bx, base - bh, b.w, bh);

        // Sunlit right edge
        ctx.fillStyle = 'rgba(255, 224, 178, 0.16)';
        ctx.fillRect(bx + b.w - 6, base - bh, 6, bh);

        // Roof silhouettes
        if (b.kind === 'watertank') {
          ctx.fillStyle = '#8b7769';
          ctx.fillRect(bx + 12, base - bh - 12 * scaleY, 16, 12 * scaleY);
          ctx.fillStyle = '#6f5f54';
          ctx.fillRect(bx + b.w - 26, base - bh - 18 * scaleY, 14, 18 * scaleY);
        } else if (b.kind === 'temple') {
          ctx.fillStyle = '#a07f66';
          ctx.beginPath();
          ctx.moveTo(bx + b.w * 0.25, base - bh);
          ctx.quadraticCurveTo(bx + b.w * 0.5, base - bh - 44 * scaleY, bx + b.w * 0.75, base - bh);
          ctx.closePath();
          ctx.fill();
          ctx.fillRect(bx + b.w * 0.49, base - bh - 48 * scaleY, 2, 12 * scaleY);
        } else if (b.kind === 'dome') {
          ctx.fillStyle = '#9b8373';
          ctx.beginPath();
          ctx.arc(bx + b.w * 0.5, base - bh, b.w * 0.22, Math.PI, 0);
          ctx.fill();
        }

        // Subtle hazy windows
        ctx.fillStyle = 'rgba(242, 212, 166, 0.2)';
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

    // Haze band separating far skyline from street
    const haze = ctx.createLinearGradient(0, base - 120 * scaleY, 0, base);
    haze.addColorStop(0, 'rgba(242, 206, 158, 0)');
    haze.addColorStop(1, 'rgba(242, 206, 158, 0.34)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, base - 120 * scaleY, w, 120 * scaleY);
  }

  _drawMetroAndTrees(ctx, w, layout, scroll) {
    const base = layout.sidewalkTop + 4;
    const scaleY = Math.max(0.65, Math.min(1.18, layout.roadTop / 360));

    // Distant concrete metro flyover viaduct
    const viaductY = base - 118 * scaleY;
    const pillarGap = 240;
    const pOffset = (scroll * 0.22) % pillarGap;

    ctx.fillStyle = '#8b8075';
    ctx.fillRect(0, viaductY, w, 14 * scaleY);
    ctx.fillStyle = '#a39686';
    ctx.fillRect(0, viaductY, w, 3.5);
    ctx.fillStyle = '#6c6258';
    ctx.fillRect(0, viaductY + 11 * scaleY, w, 3 * scaleY);

    for (let x = -pOffset - 40; x < w + 80; x += pillarGap) {
      ctx.fillStyle = '#84786c';
      ctx.fillRect(x, viaductY + 12 * scaleY, 16, base - viaductY);
      // T-cap support
      ctx.beginPath();
      ctx.moveTo(x - 14, viaductY + 12 * scaleY);
      ctx.lineTo(x + 30, viaductY + 12 * scaleY);
      ctx.lineTo(x + 18, viaductY + 28 * scaleY);
      ctx.lineTo(x - 2, viaductY + 28 * scaleY);
      ctx.closePath();
      ctx.fill();
    }

    // Midground trees (neem, banyan, gulmohar)
    const total = this.trees.totalWidth;
    const tOffset = (scroll * 0.38) % total;
    for (let rep = -1; rep <= Math.ceil(w / total) + 1; rep++) {
      for (const t of this.trees.items) {
        const tx = t.x - tOffset + rep * total;
        if (tx < -120 || tx > w + 120) continue;

        const r = t.r * scaleY;
        const th = t.trunkH * scaleY;

        // Trunk
        ctx.fillStyle = '#5c4636';
        ctx.fillRect(tx - 5, base - th - r * 0.2, 10, th + r * 0.2);

        // Mottled canopy
        const dark = t.kind === 'gulmohar' ? '#614228' : '#3d5232';
        const mid = t.kind === 'gulmohar' ? '#b8492a' : '#4f6a3c';
        const light = t.kind === 'gulmohar' ? '#d96935' : '#6d874d';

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

  _drawShopfronts(ctx, w, layout, scroll, time) {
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

        // Upper residential floor on alternate buildings
        if (sh.upperFloor) {
          const uh = 56 * s;
          ctx.fillStyle = this._shadeColor(sh.wall, -12);
          ctx.fillRect(x + 2, top - uh, sw - 4, uh + 2);
          // Roof parapet
          ctx.fillStyle = this._shadeColor(sh.wall, -28);
          ctx.fillRect(x, top - uh - 6 * s, sw, 7 * s);
          // Windows
          ctx.fillStyle = '#3b332d';
          const winW = 24 * s;
          const winH = 26 * s;
          ctx.fillRect(x + sw * 0.22, top - uh + 14 * s, winW, winH);
          ctx.fillRect(x + sw * 0.62, top - uh + 14 * s, winW, winH);
          // Warm interior reflection
          ctx.fillStyle = 'rgba(244, 198, 120, 0.25)';
          ctx.fillRect(x + sw * 0.22 + 3, top - uh + 17 * s, winW - 6, winH - 6);
          // AC unit box
          ctx.fillStyle = '#d3cec4';
          ctx.fillRect(x + sw * 0.45, top - uh + 24 * s, 16 * s, 11 * s);
          ctx.fillStyle = '#6f6b64';
          ctx.beginPath();
          ctx.arc(x + sw * 0.45 + 6 * s, top - uh + 29.5 * s, 3.5 * s, 0, Math.PI * 2);
          ctx.fill();
        }

        // Main plastered wall
        ctx.fillStyle = sh.wall;
        ctx.fillRect(x, top, sw, shH);

        // Weathered bottom grime
        const grime = ctx.createLinearGradient(0, base - 24 * s, 0, base);
        grime.addColorStop(0, 'rgba(62, 46, 32, 0)');
        grime.addColorStop(1, 'rgba(62, 46, 32, 0.34)');
        ctx.fillStyle = grime;
        ctx.fillRect(x, base - 24 * s, sw, 24 * s);

        // Side shadow divider
        ctx.fillStyle = 'rgba(30, 20, 14, 0.16)';
        ctx.fillRect(x + sw - 5, top, 5, shH);

        // Painted signboard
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

        // Slanted corrugated awning
        const awnY = signY + signH + 3 * s;
        const awnH = 18 * s;
        ctx.fillStyle = sh.awning;
        ctx.beginPath();
        ctx.moveTo(x + 4 * s, awnY);
        ctx.lineTo(x + sw - 4 * s, awnY);
        ctx.lineTo(x + sw + 2 * s, awnY + awnH);
        ctx.lineTo(x - 2 * s, awnY + awnH);
        ctx.closePath();
        ctx.fill();

        // Subtle awning stripes
        ctx.fillStyle = 'rgba(255, 244, 222, 0.14)';
        for (let sx = x + 12 * s; sx < x + sw - 10 * s; sx += 18 * s) {
          ctx.fillRect(sx, awnY, 6 * s, awnH);
        }
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(x - 2 * s, awnY + awnH - 3, sw + 4 * s, 3);

        // Open doorway or rolled-down iron shutter
        const doorX = x + 16 * s;
        const doorW = sw - 32 * s;
        const doorY = awnY + awnH;
        const doorH = base - doorY;
        if (sh.shutterOpen) {
          ctx.fillStyle = '#2d241c';
          ctx.fillRect(doorX, doorY, doorW, doorH);
          // Warm shop bulb glow
          const bg = ctx.createRadialGradient(
            doorX + doorW * 0.5,
            doorY + 10 * s,
            2,
            doorX + doorW * 0.5,
            doorY + 18 * s,
            doorW * 0.65
          );
          bg.addColorStop(0, 'rgba(255, 212, 130, 0.45)');
          bg.addColorStop(1, 'rgba(255, 190, 90, 0)');
          ctx.fillStyle = bg;
          ctx.fillRect(doorX, doorY, doorW, doorH);

          // Display counter
          ctx.fillStyle = '#6b4f38';
          ctx.fillRect(doorX + 6 * s, base - 22 * s, doorW - 12 * s, 22 * s);
          ctx.fillStyle = '#8b6a4e';
          ctx.fillRect(doorX + 4 * s, base - 24 * s, doorW - 8 * s, 4 * s);
        } else {
          ctx.fillStyle = '#6b6f70';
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

        // Festive marigold garland sway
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
      }
    }
    ctx.textAlign = 'left';
  }

  _drawPolesAndWires(ctx, w, layout, scroll) {
    const gap = 310;
    const offset = (scroll * 0.85) % gap;
    const base = layout.sidewalkTop + 12;
    const topY = Math.max(24, layout.sidewalkTop - 165);

    // Overhead tangled Indian electrical wires
    ctx.strokeStyle = 'rgba(26, 22, 18, 0.62)';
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

    // Concrete utility poles & streetlamps
    for (let x = -offset - gap; x < w + gap; x += gap) {
      if (x < -40 || x > w + 40) continue;
      ctx.fillStyle = '#756f68';
      ctx.fillRect(x - 4, topY - 4, 8, base - topY + 4);
      ctx.fillStyle = '#999085';
      ctx.fillRect(x - 4, topY - 4, 2.5, base - topY + 4);

      // Crossbar
      ctx.fillStyle = '#4e4943';
      ctx.fillRect(x - 16, topY + 4, 32, 4);

      // Curved lamp arm
      ctx.strokeStyle = '#57514a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, topY + 18);
      ctx.quadraticCurveTo(x + 12, topY - 6, x + 32, topY + 2);
      ctx.stroke();

      // Lamp head
      ctx.fillStyle = '#3a352f';
      ctx.fillRect(x + 26, topY, 13, 5);
      ctx.fillStyle = 'rgba(255, 226, 152, 0.8)';
      ctx.fillRect(x + 28, topY + 4, 9, 2.5);
    }
  }

  _drawSidewalkAndCurb(ctx, w, layout, scroll) {
    // Dusty concrete footpath
    ctx.fillStyle = '#a2927d';
    ctx.fillRect(0, layout.sidewalkTop, w, layout.curbY - layout.sidewalkTop);

    // Sidewalk slab seams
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

    // Iconic painted yellow-and-black Indian curb stones
    const blockW = 46;
    const cOff = scroll % (blockW * 2);
    const curbH = layout.roadTop - layout.curbY;
    for (let x = -cOff - blockW; x < w + blockW * 2; x += blockW) {
      const idx = Math.round((x + cOff) / blockW);
      ctx.fillStyle = Math.abs(idx) % 2 === 0 ? '#d8a62a' : '#2e2925';
      ctx.fillRect(x, layout.curbY, blockW, curbH);
      // Curb top highlight
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(x, layout.curbY, blockW, 2);
    }

    // Occasional milestone stone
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

  _drawRoad(ctx, w, h, layout, scroll) {
    // Textured weathered asphalt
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

    // Depth lighting gradient across road surface
    const rg = ctx.createLinearGradient(0, layout.roadTop, 0, layout.roadBottom);
    rg.addColorStop(0, 'rgba(18, 14, 10, 0.34)');
    rg.addColorStop(0.18, 'rgba(248, 210, 152, 0.05)');
    rg.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
    rg.addColorStop(0.88, 'rgba(248, 210, 152, 0.06)');
    rg.addColorStop(1, 'rgba(18, 14, 10, 0.42)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, layout.roadTop, w, layout.roadHeight);

    // Worn dusty shoulder lines along top edge
    ctx.fillStyle = 'rgba(220, 206, 178, 0.32)';
    ctx.fillRect(0, layout.roadTop + 4, w, 3);

    // Center dashed lane divider
    const midY = layout.roadTop + layout.roadHeight * 0.52;
    const dashLen = 58;
    const gapLen = 52;
    const stride = dashLen + gapLen;
    const dOff = scroll % stride;
    ctx.fillStyle = 'rgba(236, 224, 194, 0.62)';
    for (let x = -dOff - dashLen; x < w + stride; x += stride) {
      ctx.fillRect(x, midY - 2.5, dashLen, 5);
    }

    // Bottom dusty dirt shoulder / road edge
    ctx.fillStyle = 'rgba(220, 206, 178, 0.38)';
    ctx.fillRect(0, layout.roadBottom - 7, w, 3);

    const dirtGrad = ctx.createLinearGradient(0, layout.roadBottom, 0, h);
    dirtGrad.addColorStop(0, '#6a553f');
    dirtGrad.addColorStop(0.3, '#52402e');
    dirtGrad.addColorStop(1, '#31251b');
    ctx.fillStyle = dirtGrad;
    ctx.fillRect(0, layout.roadBottom, w, h - layout.roadBottom + 20);

    // Scattered gravel ticks on bottom shoulder
    const gStride = 90;
    const gOff = scroll % gStride;
    ctx.fillStyle = 'rgba(210, 184, 145, 0.28)';
    for (let x = -gOff; x < w + gStride; x += gStride) {
      ctx.fillRect(x + 12, layout.roadBottom + 8, 6, 3);
      ctx.fillRect(x + 52, layout.roadBottom + 16, 4, 2.5);
    }
  }

  _drawObstacle(ctx, obs, layout, time) {
    const scale = layout.laneScales[obs.lane] || 1;
    ctx.save();
    ctx.translate(obs.x, obs.y);
    ctx.scale(scale, scale);

    switch (obs.type) {
      case 'pothole':
        this._drawPothole(ctx, obs);
        break;
      case 'broken':
        this._drawBrokenRoad(ctx, obs);
        break;
      case 'barricade':
        this._drawBarricade(ctx, obs);
        break;
      case 'cow':
        this._drawCow(ctx, obs, time);
        break;
      case 'auto':
        this._drawAuto(ctx, obs, time);
        break;
      case 'bus':
        this._drawBus(ctx, obs, time);
        break;
    }

    ctx.restore();
  }

  _drawPothole(ctx, obs) {
    const w = obs.w;
    const h = 24;
    // Outer cracked rim
    ctx.fillStyle = '#25211d';
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.56, h * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();

    // Jagged inner lip
    ctx.fillStyle = '#5a4a38';
    ctx.beginPath();
    ctx.ellipse(0, 1, w * 0.48, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Muddy rainwater puddle reflecting warm golden sky
    const water = ctx.createLinearGradient(-w * 0.3, -h * 0.3, w * 0.3, h * 0.3);
    water.addColorStop(0, '#4f5d66');
    water.addColorStop(0.55, '#6a5b46');
    water.addColorStop(1, '#33291e');
    ctx.fillStyle = water;
    ctx.beginPath();
    ctx.ellipse(0, 2, w * 0.4, h * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sky reflection glint
    ctx.fillStyle = 'rgba(255, 224, 168, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-w * 0.1, -1, w * 0.18, h * 0.12, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Loose gravel crumbs
    ctx.fillStyle = '#7e7060';
    ctx.fillRect(-w * 0.55, -8, 5, 3);
    ctx.fillRect(w * 0.42, 8, 6, 3);
    ctx.fillRect(-w * 0.22, 12, 4, 3);
  }

  _drawBrokenRoad(ctx, obs) {
    const w = obs.w;
    // Dug-out ochre soil trench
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

    // Broken concrete & red brick rubble
    ctx.fillStyle = '#9c3e2b';
    ctx.fillRect(-w * 0.26, -6, 12, 7);
    ctx.fillRect(w * 0.08, -2, 14, 7);
    ctx.fillStyle = '#6f6960';
    ctx.fillRect(-w * 0.08, 3, 16, 6);
    ctx.fillRect(w * 0.24, -7, 10, 6);

    // Bright orange traffic cone for clear readability
    const cx = -w * 0.36;
    const cy = -2;
    ctx.fillStyle = '#24201c';
    ctx.fillRect(cx - 10, cy + 4, 20, 4);
    ctx.fillStyle = '#e85e22';
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy + 4);
    ctx.lineTo(cx - 2, cy - 22);
    ctx.lineTo(cx + 2, cy - 22);
    ctx.lineTo(cx + 7, cy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8f2e6';
    ctx.fillRect(cx - 4.5, cy - 11, 9, 4);

    // Second small cone on right
    const cx2 = w * 0.36;
    ctx.fillStyle = '#24201c';
    ctx.fillRect(cx2 - 8, cy + 4, 16, 3.5);
    ctx.fillStyle = '#e85e22';
    ctx.beginPath();
    ctx.moveTo(cx2 - 6, cy + 4);
    ctx.lineTo(cx2 - 1.5, cy - 17);
    ctx.lineTo(cx2 + 1.5, cy - 17);
    ctx.lineTo(cx2 + 6, cy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8f2e6';
    ctx.fillRect(cx2 - 3.6, cy - 8, 7.2, 3.2);
  }

  _drawBarricade(ctx) {
    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 34, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Metal legs
    ctx.strokeStyle = '#3f3d3a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-22, 4);
    ctx.lineTo(-18, -32);
    ctx.moveTo(22, 4);
    ctx.lineTo(18, -32);
    ctx.stroke();

    // Striped horizontal hazard board (yellow/black or orange/white)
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

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 42, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs (subtle walking swing)
    const walk = Math.sin(time * 4.2 + obs.phase) * 2.5;
    ctx.fillStyle = shade;
    ctx.fillRect(-28 + walk, -22, 6, 25);
    ctx.fillRect(14 - walk, -22, 6, 25);
    ctx.fillStyle = coat;
    ctx.fillRect(-20 - walk, -22, 6.5, 26);
    ctx.fillRect(22 + walk, -22, 6.5, 26);
    // Hooves
    ctx.fillStyle = '#2e2620';
    ctx.fillRect(-29 + walk, 1, 8, 3);
    ctx.fillRect(13 - walk, 1, 8, 3);
    ctx.fillRect(-21 - walk, 2, 8, 3);
    ctx.fillRect(21 + walk, 2, 8, 3);

    // Tail swaying gently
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

    // Torso
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.roundRect(-30, -48, 62, 30, 12);
    ctx.fill();

    // Zebu shoulder hump
    ctx.beginPath();
    ctx.ellipse(-18, -50, 13, 10, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Underbelly shade
    ctx.fillStyle = 'rgba(70, 54, 40, 0.16)';
    ctx.beginPath();
    ctx.ellipse(2, -23, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Neck & Dewlap (facing left toward oncoming rider!)
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.moveTo(-26, -46);
    ctx.lineTo(-44, -50 + bob);
    ctx.lineTo(-40, -30 + bob);
    ctx.lineTo(-22, -26);
    ctx.closePath();
    ctx.fill();

    // Red neck rope
    ctx.strokeStyle = '#b23b2c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-31, -48 + bob * 0.4);
    ctx.lineTo(-28, -28 + bob * 0.4);
    ctx.stroke();

    // Head
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.ellipse(-45, -44 + bob, 11, 8, -0.35, 0, Math.PI * 2);
    ctx.fill();
    // Muzzle
    ctx.fillStyle = '#4e4038';
    ctx.beginPath();
    ctx.ellipse(-53, -38 + bob, 4.5, 3.8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Eye
    ctx.fillStyle = '#1f1812';
    ctx.beginPath();
    ctx.arc(-44, -47 + bob, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Curved horns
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
    // Drooping ear
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.ellipse(-38, -45 + bob, 5, 2.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawAuto(ctx, obs, time) {
    const bounce = Math.sin(time * 16 + obs.phase) * 1.1;
    const wheelRot = time * 14;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 52, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, bounce);

    // Classic green lower body (facing LEFT toward player — oncoming lane!)
    // Rear engine cowl & side skirt
    ctx.fillStyle = '#1c6d3e';
    ctx.beginPath();
    ctx.roundRect(-42, -40, 84, 34, [14, 10, 6, 8]);
    ctx.fill();

    // Yellow middle stripe band
    ctx.fillStyle = '#ebb62d';
    ctx.fillRect(-42, -43, 84, 11);

    // Upper yellow cabin frame
    ctx.fillStyle = '#e5b126';
    ctx.beginPath();
    ctx.moveTo(-36, -42);
    ctx.lineTo(-28, -74);
    ctx.lineTo(36, -74);
    ctx.lineTo(40, -42);
    ctx.closePath();
    ctx.fill();

    // Open passenger side interior
    ctx.fillStyle = '#241e19';
    ctx.fillRect(-20, -68, 44, 24);
    // Passenger seat
    ctx.fillStyle = '#6f3224';
    ctx.fillRect(10, -56, 12, 12);

    // Curved black canvas canopy roof
    ctx.fillStyle = '#232325';
    ctx.beginPath();
    ctx.moveTo(-31, -72);
    ctx.quadraticCurveTo(4, -84, 41, -72);
    ctx.lineTo(40, -66);
    ctx.lineTo(-30, -66);
    ctx.closePath();
    ctx.fill();

    // Windshield glass
    ctx.fillStyle = '#89a7b4';
    ctx.beginPath();
    ctx.moveTo(-34, -44);
    ctx.lineTo(-28, -68);
    ctx.lineTo(-21, -68);
    ctx.lineTo(-26, -44);
    ctx.closePath();
    ctx.fill();

    // Front mudguard & glowing headlight
    ctx.fillStyle = '#1c6d3e';
    ctx.beginPath();
    ctx.arc(-34, -10, 14, Math.PI, Math.PI * 1.9);
    ctx.fill();
    ctx.fillStyle = '#fff0b2';
    ctx.beginPath();
    ctx.arc(-43, -30, 5, 0, Math.PI * 2);
    ctx.fill();
    // Headlight beam
    const hg = ctx.createLinearGradient(-43, -30, -105, -24);
    hg.addColorStop(0, 'rgba(255, 232, 160, 0.32)');
    hg.addColorStop(1, 'rgba(255, 232, 160, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-43, -33);
    ctx.lineTo(-105, -48);
    ctx.lineTo(-105, -4);
    ctx.lineTo(-43, -27);
    ctx.closePath();
    ctx.fill();

    // Black bumper
    ctx.fillStyle = '#222120';
    ctx.fillRect(-46, -15, 10, 4);

    // Small badge strip
    ctx.fillStyle = '#2d241b';
    ctx.font = '700 8px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AUTO', 4, -34);

    ctx.restore();

    // Wheels (front & rear small auto tires)
    this._drawWheel(ctx, -30, -7, 10, wheelRot, '#1e1c1a', '#8c8a85');
    this._drawWheel(ctx, 26, -7, 10.5, wheelRot, '#1e1c1a', '#8c8a85');
  }

  _drawBus(ctx, obs, time) {
    const bounce = Math.sin(time * 9 + obs.phase) * 1;
    const wheelRot = time * 11;
    const isBlue = obs.variant === 1;
    const bodyMain = isBlue ? '#275987' : '#a82a23';
    const bodyTop = '#dfd4c0';
    const stripe = isBlue ? '#e8b339' : '#e59a32';

    // Long grounded bus shadow
    ctx.fillStyle = 'rgba(0,0,0,0.44)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 128, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, bounce);

    // Main body shell
    ctx.fillStyle = bodyMain;
    ctx.beginPath();
    ctx.roundRect(-124, -124, 248, 108, [10, 10, 6, 6]);
    ctx.fill();

    // Upper cream band
    ctx.fillStyle = bodyTop;
    ctx.fillRect(-124, -112, 248, 46);

    // Middle accent stripe
    ctx.fillStyle = stripe;
    ctx.fillRect(-124, -66, 248, 7);

    // Roof luggage rack & tarp bundle
    ctx.strokeStyle = '#3d3832';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-72, -133, 148, 9);
    ctx.fillStyle = '#4e6f58';
    ctx.beginPath();
    ctx.roundRect(-30, -141, 62, 13, 5);
    ctx.fill();

    // Destination board
    ctx.fillStyle = '#1d1c19';
    ctx.fillRect(-118, -120, 64, 13);
    ctx.fillStyle = '#f6c34d';
    ctx.font = '700 8.5px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isBlue ? 'AC 108 EXPRESS' : '428 CITY BUS', -86, -111);

    // Passenger windows
    for (let i = 0; i < 6; i++) {
      const wx = -96 + i * 35;
      ctx.fillStyle = '#30434e';
      ctx.beginPath();
      ctx.roundRect(wx, -104, 28, 30, 3);
      ctx.fill();
      // Sky glare diagonal
      ctx.fillStyle = 'rgba(255, 224, 174, 0.18)';
      ctx.beginPath();
      ctx.moveTo(wx + 2, -104);
      ctx.lineTo(wx + 12, -104);
      ctx.lineTo(wx + 4, -74);
      ctx.lineTo(wx, -74);
      ctx.closePath();
      ctx.fill();
      // Occasional passenger silhouette
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(18, 22, 26, 0.55)';
        ctx.beginPath();
        ctx.arc(wx + 14, -88, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(wx + 7, -83, 14, 9);
      }
    }

    // Driver front windshield (bus faces left!)
    ctx.fillStyle = '#253945';
    ctx.beginPath();
    ctx.roundRect(-124, -104, 22, 34, [2, 4, 4, 2]);
    ctx.fill();

    // Glowing headlight & amber indicator
    ctx.fillStyle = '#fff1b8';
    ctx.fillRect(-126, -34, 5, 11);
    ctx.fillStyle = '#f28c28';
    ctx.fillRect(-125, -42, 4, 5);
    const bh = ctx.createLinearGradient(-126, -30, -240, -18);
    bh.addColorStop(0, 'rgba(255, 232, 160, 0.36)');
    bh.addColorStop(1, 'rgba(255, 232, 160, 0)');
    ctx.fillStyle = bh;
    ctx.beginPath();
    ctx.moveTo(-126, -35);
    ctx.lineTo(-240, -64);
    ctx.lineTo(-240, 2);
    ctx.lineTo(-126, -22);
    ctx.closePath();
    ctx.fill();

    // Bumper
    ctx.fillStyle = '#23201e';
    ctx.fillRect(-128, -20, 12, 7);
    ctx.fillRect(118, -20, 9, 7);

    // Side lettering
    ctx.fillStyle = 'rgba(255, 240, 210, 0.85)';
    ctx.font = '800 13px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isBlue ? 'METRO EXPRESS' : 'CITY TRANSPORT', 14, -40);

    // Wheel wells
    ctx.fillStyle = '#181512';
    ctx.beginPath();
    ctx.arc(-74, -16, 22, Math.PI, 0);
    ctx.arc(68, -16, 22, Math.PI, 0);
    ctx.fill();

    ctx.restore();

    // Large dual-style wheels
    this._drawWheel(ctx, -74, -15, 18.5, wheelRot, '#1b1917', '#a89f94');
    this._drawWheel(ctx, 68, -15, 18.5, wheelRot, '#1b1917', '#a89f94');
    ctx.textAlign = 'left';
  }

  _drawPickup(ctx, p, time) {
    const bob = Math.sin(time * 5 + p.phase) * 5;
    // Ground glow shadow
    ctx.fillStyle = 'rgba(246, 178, 72, 0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 4, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(p.x, p.y - 26 + bob);

    // Soft halo
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 26);
    g.addColorStop(0, 'rgba(255, 218, 128, 0.52)');
    g.addColorStop(1, 'rgba(255, 180, 64, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();

    // Cutting chai glass cup!
    ctx.fillStyle = 'rgba(255, 250, 240, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-9, -11);
    ctx.lineTo(9, -11);
    ctx.lineTo(7, 12);
    ctx.lineTo(-7, 12);
    ctx.closePath();
    ctx.fill();

    // Warm spiced milk tea fill
    ctx.fillStyle = '#c57a3b';
    ctx.beginPath();
    ctx.moveTo(-7.5, -5);
    ctx.lineTo(7.5, -5);
    ctx.lineTo(6, 10.5);
    ctx.lineTo(-6, 10.5);
    ctx.closePath();
    ctx.fill();

    // Subtle glass ridges
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-8, -11, 16, 23);

    // Rising steam curls
    ctx.strokeStyle = 'rgba(255, 248, 232, 0.72)';
    ctx.lineWidth = 1.6;
    const s1 = Math.sin(time * 6) * 2.5;
    ctx.beginPath();
    ctx.moveTo(-3, -14);
    ctx.quadraticCurveTo(-5 + s1, -20, -2, -25);
    ctx.moveTo(3, -14);
    ctx.quadraticCurveTo(5 - s1, -19, 2, -24);
    ctx.stroke();

    // +HP label
    ctx.fillStyle = '#a8f0bc';
    ctx.font = '800 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+CHAI', 0, 23);

    ctx.restore();
  }

  _drawPlayer(ctx, player, time, speedPx, health) {
    const scale = player.scale || 1;
    const blink = player.invuln > 0 && Math.floor(time * 16) % 2 === 0;
    const wheelRot = player.wheelAngle;
    const compress = player.suspension * 5;

    // Ground shadow directly underneath player (shrinks & softens with jump height z!)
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

    // Warm headlamp beam projecting forward
    const hg = ctx.createLinearGradient(36, -34 + compress, 185, -18);
    hg.addColorStop(0, 'rgba(255, 232, 165, 0.36)');
    hg.addColorStop(1, 'rgba(255, 232, 165, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(36, -38 + compress);
    ctx.lineTo(190, -56);
    ctx.lineTo(190, 6);
    ctx.lineTo(36, -30 + compress);
    ctx.closePath();
    ctx.fill();

    // Rear & Front spoked motorcycle wheels
    this._drawWheel(ctx, -30, -14, 15.5, wheelRot, '#1b1815', '#b9b2a8', true);
    this._drawWheel(ctx, 32, -14, 15.5, wheelRot, '#1b1815', '#b9b2a8', true);

    // Chrome exhaust pipe
    ctx.strokeStyle = '#c8c4bc';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8, -17 + compress);
    ctx.lineTo(-42, -14 + compress);
    ctx.stroke();

    // Engine block & frame
    ctx.fillStyle = '#2d2b28';
    ctx.beginPath();
    ctx.roundRect(-12, -31 + compress, 28, 18, 4);
    ctx.fill();
    // Cooling fins
    ctx.fillStyle = '#75716b';
    for (let f = 0; f < 4; f++) {
      ctx.fillRect(-8, -29 + f * 3.5 + compress, 18, 1.5);
    }

    // Front telescopic fork
    ctx.strokeStyle = '#b4b0a8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(32, -14);
    ctx.lineTo(22, -46 + compress);
    ctx.stroke();

    // Rear mudguard & taillight
    ctx.fillStyle = '#262320';
    ctx.beginPath();
    ctx.arc(-30, -14, 18, Math.PI * 1.15, Math.PI * 1.72);
    ctx.stroke();
    ctx.fillStyle = '#e03a28';
    ctx.fillRect(-43, -33 + compress, 5, 6);

    // Classic crimson fuel tank with gold pinstripe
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

    // Ribbed black seat
    ctx.fillStyle = '#211f1d';
    ctx.beginPath();
    ctx.roundRect(-36, -36 + compress, 34, 8, [4, 2, 2, 4]);
    ctx.fill();

    // Round headlamp & handlebars
    ctx.fillStyle = '#33302c';
    ctx.beginPath();
    ctx.arc(31, -40 + compress, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5cf';
    ctx.beginPath();
    ctx.arc(34, -40 + compress, 4.2, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.fill();
    // Handlebar stem & grip
    ctx.strokeStyle = '#262422';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(22, -46 + compress);
    ctx.lineTo(15, -54 + compress);
    ctx.stroke();

    // Rider! (lean forward subtly with throttle/speed)
    const lean = player.lean;
    // Denim leg & boot on peg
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

    // Fluttering scarf edge
    const flutter = Math.sin(time * (14 + speedPx * 0.02)) * 5;
    ctx.strokeStyle = '#e07a2c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-14 + lean * 8, -64 + compress);
    ctx.quadraticCurveTo(-28, -61 + flutter + compress, -42, -55 - flutter * 0.6 + compress);
    ctx.stroke();

    // Torso jacket (olive-khaki realistic casual jacket)
    ctx.save();
    ctx.translate(-14, -38 + compress);
    ctx.rotate(0.28 + lean * 0.25);
    ctx.fillStyle = '#4c5742';
    ctx.beginPath();
    ctx.roundRect(-9, -28, 19, 30, 7);
    ctx.fill();
    // Backpack strap
    ctx.strokeStyle = '#2c241d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(2, -26);
    ctx.lineTo(4, -4);
    ctx.stroke();
    // Small backpack
    ctx.fillStyle = '#36322d';
    ctx.beginPath();
    ctx.roundRect(-16, -25, 11, 21, 4);
    ctx.fill();

    // Rider arm reaching to handlebar
    ctx.strokeStyle = '#4c5742';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(3, -21);
    ctx.lineTo(15, -14);
    ctx.lineTo(28, -14 - lean * 4);
    ctx.stroke();

    // Helmet & dark visor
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
    // Visor glint
    ctx.fillStyle = 'rgba(255, 240, 200, 0.38)';
    ctx.fillRect(8, -41, 4, 2);

    ctx.restore();

    // Subtle warning smoke if bike health is low (<35)
    if (health < 35 && Math.random() < 0.25) {
      // handled in particles by game loop too
    }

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
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha * p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (p.grow ? 1 + (1 - alpha) * 1.4 : alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawFloatingTexts(ctx, texts) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of texts) {
      const a = Math.max(0, Math.min(1, t.life / t.maxLife));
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

  _drawAtmosphere(ctx, w, h, speedPx, time, damageFlash, hitFlash) {
    // High-speed subtle wind lines
    if (speedPx > 380) {
      const intensity = Math.min(1, (speedPx - 380) / 360);
      ctx.strokeStyle = `rgba(255, 244, 222, ${0.14 * intensity})`;
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 6; i++) {
        const y = ((i * 127 + 60) % h);
        const len = 45 + ((i * 31) % 60);
        const x = w - (((time * (650 + i * 80) + i * 240) % (w + 180)) - 90);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + len, y);
        ctx.stroke();
      }
    }

    // Subtle warm edge vignette
    const vg = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.35, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(20, 12, 6, 0.34)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);

    // Damage crimson flash
    if (damageFlash > 0.01) {
      const dg = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
      dg.addColorStop(0, 'rgba(200, 34, 22, 0)');
      dg.addColorStop(1, `rgba(198, 32, 20, ${damageFlash * 0.58})`);
      ctx.fillStyle = dg;
      ctx.fillRect(0, 0, w, h);
    }

    // Brief warm impact pop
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
