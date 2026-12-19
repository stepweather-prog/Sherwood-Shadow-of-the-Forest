import { drawLevel, drawFrontDecor } from './drawLevel.js?v=5';
import { ACT_ASSETS } from '../data/assetManifest.js';
import { drawPlayer } from './drawPlayer.js?v=3';
import { drawEnemies, drawArrows } from './drawEnemies.js?v=2';
import { drawHUD, drawMenu, drawActSelect, drawPartSelect, drawComplete, drawFailed } from './drawUI.js?v=4';

const tileCache = new Map();
function getSeamlessTile(bg) {
  if (tileCache.has(bg)) return tileCache.get(bg);
  const w = bg.width, h = bg.height;
  // draw to temp canvas to read pixels
  const tmp = document.createElement('canvas');
  tmp.width = w; tmp.height = h;
  const tc = tmp.getContext('2d');
  tc.drawImage(bg, 0, 0);
  const data = tc.getImageData(0, 0, w, h).data;
  // find best seam pair: column a near left, column b near right, minimal diff
  let bestA = 0, bestB = w - 1, bestDiff = Infinity;
  for (let a = 0; a < 160; a++) {
    for (let b = w - 160; b < w; b++) {
      if (b - a < 300) continue;
      let s = 0;
      for (let y = 0; y < h; y += 2) {
        const i1 = (y * w + a) * 4;
        const i2 = (y * w + b) * 4;
        s += Math.abs(data[i1] - data[i2]) + Math.abs(data[i1+1] - data[i2+1]) + Math.abs(data[i1+2] - data[i2+2]);
      }
      if (s < bestDiff) { bestDiff = s; bestA = a; bestB = b; }
    }
  }
  const cropW = bestB - bestA;
  const canvas = document.createElement('canvas');
  canvas.width = cropW; canvas.height = h;
  const c2 = canvas.getContext('2d');
  c2.drawImage(bg, bestA, 0, cropW, h, 0, 0, cropW, h);
  // blend left/right edges so the tile seam disappears
  const blend = Math.min(24, Math.floor(cropW / 8));
  const imgData = c2.getImageData(0, 0, cropW, h);
  const d = imgData.data;
  for (let y = 0; y < h; y++) {
    for (let i = 0; i < blend; i++) {
      const t = 1 - i / (blend - 1 || 1); // 1 at outer edge, 0 inner
      const li = (y * cropW + i) * 4;
      const ri = (y * cropW + (cropW - 1 - i)) * 4;
      for (let c = 0; c < 3; c++) {
        const v = (d[li + c] + d[ri + c]) / 2;
        d[li + c] = d[li + c] * (1 - t) + v * t;
        d[ri + c] = d[ri + c] * (1 - t) + v * t;
      }
    }
  }
  c2.putImageData(imgData, 0, 0);
  tileCache.set(bg, canvas);
  return canvas;
}

export function renderFrame(ctx, game, camera, viewW, viewH, heroImg, assetsMap, enemyAssets) {
  if (game.state === 'menu') { drawMenu(ctx, game, viewW, viewH, assetsMap ? assetsMap.get('decor/стартовый экран фон.png') : null); return; }
  if (game.state === 'actSelect') { drawActSelect(ctx, game, viewW, viewH); return; }
  if (game.state === 'levelSelect') { drawPartSelect(ctx, game, viewW, viewH); return; }
  if (game.state === 'complete') {
    const lvl = game.level;
    ctx.save();
    camera.apply(ctx);
    drawLevel(ctx, lvl, assetsMap);
    drawArrows(ctx, lvl.arrows);
    drawEnemies(ctx, lvl.enemies, enemyAssets, assetsMap);
    drawPlayer(ctx, lvl.player, heroImg, assetsMap);
    drawFrontDecor(ctx, lvl);
    ctx.restore();
    drawComplete(ctx, game, viewW, viewH);
    return;
  }
  if (game.state === 'failed') {
    const lvl = game.level;
    ctx.save();
    camera.apply(ctx);
    drawLevel(ctx, lvl, assetsMap);
    drawArrows(ctx, lvl.arrows);
    drawEnemies(ctx, lvl.enemies, enemyAssets, assetsMap);
    drawPlayer(ctx, lvl.player, heroImg, assetsMap);
    drawFrontDecor(ctx, lvl);
    ctx.restore();
    drawFailed(ctx, game, viewW, viewH);
    return;
  }
  if (game.state === 'playing' || game.state === 'paused') {
    const lvl = game.level;
    camera.follow(lvl.player, lvl.width, lvl.height);
    const actKey = 'АКТ ' + (lvl.config.id ? lvl.config.id.charAt(0) : '1');
    const actAssets = ACT_ASSETS[actKey] || [];
    const bgPath = actAssets.find(p => /Задний план/i.test(p)) || actAssets[0];
    const bg = assetsMap ? assetsMap.get(bgPath) : null;
    if (bg) {
      const parallax = 0.4;
      const tile = getSeamlessTile(bg);
      const scale = viewH / tile.height;
      const bgW = Math.max(1, tile.width * scale);
      const offset = -(camera.x * parallax) % (bgW * 2);
      let i = 0;
      for (let x = offset - bgW * 2; x < viewW + bgW * 2; x += bgW) {
        if (i % 2 === 0) {
          ctx.drawImage(tile, x, 0, bgW, viewH);
        } else {
          ctx.save();
          ctx.translate(x + bgW, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(tile, 0, 0, bgW, viewH);
          ctx.restore();
        }
        i++;
      }
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, viewW, viewH);
    }
    ctx.save();
    camera.apply(ctx);
    drawLevel(ctx, lvl, assetsMap);
    drawArrows(ctx, lvl.arrows);
    drawEnemies(ctx, lvl.enemies, enemyAssets, assetsMap);
    drawPlayer(ctx, lvl.player, heroImg, assetsMap);
    drawFrontDecor(ctx, lvl);
    ctx.restore();
    drawHUD(ctx, game, viewW, viewH);
    if (game.state === 'paused') {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.fillStyle = '#0D0D0D';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Пауза (P)', viewW / 2, viewH / 2);
      ctx.textAlign = 'left';
    }
  }
}