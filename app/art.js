(function (global) {
  'use strict';

  const OUTLINE = '#4e3b31';

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawShadow(ctx, x, y, rx, ry) {
    ctx.save();
    ctx.fillStyle = 'rgba(62, 47, 40, 0.16)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHpBar(ctx, x, y, w, hp, maxHp, color, bg = 'rgba(255,250,240,0.92)') {
    if (hp >= maxHp) return;
    const ratio = Math.max(0, Math.min(1, hp / maxHp));
    const h = 6;
    ctx.save();
    roundRectPath(ctx, x - w / 2, y, w, h, 3);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();

    if (ratio > 0) {
      roundRectPath(ctx, x - w / 2 + 1, y + 1, Math.max(2, (w - 2) * ratio), h - 2, 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBackground(ctx, worldW, worldH, viewLeft, viewRight, viewTop, viewBottom, time, clouds, grassTufts) {
    // Sky spanning full viewport width
    const skyGrad = ctx.createLinearGradient(0, viewTop, 0, 210);
    skyGrad.addColorStop(0, '#cfeff7');
    skyGrad.addColorStop(0.65, '#e8f9f5');
    skyGrad.addColorStop(1, '#f7fbe9');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(viewLeft - 20, viewTop - 20, viewRight - viewLeft + 40, Math.max(240, 220 - viewTop));

    // Soft Sun
    ctx.save();
    ctx.fillStyle = 'rgba(255, 232, 145, 0.55)';
    ctx.beginPath();
    ctx.arc(worldW * 0.24, 78, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe58f';
    ctx.beginPath();
    ctx.arc(worldW * 0.24, 78, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Clouds
    for (const c of clouds) {
      const cx = ((c.x + time * c.speed) % (worldW + 400)) - 200;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(cx, c.y, c.r, 0, Math.PI * 2);
      ctx.arc(cx + c.r * 0.85, c.y - c.r * 0.2, c.r * 0.78, 0, Math.PI * 2);
      ctx.arc(cx + c.r * 1.6, c.y + c.r * 0.05, c.r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Distant rolling pastel hills
    ctx.fillStyle = '#cbead0';
    ctx.beginPath();
    ctx.moveTo(viewLeft - 40, 220);
    for (let x = viewLeft - 40; x <= viewRight + 80; x += 140) {
      const hy = 152 + Math.sin(x * 0.0045) * 24 + Math.cos(x * 0.002) * 14;
      ctx.quadraticCurveTo(x + 70, hy - 34, x + 140, hy);
    }
    ctx.lineTo(viewRight + 80, 250);
    ctx.lineTo(viewLeft - 40, 250);
    ctx.closePath();
    ctx.fill();

    // Main meadow ground extending across full viewport
    const meadowGrad = ctx.createLinearGradient(0, 175, 0, Math.max(worldH, viewBottom));
    meadowGrad.addColorStop(0, '#bce8be');
    meadowGrad.addColorStop(0.35, '#cbeecb');
    meadowGrad.addColorStop(1, '#a9dba9');
    ctx.fillStyle = meadowGrad;
    ctx.fillRect(viewLeft - 20, 175, viewRight - viewLeft + 40, Math.max(worldH, viewBottom) - 165);

    // Subtle enemy territory tint on the right
    const enemyTint = ctx.createLinearGradient(860, 0, worldW, 0);
    enemyTint.addColorStop(0, 'rgba(242, 165, 165, 0)');
    enemyTint.addColorStop(1, 'rgba(235, 162, 172, 0.25)');
    ctx.fillStyle = enemyTint;
    ctx.fillRect(860, 175, viewRight - 840, Math.max(worldH, viewBottom) - 165);

    // Distant pastel bushes along meadow edge
    ctx.save();
    for (let bx = 90; bx < worldW - 70; bx += 195) {
      const br = 18 + (bx % 7);
      ctx.fillStyle = bx > 900 ? '#b7d4b3' : '#9ed9a5';
      ctx.beginPath();
      ctx.arc(bx, 176, br, Math.PI, 0);
      ctx.arc(bx + br * 0.9, 176, br * 0.78, Math.PI, 0);
      ctx.arc(bx - br * 0.85, 176, br * 0.72, Math.PI, 0);
      ctx.fill();
    }
    ctx.restore();

    // Soft dirt battle lane path
    ctx.save();
    ctx.fillStyle = '#eddcb9';
    ctx.strokeStyle = '#d9c49e';
    ctx.lineWidth = 3;
    roundRectPath(ctx, 110, 385, worldW - 220, 96, 48);
    ctx.fill();
    ctx.stroke();

    // Inner path pebbles
    ctx.fillStyle = 'rgba(182, 152, 112, 0.25)';
    for (let px = 190; px < worldW - 190; px += 95) {
      ctx.beginPath();
      ctx.ellipse(px, 430 + Math.sin(px) * 16, 12, 5, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Swaying grass & tiny pastel flowers
    for (const g of grassTufts) {
      const sway = Math.sin(time * 2.1 + g.phase) * 2.5;
      ctx.save();
      ctx.strokeStyle = '#7ec485';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(g.x, g.y);
      ctx.quadraticCurveTo(g.x - 3, g.y - 7, g.x - 5 + sway, g.y - 12);
      ctx.moveTo(g.x + 3, g.y);
      ctx.quadraticCurveTo(g.x + 5, g.y - 8, g.x + 7 + sway, g.y - 13);
      ctx.stroke();
      if (g.flower) {
        ctx.fillStyle = g.flower;
        ctx.beginPath();
        ctx.arc(g.x + 1 + sway * 0.7, g.y - 12, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe57f';
        ctx.beginPath();
        ctx.arc(g.x + 1 + sway * 0.7, g.y - 12, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawCarrotPatch(ctx, patch, time) {
    ctx.save();
    // Soil mound
    ctx.fillStyle = patch.golden ? '#e5c17d' : '#c99f74';
    ctx.strokeStyle = '#8b6542';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(patch.x, patch.y + 4, 38, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner furrow
    ctx.fillStyle = patch.golden ? '#cfa55c' : '#b28559';
    ctx.beginPath();
    ctx.ellipse(patch.x, patch.y + 4, 28, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Draw visible carrots based on remaining amount
    const ratio = patch.amount / patch.maxAmount;
    const count = Math.max(0, Math.ceil(ratio * 5));
    const offsets = [
      [-16, -2], [0, -6], [16, -2], [-9, 7], [10, 7]
    ];

    for (let i = 0; i < count; i++) {
      const [ox, oy] = offsets[i];
      const cx = patch.x + ox;
      const cy = patch.y + oy;
      const sway = Math.sin(time * 2.5 + i + patch.x) * 1.5;

      // Leaves
      ctx.strokeStyle = '#47a85d';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 3);
      ctx.lineTo(cx - 4 + sway, cy - 12);
      ctx.moveTo(cx, cy - 3);
      ctx.lineTo(cx + 4 + sway, cy - 11);
      ctx.stroke();

      // Carrot top peeking out
      ctx.fillStyle = patch.golden ? '#ffd54f' : '#ff8c38';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 5.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Label / remaining pill
    ctx.fillStyle = 'rgba(255, 252, 245, 0.85)';
    roundRectPath(ctx, patch.x - 24, patch.y + 21, 48, 15, 7);
    ctx.fill();
    ctx.fillStyle = patch.golden ? '#9e6200' : '#6e4726';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((patch.golden ? '★' : '') + Math.ceil(patch.amount), patch.x, patch.y + 28.5);
    ctx.restore();
  }

  function drawBuilding(ctx, b, time, isSelected) {
    ctx.save();
    const bob = b.hurtFlash > 0 ? (Math.random() - 0.5) * 4 : 0;
    const x = b.x + bob;
    const y = b.y;
    const r = b.r;

    drawShadow(ctx, b.x, b.y + r * 0.72, r * 0.92, r * 0.34);

    if (isSelected) {
      ctx.save();
      ctx.strokeStyle = '#3fa264';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + r * 0.65, r * 1.15, r * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (b.range) {
        ctx.save();
        ctx.strokeStyle = 'rgba(63, 162, 100, 0.38)';
        ctx.fillStyle = 'rgba(143, 217, 168, 0.1)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.range, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.translate(x, y);
    const popScale = b.spawnAnim > 0 ? 1 + Math.sin(b.spawnAnim * Math.PI) * 0.16 : 1;
    ctx.scale(popScale, popScale);

    if (b.team === 'player') {
      if (b.kind === 'hq') {
        drawPlayerHQ(ctx, r, time, b.level);
      } else if (b.kind === 'pos') {
        drawPosWortel(ctx, r, time, b.level);
      } else if (b.kind === 'barak') {
        drawBalaiRekrut(ctx, r, time, b.level, b.autoTimer / b.autoInterval);
      } else if (b.kind === 'penahan') {
        drawPenahanWortel(ctx, r, b.level);
      } else if (b.kind === 'menara') {
        drawMenaraKetapel(ctx, r, b.aimAngle || 0, b.level);
      }
    } else {
      if (b.kind === 'enemy_hq') {
        drawEnemyHQ(ctx, r, time);
      } else {
        drawEnemyTower(ctx, r, b.aimAngle || Math.PI);
      }
    }

    if (b.hurtFlash > 0) {
      ctx.fillStyle = 'rgba(255, 90, 90, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Level badge for player structures (excluding HQ Lv1 clutter)
    if (b.team === 'player' && b.level > 1) {
      ctx.save();
      ctx.fillStyle = '#ffd970';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.6;
      roundRectPath(ctx, b.x - 16, b.y + r * 0.56, 32, 15, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = OUTLINE;
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Lv.' + b.level, b.x, b.y + r * 0.56 + 7.5);
      ctx.restore();
    }

    const hpYOffset = (b.kind === 'hq' || b.kind === 'enemy_hq') ? r * 1.48 : r + 14;
    drawHpBar(
      ctx,
      b.x,
      b.y - hpYOffset,
      Math.max(46, r * 1.45),
      b.hp,
      b.maxHp,
      b.team === 'player' ? '#58c47a' : '#e35b6d'
    );
  }

  function drawPlayerHQ(ctx, r, time, level) {
    // Cozy pastel bunny cottage HQ
    ctx.fillStyle = '#fff5e4';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    roundRectPath(ctx, -r * 0.85, -r * 0.45, r * 1.7, r * 1.15, 16);
    ctx.fill();
    ctx.stroke();

    // Curved pastel mint/peach roof
    ctx.fillStyle = level >= 3 ? '#ffd36b' : '#f7a68c';
    ctx.beginPath();
    ctx.moveTo(-r * 0.98, -r * 0.35);
    ctx.quadraticCurveTo(0, -r * 1.35, r * 0.98, -r * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute bunny ears on roof
    ctx.fillStyle = '#fff5e4';
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, -r * 0.98, r * 0.14, r * 0.34, -0.15, 0, Math.PI * 2);
    ctx.ellipse(r * 0.25, -r * 0.98, r * 0.14, r * 0.34, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffb7c5';
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, -r * 0.96, r * 0.06, r * 0.2, -0.15, 0, Math.PI * 2);
    ctx.ellipse(r * 0.25, -r * 0.96, r * 0.06, r * 0.2, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Arched wooden door
    ctx.fillStyle = '#b98359';
    roundRectPath(ctx, -r * 0.24, r * 0.1, r * 0.48, r * 0.6, 12);
    ctx.fill();
    ctx.stroke();

    // Carrot emblem
    ctx.fillStyle = '#ff9234';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.2, r * 0.12, r * 0.22, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Waving banner
    const wave = Math.sin(time * 4) * 3;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(r * 0.62, -r * 0.45);
    ctx.lineTo(r * 0.62, -r * 1.05);
    ctx.stroke();
    ctx.fillStyle = '#75d393';
    ctx.beginPath();
    ctx.moveTo(r * 0.62, -r * 1.05);
    ctx.lineTo(r * 0.98, -r * 0.92 + wave);
    ctx.lineTo(r * 0.62, -r * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function drawPosWortel(ctx, r, time) {
    // Greenhouse / farm shed
    ctx.fillStyle = '#f8f0dc';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    roundRectPath(ctx, -r * 0.8, -r * 0.35, r * 1.6, r * 1.0, 12);
    ctx.fill();
    ctx.stroke();

    // Green roof
    ctx.fillStyle = '#89d49d';
    ctx.beginPath();
    ctx.moveTo(-r * 0.92, -r * 0.25);
    ctx.lineTo(0, -r * 0.92);
    ctx.lineTo(r * 0.92, -r * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sign carrot
    const bob = Math.sin(time * 3) * 1.8;
    ctx.fillStyle = '#ff9138';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.15 + bob, 9, 14, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#47a85d';
    ctx.beginPath();
    ctx.moveTo(3, r * 0.01 + bob);
    ctx.lineTo(8, -r * 0.15 + bob);
    ctx.stroke();
  }

  function drawBalaiRekrut(ctx, r, time, level, progress) {
    // Barracks fort with pastel blue/lavender roof
    ctx.fillStyle = '#efe5d4';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    roundRectPath(ctx, -r * 0.82, -r * 0.42, r * 1.64, r * 1.08, 10);
    ctx.fill();
    ctx.stroke();

    // Battlements
    ctx.fillStyle = '#b9c8f5';
    roundRectPath(ctx, -r * 0.9, -r * 0.68, r * 1.8, r * 0.34, 6);
    ctx.fill();
    ctx.stroke();

    // Shield emblem
    ctx.fillStyle = '#ffd670';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.2);
    ctx.lineTo(r * 0.28, -r * 0.08);
    ctx.lineTo(r * 0.22, r * 0.32);
    ctx.lineTo(0, r * 0.46);
    ctx.lineTo(-r * 0.22, r * 0.32);
    ctx.lineTo(-r * 0.28, -r * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Auto-recruit progress bar underneath
    const ratio = Math.max(0, Math.min(1, progress || 0));
    roundRectPath(ctx, -r * 0.7, r * 0.72, r * 1.4, 6, 3);
    ctx.fillStyle = '#e7dccb';
    ctx.fill();
    roundRectPath(ctx, -r * 0.7, r * 0.72, r * 1.4 * ratio, 6, 3);
    ctx.fillStyle = '#7395f0';
    ctx.fill();
  }

  function drawPenahanWortel(ctx, r, level) {
    // Sturdy crate + wooden barricade
    ctx.fillStyle = '#d4a16a';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    roundRectPath(ctx, -r * 0.82, -r * 0.55, r * 1.64, r * 1.2, 10);
    ctx.fill();
    ctx.stroke();

    // Horizontal planks
    ctx.strokeStyle = '#9a6a3d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.78, -r * 0.12);
    ctx.lineTo(r * 0.78, -r * 0.12);
    ctx.moveTo(-r * 0.78, r * 0.26);
    ctx.lineTo(r * 0.78, r * 0.26);
    ctx.stroke();

    // Stored carrots peeking on top
    ctx.fillStyle = '#ff9436';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.8;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(i * 12, -r * 0.55, 7, 10, i * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawMenaraKetapel(ctx, r, aimAngle, level) {
    // Stone/wood base tower
    ctx.fillStyle = '#e7ddd0';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, r * 0.65);
    ctx.lineTo(-r * 0.54, -r * 0.45);
    ctx.lineTo(r * 0.54, -r * 0.45);
    ctx.lineTo(r * 0.72, r * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Top platform
    ctx.fillStyle = '#d6a46d';
    roundRectPath(ctx, -r * 0.7, -r * 0.64, r * 1.4, r * 0.3, 6);
    ctx.fill();
    ctx.stroke();

    // Rotating catapult spoon
    ctx.save();
    ctx.translate(0, -r * 0.58);
    ctx.rotate(aimAngle * 0.25);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.lineTo(14, -14);
    ctx.stroke();
    ctx.fillStyle = '#ff8c38';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(14, -14, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawEnemyHQ(ctx, r, time) {
    // Wolf Camp Tent / Fortress
    ctx.fillStyle = '#b48a8d';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, r * 0.68);
    ctx.lineTo(-r * 0.55, -r * 0.85);
    ctx.lineTo(0, -r * 1.1);
    ctx.lineTo(r * 0.55, -r * 0.85);
    ctx.lineTo(r * 0.95, r * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crimson canopy stripe
    ctx.fillStyle = '#e06c7b';
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.85);
    ctx.lineTo(0, -r * 1.1);
    ctx.lineTo(r * 0.55, -r * 0.85);
    ctx.lineTo(r * 0.32, r * 0.68);
    ctx.lineTo(-r * 0.32, r * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dark doorway
    ctx.fillStyle = '#472c30';
    roundRectPath(ctx, -r * 0.28, r * 0.05, r * 0.56, r * 0.63, 14);
    ctx.fill();

    // Wolf skull / emblem
    ctx.fillStyle = '#fff2ea';
    ctx.beginPath();
    ctx.arc(0, -r * 0.36, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c43b4d';
    ctx.beginPath();
    ctx.arc(-6, -r * 0.38, 2.8, 0, Math.PI * 2);
    ctx.arc(6, -r * 0.38, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Flag
    const wave = Math.sin(time * 4.5) * 3;
    ctx.strokeStyle = OUTLINE;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.1);
    ctx.lineTo(0, -r * 1.45);
    ctx.stroke();
    ctx.fillStyle = '#d94d62';
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.45);
    ctx.lineTo(-r * 0.45, -r * 1.3 + wave);
    ctx.lineTo(0, -r * 1.18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function drawEnemyTower(ctx, r) {
    ctx.fillStyle = '#9b7b82';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    roundRectPath(ctx, -r * 0.62, -r * 0.72, r * 1.24, r * 1.38, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e06c7b';
    ctx.beginPath();
    ctx.moveTo(-r * 0.78, -r * 0.58);
    ctx.lineTo(0, -r * 1.12);
    ctx.lineTo(r * 0.78, -r * 0.58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function drawUnit(ctx, u, time, isSelected) {
    ctx.save();
    const speed = Math.hypot(u.vx, u.vy);
    const moving = speed > 6;
    const hop = moving ? Math.abs(Math.sin(time * 11 + u.id)) * 5 : Math.sin(time * 3 + u.id) * 1.2;

    drawShadow(ctx, u.x, u.y + u.r * 0.85, u.r * 0.9, u.r * 0.35);

    if (isSelected) {
      ctx.save();
      ctx.strokeStyle = '#38a35d';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(u.x, u.y + u.r * 0.78, u.r * 1.25, u.r * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (u.buffTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 221, 95, 0.35)';
      ctx.beginPath();
      ctx.arc(u.x, u.y, u.r * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.translate(u.x, u.y - hop);
    const dir = u.facing >= 0 ? 1 : -1;
    ctx.scale(dir, 1);

    if (u.team === 'player') {
      drawBunnyUnit(ctx, u, time);
    } else {
      drawWolfUnit(ctx, u, time);
    }

    if (u.hurtFlash > 0) {
      ctx.fillStyle = 'rgba(255, 85, 85, 0.42)';
      ctx.beginPath();
      ctx.arc(0, 0, u.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    drawHpBar(
      ctx,
      u.x,
      u.y - u.r * 1.75 - hop,
      u.r * 2.1,
      u.hp,
      u.maxHp,
      u.team === 'player' ? '#58c47a' : '#e35b6d'
    );
  }

  function drawBunnyUnit(ctx, u, time) {
    const r = u.r;
    const earWiggle = Math.sin(time * 8 + u.id) * 0.08;
    const attackSwing = u.attackAnim > 0 ? Math.sin(u.attackAnim * Math.PI) * 0.75 : 0;

    let fur = '#fff7ee';
    let innerEar = '#ffb6c8';
    if (u.kind === 'pekerja') fur = '#fff4df';
    if (u.kind === 'pejuang') fur = '#f3f6f9';
    if (u.kind === 'pemanah') { fur = '#ede7fb'; innerEar = '#f7a9c4'; }
    if (u.kind === 'kesatria') { fur = '#ffefc7'; innerEar = '#ffa88a'; }

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;

    // Back ear
    ctx.save();
    ctx.translate(-r * 0.25, -r * 0.65);
    ctx.rotate(-0.2 + earWiggle);
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.55, r * 0.24, r * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Front ear
    ctx.save();
    ctx.translate(r * 0.18, -r * 0.65);
    ctx.rotate(0.15 - earWiggle);
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.58, r * 0.25, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = innerEar;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.55, r * 0.11, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Fluffy tail
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-r * 0.85, r * 0.25, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Chubby body
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.12, r * 0.88, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute cheeks & eyes
    ctx.fillStyle = '#ff9eb5';
    ctx.beginPath();
    ctx.ellipse(r * 0.45, r * 0.02, r * 0.16, r * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2d2320';
    ctx.beginPath();
    ctx.arc(r * 0.35, -r * 0.16, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(r * 0.39, -r * 0.2, r * 0.045, 0, Math.PI * 2);
    ctx.fill();

    // Pink nose
    ctx.fillStyle = '#ff7b9c';
    ctx.beginPath();
    ctx.arc(r * 0.66, -r * 0.04, r * 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Class gear
    if (u.kind === 'pekerja') {
      // Straw hat
      ctx.fillStyle = '#f5d27b';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.62, r * 0.72, r * 0.22, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -r * 0.7, r * 0.38, Math.PI, 0);
      ctx.fill();
      ctx.stroke();

      // Carried carrot if harvesting
      if (u.carry > 0) {
        ctx.fillStyle = '#ff8c38';
        ctx.beginPath();
        ctx.ellipse(r * 0.68, r * 0.22, r * 0.45, r * 0.22, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (u.kind === 'pejuang') {
      // Carrot sword + wooden shield
      ctx.save();
      ctx.translate(r * 0.45, r * 0.15);
      ctx.rotate(attackSwing);
      ctx.fillStyle = '#ff9838';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 0.9, -r * 0.45);
      ctx.lineTo(r * 0.75, -r * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#d39d66';
      ctx.beginPath();
      ctx.arc(r * 0.15, r * 0.28, r * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (u.kind === 'pemanah') {
      // Leaf hood + bow
      ctx.fillStyle = '#7ed195';
      ctx.beginPath();
      ctx.arc(-r * 0.08, -r * 0.3, r * 0.56, Math.PI * 0.9, Math.PI * 2.05);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#9c6334';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(r * 0.55, r * 0.08, r * 0.55, -1.1, 1.1);
      ctx.stroke();
    } else if (u.kind === 'kesatria') {
      // Golden helmet crest + heavy shield
      ctx.fillStyle = '#ffd569';
      ctx.beginPath();
      ctx.arc(0, -r * 0.22, r * 0.72, Math.PI, 0);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.translate(r * 0.4, r * 0.15);
      ctx.rotate(attackSwing);
      ctx.fillStyle = '#dbe4ee';
      roundRectPath(ctx, -3, -r * 0.9, 7, r * 0.95, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#ffd569';
      roundRectPath(ctx, -r * 0.12, -r * 0.1, r * 0.62, r * 0.78, 8);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawWolfUnit(ctx, u, time) {
    const r = u.r;
    const attackSwing = u.attackAnim > 0 ? Math.sin(u.attackAnim * Math.PI) * 0.65 : 0;

    let fur = '#9aa7b8';
    let belly = '#dce3eb';
    if (u.kind === 'rubah') { fur = '#eb936b'; belly = '#ffe5cf'; }
    if (u.kind === 'baja') { fur = '#788496'; belly = '#c5ceda'; }
    if (u.kind === 'bos') { fur = '#874c5c'; belly = '#eccad3'; }

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = u.kind === 'bos' ? 2.8 : 2.2;

    // Bushy tail
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(-r * 0.85, r * 0.15, r * 0.45, r * 0.26, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pointed wolf/fox ears
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, -r * 0.45);
    ctx.lineTo(-r * 0.15, -r * 1.15);
    ctx.lineTo(r * 0.15, -r * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(r * 0.05, -r * 0.5);
    ctx.lineTo(r * 0.38, -r * 1.18);
    ctx.lineTo(r * 0.5, -r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Body
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.1, r * 0.9, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Snout
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(r * 0.55, r * 0.08, r * 0.42, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Angry cute eyebrow + eye
    ctx.fillStyle = u.kind === 'bos' ? '#ffdd59' : '#2d2320';
    ctx.beginPath();
    ctx.arc(r * 0.35, -r * 0.16, r * 0.12, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r * 0.18, -r * 0.32);
    ctx.lineTo(r * 0.52, -r * 0.22);
    ctx.stroke();

    // Nose
    ctx.fillStyle = '#332222';
    ctx.beginPath();
    ctx.arc(r * 0.88, 0, r * 0.11, 0, Math.PI * 2);
    ctx.fill();

    // Gear
    if (u.kind === 'baja') {
      ctx.fillStyle = '#b4c0ce';
      ctx.beginPath();
      ctx.arc(0, -r * 0.2, r * 0.72, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
    } else if (u.kind === 'bos') {
      // Crown / spiked collar
      ctx.fillStyle = '#ffd569';
      ctx.beginPath();
      ctx.moveTo(-r * 0.3, -r * 0.65);
      ctx.lineTo(-r * 0.15, -r * 1.0);
      ctx.lineTo(0, -r * 0.72);
      ctx.lineTo(r * 0.18, -r * 1.02);
      ctx.lineTo(r * 0.35, -r * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    if (attackSwing !== 0) {
      ctx.save();
      ctx.translate(r * 0.6, r * 0.1);
      ctx.rotate(attackSwing);
      ctx.strokeStyle = '#ff6b7a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.6, -0.7, 0.7);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawProjectile(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y - (p.arcOffset || 0));
    ctx.rotate(Math.atan2(p.vy, p.vx));
    if (p.kind === 'carrot_arrow') {
      ctx.fillStyle = '#ff9234';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-7, -4);
      ctx.lineTo(-7, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'boulder') {
      ctx.fillStyle = '#ff8c38';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#c43b4d';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRallyFlag(ctx, x, y, time) {
    ctx.save();
    drawShadow(ctx, x, y + 6, 12, 5);
    const wave = Math.sin(time * 5) * 2.5;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, y + 5);
    ctx.lineTo(x, y - 28);
    ctx.stroke();

    ctx.fillStyle = '#ffcf5c';
    ctx.beginPath();
    ctx.moveTo(x, y - 28);
    ctx.lineTo(x + 20, y - 21 + wave);
    ctx.lineTo(x, y - 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  global.GameArt = {
    OUTLINE,
    roundRectPath,
    drawBackground,
    drawCarrotPatch,
    drawBuilding,
    drawUnit,
    drawProjectile,
    drawRallyFlag
  };
})(window);
