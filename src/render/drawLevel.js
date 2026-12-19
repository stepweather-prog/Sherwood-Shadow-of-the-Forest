import { ACT_ASSETS } from '../data/assetManifest.js';
import { loadImage } from '../core/assets.js';

// Act 1 tile mapping (paths relative to project root)
export const ACT1_TILES = {
  ground: 'decor/assets/act1/Лист А Тайлсет геометрии (Пол, стены, ск_001.png',
  platform: 'decor/assets/act1/Лист А Тайлсет геометрии (Пол, стены, ск_004.png',
  platform2: 'decor/assets/act1/Лист А Тайлсет геометрии (Пол, стены, ск_000.png',
  seam: 'decor/assets/act1/Лист А Тайлсет геометрии (Пол, стены, ск_003.png',
  bridge: 'decor/assets/act1/АКТ 1. Опушка, Вырубка и Затопленные Шах_003.png',
};
export const ACT2_TILES = {
  ground: 'decor/assets/act2/Лист 2А Тайлсет болот и склепов (Геометр_000.png',
  platform: 'decor/assets/act2/Лист 2А Тайлсет болот и склепов (Геометр_003.png',
  platform2: 'decor/assets/act2/Лист 2А Тайлсет болот и склепов (Геометр_002.png',
  seam: 'decor/assets/act2/Лист 2А Тайлсет болот и склепов (Геометр_001.png',
  bridge: 'decor/assets/act2/Лист 2.1 Платформы и мосты топей (Mire  _001.png',
};
export const ACT3_TILES = {
  ground: 'decor/assets/act3/Лист 3А Тайлсет гигантских корней и плот_000.png',
  platform: 'decor/assets/act3/Лист 3А Тайлсет гигантских корней и плот_002.png',
  platform2: 'decor/assets/act3/Лист 3А Тайлсет гигантских корней и плот_001.png',
  seam: 'decor/assets/act3/Лист 3А Тайлсет гигантских корней и плот_003.png',
  bridge: 'decor/assets/act3/Лист 3В Подвесные мосты и преграды для Т_000.png',
};
export const ACT4_TILES = {
  ground: 'decor/assets/act4/Лист 4А Тайлсет базальтовых плит и клето_000.png',
  platform: 'decor/assets/act4/Лист 4А Тайлсет базальтовых плит и клето_004.png',
  platform2: 'decor/assets/act4/Лист 4А Тайлсет базальтовых плит и клето_002.png',
  seam: 'decor/assets/act4/Лист 4А Тайлсет базальтовых плит и клето_003.png',
  bridge: 'decor/assets/act4/АКТ 4. Великая Базальтовая Доска (Ритуал_002.png',
};
export const ACT5_TILES = {
  ground: 'decor/assets/act5/Лист 5А Тайлсет Разлома и обсидиановых п_000.png',
  platform: 'decor/assets/act5/Лист 5А Тайлсет Разлома и обсидиановых п_001.png',
  platform2: 'decor/assets/act5/Лист 5А Тайлсет Разлома и обсидиановых п_002.png',
  seam: 'decor/assets/act5/Лист 5А Тайлсет Разлома и обсидиановых п_003.png',
  bridge: 'decor/assets/act5/АКТ 5. Осквернённое Сердце и Разлом Безд_002.png',
};
export const ACT_TILES = { '1': ACT1_TILES, '2': ACT2_TILES, '3': ACT3_TILES, '4': ACT4_TILES, '5': ACT5_TILES };

