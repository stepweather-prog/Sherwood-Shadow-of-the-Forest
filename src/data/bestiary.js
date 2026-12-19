// 23 группы бестиария (112 спрайтов). Группа назначается уровню по его id.
export const BESTIARY_GROUPS = [
  ["assets/bestiary/g01_1.png", "assets/bestiary/g01_2.png", "assets/bestiary/g01_3.png", "assets/bestiary/g01_4.png", "assets/bestiary/g01_5.png"],
  ["assets/bestiary/g02_1.png", "assets/bestiary/g02_2.png", "assets/bestiary/g02_3.png", "assets/bestiary/g02_4.png", "assets/bestiary/g02_5.png"],
  ["assets/bestiary/g03_1.png", "assets/bestiary/g03_2.png", "assets/bestiary/g03_3.png", "assets/bestiary/g03_4.png", "assets/bestiary/g03_5.png"],
  ["assets/bestiary/g04_1.png", "assets/bestiary/g04_2.png", "assets/bestiary/g04_3.png", "assets/bestiary/g04_4.png", "assets/bestiary/g04_5.png"],
  ["assets/bestiary/g05_1.png", "assets/bestiary/g05_2.png", "assets/bestiary/g05_3.png", "assets/bestiary/g05_4.png", "assets/bestiary/g05_5.png"],
  ["assets/bestiary/g06_1.png", "assets/bestiary/g06_2.png", "assets/bestiary/g06_3.png", "assets/bestiary/g06_4.png", "assets/bestiary/g06_5.png"],
  ["assets/bestiary/g07_1.png", "assets/bestiary/g07_2.png", "assets/bestiary/g07_3.png", "assets/bestiary/g07_4.png", "assets/bestiary/g07_5.png"],
  ["assets/bestiary/g08_1.png", "assets/bestiary/g08_2.png", "assets/bestiary/g08_3.png", "assets/bestiary/g08_4.png", "assets/bestiary/g08_5.png"],
  ["assets/bestiary/g09_1.png", "assets/bestiary/g09_2.png", "assets/bestiary/g09_3.png", "assets/bestiary/g09_4.png", "assets/bestiary/g09_5.png"],
  ["assets/bestiary/g10_1.png", "assets/bestiary/g10_2.png", "assets/bestiary/g10_3.png", "assets/bestiary/g10_4.png", "assets/bestiary/g10_5.png"],
  ["assets/bestiary/g11_1.png", "assets/bestiary/g11_2.png", "assets/bestiary/g11_3.png", "assets/bestiary/g11_4.png", "assets/bestiary/g11_5.png"],
  ["assets/bestiary/g12_1.png", "assets/bestiary/g12_2.png", "assets/bestiary/g12_3.png", "assets/bestiary/g12_4.png", "assets/bestiary/g12_5.png"],
  ["assets/bestiary/g13_1.png", "assets/bestiary/g13_2.png", "assets/bestiary/g13_3.png", "assets/bestiary/g13_4.png", "assets/bestiary/g13_5.png"],
  ["assets/bestiary/g14_1.png", "assets/bestiary/g14_2.png", "assets/bestiary/g14_3.png", "assets/bestiary/g14_4.png", "assets/bestiary/g14_5.png"],
  ["assets/bestiary/g15_1.png", "assets/bestiary/g15_2.png", "assets/bestiary/g15_3.png", "assets/bestiary/g15_4.png", "assets/bestiary/g15_5.png"],
  ["assets/bestiary/g16_1.png", "assets/bestiary/g16_2.png", "assets/bestiary/g16_3.png", "assets/bestiary/g16_4.png", "assets/bestiary/g16_5.png"],
  ["assets/bestiary/g17_1.png", "assets/bestiary/g17_2.png", "assets/bestiary/g17_3.png", "assets/bestiary/g17_4.png", "assets/bestiary/g17_5.png"],
  ["assets/bestiary/g18_1.png", "assets/bestiary/g18_2.png", "assets/bestiary/g18_3.png", "assets/bestiary/g18_4.png", "assets/bestiary/g18_5.png"],
  ["assets/bestiary/g19_1.png", "assets/bestiary/g19_2.png", "assets/bestiary/g19_3.png", "assets/bestiary/g19_4.png", "assets/bestiary/g19_5.png"],
  ["assets/bestiary/g20_1.png", "assets/bestiary/g20_2.png", "assets/bestiary/g20_3.png", "assets/bestiary/g20_4.png", "assets/bestiary/g20_5.png"],
  ["assets/bestiary/g21_1.png", "assets/bestiary/g21_2.png", "assets/bestiary/g21_3.png", "assets/bestiary/g21_4.png", "assets/bestiary/g21_5.png"],
  ["assets/bestiary/g22_1.png", "assets/bestiary/g22_2.png", "assets/bestiary/g22_3.png", "assets/bestiary/g22_4.png", "assets/bestiary/g22_5.png"],
  ["assets/bestiary/g23_1.png", "assets/bestiary/g23_2.png"]
];
export const ENEMY_SLOT = { melee: 0, ranged: 1, flyer: 2, tank: 3, boss: 4 };
// Индекс спрайта-босса внутри каждой группы (0-базовый). Файлы не переименовываются.
// Босс в каждой группе (0-базовый индекс; файлы не переименовываются):
//  1:Страж Разлома-Голем  2:Палач Священного Древа  3:Альфа-Гончая  4:Скелет-Некромант
//  5:Король-Лич  6:Джаггернаут  7:Кровавый Зверь Бездны  8:Многоокий Колосс
//  9:Чернокнижник  10:Король Гнили  11:Древесный Голем-Лесоруб  12:Древесный Колосс
// 13:Рогатый Голем  14:Королева Бездны  15:Болотный Голиаф  16:Обсидиановый Колосс
// 17:Ржавый Король Смолы  18:Зверь-Голиаф  19:Тролль-Берсерк  20:Химера-Вепрь
// 21:Энт-Голем  22:Древесный Титан  23:Окровавленный Палач
export const BOSS_INDICES = [4, 2, 0, 3, 2, 0, 2, 2, 1, 2, 0, 2, 2, 1, 0, 1, 3, 2, 1, 0, 1, 3, 0];
export function bestiaryGroupForLevel(levelId) {
  const m = /^(\d+)-(\d+)$/.exec(String(levelId || ''));
  if (!m) return 0;
  const act = +m[1], part = +m[2];
  return ((act - 1) * 5 + (part - 1)) % BESTIARY_GROUPS.length;
}
export function assignEnemySprites(levelId, enemies) {
  const gi = bestiaryGroupForLevel(levelId);
  const group = BESTIARY_GROUPS[gi] || [];
  if (!group.length) return [];
  const bossIdx = BOSS_INDICES[gi];
  const bossSet = new Set([bossIdx]);
  const nonBoss = group.map((_, i) => i).filter(i => !bossSet.has(i));
  const seen = {};
  return enemies.map(e => {
    if (e.sprite) return e.sprite;
    const n = seen[e.type] || 0;
    seen[e.type] = n + 1;
    if (e.type === 'boss') {
      return group[(bossIdx + Math.max(0, n)) % group.length] || group[0];
    }
    const slotBase = ({ melee: 0, ranged: 1, flyer: 2, tank: 3 })[e.type] || 0;
    if (!nonBoss.length) return group[0];
    const pos = (slotBase + n) % nonBoss.length;
    return group[nonBoss[pos]] || group[0];
  });
}
