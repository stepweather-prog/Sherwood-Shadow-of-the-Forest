export function drawHUD(ctx, game, viewW, viewH) {
  if (game.state !== 'playing' && game.state !== 'paused') return;
  ctx.fillStyle = '#000000';
  ctx.font = '14px sans-serif';
  const lvl = game.level;
  const cfg = lvl.config;
  ctx.fillText(cfg.id + '  ' + cfg.name + '  [' + game.difficultyInfo().label + ']', 12, 20);
  ctx.fillText('HP: ' + Math.round(lvl.player.hp), 12, 40);
}

export function drawMenu(ctx, game, viewW, viewH, bg) {
  if (bg && bg.width) {
    const s = Math.max(viewW / bg.width, viewH / bg.height);
    const dw = bg.width * s, dh = bg.height * s;
    ctx.drawImage(bg, (viewW - dw) / 2, (viewH - dh) / 2, dw, dh);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, viewW, viewH);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, viewW, viewH);
  }
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#F5E6B8';
  ctx.font = 'bold 32px sans-serif';
  ctx.fillText('ШЕРВУД: ТЕНЬ ЛЕСА', viewW / 2, viewH / 2 - 60);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '16px sans-serif';
  ctx.fillText('Платформер-лучник. 5 актов × 5 частей.', viewW / 2, viewH / 2 - 20);
  ctx.fillText('Нажмите Enter или тапните по экрану для выбора акта', viewW / 2, viewH / 2 + 20);
  const diffs = ['1 — Лёгкая', '2 — Средняя', '3 — Кошмар'];
  ctx.font = '15px sans-serif';
  const cur = game.difficultyInfo();
  ctx.fillStyle = '#8FD0FF';
  ctx.fillText('Сложность: ' + cur.label + ' (урон врагов ×' + cur.mul + ')', viewW / 2, viewH / 2 + 58);
  ctx.fillStyle = '#E0E0E0';
  ctx.fillText(diffs.join('   '), viewW / 2, viewH / 2 + 84);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#8FD0FF';
  ctx.fillText('Тап по строке сложности — выбрать', viewW / 2, viewH / 2 + 108);
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawActSelect(ctx, game, viewW, viewH) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.fillStyle = '#0D0D0D';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Выберите акт', viewW / 2, 60);
  ctx.font = '16px sans-serif';
  const acts = game.acts();
  acts.forEach((a, i) => {
    const y = 120 + i * 40;
    const sel = i + 1 === game.selectedAct;
    ctx.fillStyle = sel ? '#1E6FBF' : '#0D0D0D';
    ctx.fillText((i + 1) + '. ' + a.name, viewW / 2, y);
  });
  ctx.fillStyle = '#555';
  ctx.fillText('Стрелки вверх/вниз + Enter или тап по строке; тап внизу — назад', viewW / 2, viewH - 40);
  ctx.textAlign = 'left';
}

export function drawPartSelect(ctx, game, viewW, viewH) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.fillStyle = '#0D0D0D';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Акт ' + game.selectedAct + ' — выберите часть', viewW / 2, 60);
  ctx.font = '16px sans-serif';
  const parts = game.parts(game.selectedAct);
  parts.forEach((p, i) => {
    const y = 120 + i * 40;
    const sel = i === game.selectedPart;
    ctx.fillStyle = sel ? '#1E6FBF' : '#0D0D0D';
    ctx.fillText((i + 1) + '. ' + p.name, viewW / 2, y);
  });
  ctx.fillStyle = '#555';
  ctx.fillText('Стрелки вверх/вниз + Enter или тап по строке; тап внизу — назад', viewW / 2, viewH - 40);
  ctx.textAlign = 'left';
}

export function drawComplete(ctx, game, viewW, viewH) {
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.fillStyle = '#0D0D0D';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Уровень пройден!', viewW / 2, viewH / 2 - 20);
  ctx.font = '16px sans-serif';
  ctx.fillText('Enter или тап — следующая часть; тап справа сверху — меню', viewW / 2, viewH / 2 + 20);
  ctx.textAlign = 'left';
}

export function drawFailed(ctx, game, viewW, viewH) {
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.fillStyle = '#B03030';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Вы погибли', viewW / 2, viewH / 2 - 20);
  ctx.fillStyle = '#0D0D0D';
  ctx.font = '16px sans-serif';
  ctx.fillText('R или тап — повторить; тап справа сверху — меню', viewW / 2, viewH / 2 + 20);
  ctx.textAlign = 'left';
}