export function drawLevel(ctx, level, assetsMap) {
  const actId = level.config.id ? level.config.id.charAt(0) : '1';
  const TILES = ACT_TILES[actId];
  for (const p of level.platforms) {
    if (p.path) {
      const pimg = assetsMap ? assetsMap.get(p.path) : null;
      const vx = p.vx ?? p.x, vy = p.vy ?? p.y, vw = p.vw ?? p.w, vh = p.vh ?? p.h;
      if (pimg && pimg.width > 0) {
        const fx = p.flipX ? -1 : 1, fy = p.flipY ? -1 : 1;
        if (fx < 0 || fy < 0) {
          ctx.save();
          ctx.translate(vx + (fx < 0 ? vw : 0), vy + (fy < 0 ? vh : 0));
          ctx.scale(fx, fy);
          ctx.drawImage(pimg, 0, 0, vw, vh);
          ctx.restore();
        } else {
          ctx.drawImage(pimg, vx, vy, vw, vh);
        }
      } else {
        ctx.fillStyle = '#0D0D0D';
        ctx.fillRect(vx, vy, vw, vh);
        if (p.path) loadImage(p.path).then(i => { if (i && assetsMap) assetsMap.set(p.path, i); }).catch(() => {});
      }
      continue;
    }
    const isBridge = p.type === 'bridge';
    const isOneway = p.type === 'oneway';
    const isSlope = p.type === 'slopeUp' || p.type === 'slopeDown';
    let img = null;
    let tilePath = null;
    if (TILES && assetsMap) {
      if (isBridge) {
        tilePath = TILES.bridge;
        img = assetsMap.get(tilePath);
      } else if (p.y >= 650) {
        tilePath = TILES.ground;
        img = assetsMap.get(tilePath);
      } else if (isOneway) {
        tilePath = TILES.platform2;
        img = assetsMap.get(tilePath);
      } else {
        tilePath = p.y < 400 ? TILES.platform2 : TILES.platform;
        img = assetsMap.get(tilePath);
      }
    }
    if (img && img.width > 0) {
      const tw = img.width, th = img.height;
      const scale = p.h / th;
      const drawW = tw * scale;
      const drawH = p.h;
      const seamImg = (!isBridge && !isOneway && p.y >= 650 && assetsMap && TILES) ? assetsMap.get(TILES.seam) : null;
      for (let x = p.x; x < p.x + p.w; x += drawW) {
        const w = Math.min(drawW, p.x + p.w - x);
        const srcW = (w / drawW) * tw;
        const fx = p.flipX ? -1 : 1, fy = p.flipY ? -1 : 1;
        if (fx < 0 || fy < 0) {
          ctx.save();
          ctx.translate(x + (fx < 0 ? w : 0), p.y + (fy < 0 ? drawH : 0));
          ctx.scale(fx, fy);
          ctx.drawImage(img, 0, 0, srcW, th, 0, 0, w, drawH);
          ctx.restore();
        } else {
          ctx.drawImage(img, 0, 0, srcW, th, x, p.y, w, drawH);
        }
        if (seamImg && x + drawW < p.x + p.w) {
          const sw = seamImg.width * (p.h / seamImg.height);
          const sh = p.h;
          ctx.drawImage(seamImg, x + drawW - sw / 2, p.y, sw, sh);
        }
      }
      // oneway: dashed top line to signal pass-through
      if (isOneway) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.w, p.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    } else {
      // fallback rect
      ctx.fillStyle = isBridge ? '#5a4a3a' : (isSlope ? '#3a3a3e' : '#0D0D0D');
      ctx.fillRect(p.x, p.y, p.w, p.h);
      if (assetsMap && TILES) {
        const tp = isBridge ? TILES.bridge : (p.y >= 650 ? TILES.ground : TILES.platform);
        if (!assetsMap.has(tp)) {
          loadImage(tp).then(i => { if (i) assetsMap.set(tp, i); }).catch(() => {});
        }
      }
    }
  }
  // decor (trees, towers, crystals) — back layer only
  if (level.decor) {
    for (const d of level.decor) if (!d.front) drawDecorItem(ctx, d);
  }
  // exit
  ctx.fillStyle = '#2F7F3F';
  ctx.fillRect(level.exit.x, level.exit.y, level.exit.w, level.exit.h);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '12px monospace';
  ctx.fillText('EXIT', level.exit.x + 6, level.exit.y + 20);
}

function drawDecorItem(ctx, d) {
  const w = d.w || d.img.width * (120 / d.img.height);
  const h = d.h || 120;
  if (d.flipX || d.flipY) {
    ctx.save();
    ctx.translate(d.x + (d.flipX ? w : 0), d.y + (d.flipY ? h : 0));
    ctx.scale(d.flipX ? -1 : 1, d.flipY ? -1 : 1);
    ctx.drawImage(d.img, 0, 0, w, h);
    ctx.restore();
  } else {
    ctx.drawImage(d.img, d.x, d.y, w, h);
  }
}

// foreground decor: drawn over hero/enemies
export function drawFrontDecor(ctx, level) {
  if (!level.decor) return;
  for (const d of level.decor) if (d.front) drawDecorItem(ctx, d);
}