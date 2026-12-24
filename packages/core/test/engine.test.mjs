import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import {
  NUTRIENT_KEYS,
  NutritionEngine,
  RANKING_PRESET_IDS,
  calcMacroEnergyPct,
  inflateCompactFoodsDataset,
  scalePer100g,
} from '../dist/index.js';
import { createEngineFromDataDir, loadDataFromDir } from '../dist/node.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const realDataDir = resolve(__dirname, '..', '..', '..', 'data');

function makeNutrients(overrides = {}) {
  const base = {};
  for (const key of NUTRIENT_KEYS) base[key] = null;
  return { ...base, ...overrides };
}

const mockDri = {
  kcal: { name_zh: '能量', name_en: 'Energy', unit: 'kcal', group: 'macro', adult_ref: 2250, ref_type: 'RNI', ul: null, direction: 'neutral' },
  kj: { name_zh: '千焦', name_en: 'Energy (kJ)', unit: 'kJ', group: 'macro', adult_ref: 9414, ref_type: 'RNI', ul: null, direction: 'neutral' },
  protein_g: { name_zh: '蛋白质', name_en: 'Protein', unit: 'g', group: 'macro', adult_ref: 65, ref_type: 'RNI', ul: null, direction: 'higher_better' },
  fat_g: { name_zh: '脂肪', name_en: 'Fat', unit: 'g', group: 'macro', adult_ref: 65, ref_type: 'AMDR', ul: null, direction: 'neutral' },
  carbs_g: { name_zh: '碳水化合物', name_en: 'Carbohydrate', unit: 'g', group: 'macro', adult_ref: 300, ref_type: 'AMDR', ul: null, direction: 'neutral' },
  fiber_g: { name_zh: '膳食纤维', name_en: 'Dietary Fiber', unit: 'g', group: 'macro', adult_ref: 25, ref_type: 'AI', ul: null, direction: 'higher_better' },
  net_carbs_g: { name_zh: '净碳水', name_en: 'Net Carbs', unit: 'g', group: 'macro', adult_ref: 275, ref_type: 'AMDR', ul: null, direction: 'neutral' },
  sugar_g: { name_zh: '糖', name_en: 'Sugars', unit: 'g', group: 'macro', adult_ref: 50, ref_type: 'CAP', ul: 50, direction: 'limit' },
  water_g: { name_zh: '水分', name_en: 'Water', unit: 'g', group: 'other', adult_ref: 2500, ref_type: 'AI', ul: null, direction: 'neutral' },
  saturated_fat_g: { name_zh: '饱和脂肪', name_en: 'Saturated Fat', unit: 'g', group: 'fatty_acid', adult_ref: 20, ref_type: 'CAP', ul: null, direction: 'limit' },
  monounsaturated_fat_g: { name_zh: '单不饱和脂肪', name_en: 'MUFA', unit: 'g', group: 'fatty_acid', adult_ref: 30, ref_type: 'AMDR', ul: null, direction: 'neutral' },
  polyunsaturated_fat_g: { name_zh: '多不饱和脂肪', name_en: 'PUFA', unit: 'g', group: 'fatty_acid', adult_ref: 18, ref_type: 'AMDR', ul: null, direction: 'neutral' },
  omega3_g: { name_zh: 'Omega-3', name_en: 'Omega-3 Fatty Acids', unit: 'g', group: 'fatty_acid', adult_ref: 1.6, ref_type: 'AI', ul: null, direction: 'higher_better' },
  omega6_g: { name_zh: 'Omega-6', name_en: 'Omega-6 Fatty Acids', unit: 'g', group: 'fatty_acid', adult_ref: 10, ref_type: 'AI', ul: null, direction: 'neutral' },
  cholesterol_mg: { name_zh: '胆固醇', name_en: 'Cholesterol', unit: 'mg', group: 'fatty_acid', adult_ref: 300, ref_type: 'CAP', ul: null, direction: 'neutral' },
  vit_a_ug: { name_zh: '维生素 A', name_en: 'Vitamin A', unit: 'μg', group: 'vitamin', adult_ref: 770, ref_type: 'RNI', ul: 3000, direction: 'higher_better' },
  vit_b1_mg: { name_zh: '维生素 B1', name_en: 'Thiamin', unit: 'mg', group: 'vitamin', adult_ref: 1.4, ref_type: 'RNI', ul: null, direction: 'higher_better' },
  vit_b2_mg: { name_zh: '维生素 B2', name_en: 'Riboflavin', unit: 'mg', group: 'vitamin', adult_ref: 1.4, ref_type: 'RNI', ul: null, direction: 'higher_better' },
  vit_b3_mg: { name_zh: '烟酸(B3)', name_en: 'Niacin', unit: 'mg', group: 'vitamin', adult_ref: 15, ref_type: 'RNI', ul: 35, direction: 'higher_better' },
  vit_b5_mg: { name_zh: '泛酸(B5)', name_en: 'Pantothenic Acid', unit: 'mg', group: 'vitamin', adult_ref: 5, ref_type: 'AI', ul: null, direction: 'higher_better' },
  vit_b6_mg: { name_zh: '维生素 B6', name_en: 'Vitamin B6', unit: 'mg', group: 'vitamin', adult_ref: 1.4, ref_type: 'RNI', ul: 60, direction: 'higher_better' },
  folate_ug: { name_zh: '叶酸', name_en: 'Folate', unit: 'μg', group: 'vitamin', adult_ref: 400, ref_type: 'RNI', ul: 1000, direction: 'higher_better' },
  vit_b12_ug: { name_zh: '维生素 B12', name_en: 'Vitamin B12', unit: 'μg', group: 'vitamin', adult_ref: 2.4, ref_type: 'RNI', ul: null, direction: 'higher_better' },
  vit_c_mg: { name_zh: '维生素 C', name_en: 'Vitamin C', unit: 'mg', group: 'vitamin', adult_ref: 100, ref_type: 'RNI', ul: 2000, direction: 'higher_better' },
  vit_d_ug: { name_zh: '维生素 D', name_en: 'Vitamin D', unit: 'μg', group: 'vitamin', adult_ref: 10, ref_type: 'RNI', ul: 50, direction: 'higher_better' },
  vit_e_mg: { name_zh: '维生素 E', name_en: 'Vitamin E', unit: 'mg', group: 'vitamin', adult_ref: 14, ref_type: 'AI', ul: 700, direction: 'higher_better' },
  vit_k_ug: { name_zh: '维生素 K', name_en: 'Vitamin K', unit: 'μg', group: 'vitamin', adult_ref: 80, ref_type: 'AI', ul: null, direction: 'higher_better' },
  calcium_mg: { name_zh: '钙', name_en: 'Calcium', unit: 'mg', group: 'mineral', adult_ref: 800, ref_type: 'RNI', ul: 2000, direction: 'higher_better' },
  iron_mg: { name_zh: '铁', name_en: 'Iron', unit: 'mg', group: 'mineral', adult_ref: 12, ref_type: 'RNI', ul: 42, direction: 'higher_better' },
  zinc_mg: { name_zh: '锌', name_en: 'Zinc', unit: 'mg', group: 'mineral', adult_ref: 12, ref_type: 'RNI', ul: 40, direction: 'higher_better' },
  magnesium_mg: { name_zh: '镁', name_en: 'Magnesium', unit: 'mg', group: 'mineral', adult_ref: 330, ref_type: 'RNI', ul: null, direction: 'higher_better' },
  potassium_mg: { name_zh: '钾', name_en: 'Potassium', unit: 'mg', group: 'mineral', adult_ref: 2000, ref_type: 'AI', ul: null, direction: 'higher_better' },
  sodium_mg: { name_zh: '钠', name_en: 'Sodium', unit: 'mg', group: 'mineral', adult_ref: 1500, ref_type: 'PI_NCD', ul: 2000, direction: 'limit' },
  selenium_ug: { name_zh: '硒', name_en: 'Selenium', unit: 'μg', group: 'mineral', adult_ref: 60, ref_type: 'RNI', ul: 400, direction: 'higher_better' },
  phosphorus_mg: { name_zh: '磷', name_en: 'Phosphorus', unit: 'mg', group: 'mineral', adult_ref: 720, ref_type: 'RNI', ul: 3500, direction: 'neutral' },
  copper_mg: { name_zh: '铜', name_en: 'Copper', unit: 'mg', group: 'mineral', adult_ref: 0.8, ref_type: 'RNI', ul: 8, direction: 'higher_better' },
  manganese_mg: { name_zh: '锰', name_en: 'Manganese', unit: 'mg', group: 'mineral', adult_ref: 4.5, ref_type: 'AI', ul: 11, direction: 'higher_better' },
};

const mockFoods = {
  schema_version: '1.0.0',
  generated_at: '2026-12-20T00:00:00Z',
  sources: [{ id: 'mock', name: 'Mock Fixture', release: 'test', license: 'CC0-1.0' }],
  count: 5,
  foods: [
    {
      id: 'chicken-breast-raw',
      fdc_id: 1,
      source: 'usda_foundation',
      name_zh: '鸡胸肉（生）',
      name_en: 'Chicken, breast, raw',
      aliases_zh: ['鸡脯肉', '鸡大胸'],
      pinyin: 'ji xiong rou sheng',
      pinyin_initials: 'jxrs',
      category: 'poultry',
      origin: 'animal',
      state: 'raw',
      edible_ratio: 100,
      per_100g: makeNutrients({
        kcal: 120, kj: 502, protein_g: 22.5, fat_g: 2.6, carbs_g: 0, fiber_g: 0, net_carbs_g: 0, sugar_g: 0, water_g: 73.9,
        saturated_fat_g: 0.6, cholesterol_mg: 73, vit_b3_mg: 9.6, vit_b6_mg: 0.8, vit_b12_ug: 0.3,
        magnesium_mg: 28, potassium_mg: 334, sodium_mg: 45, selenium_ug: 22, iron_mg: 0.4, zinc_mg: 0.7,
      }),
      derived: { protein_per_100kcal: 18.8, macro_energy_pct: { carbs: 0, protein: 78.6, fat: 21.4 } },
      portions: [{ label_zh: '1 掌心', label_en: '1 palm', grams: 120, note_zh: '生重估算' }],
      tags: ['高蛋白', '优质蛋白低脂', '低钠'],
      cautions: [],
    },
    {
      id: 'salmon-atlantic-raw',
      fdc_id: 2,
      source: 'usda_foundation',
      name_zh: '三文鱼（生）',
      name_en: 'Salmon, Atlantic, raw',
      aliases_zh: ['大马哈鱼', '挪威三文鱼'],
      pinyin: 'san wen yu sheng',
      pinyin_initials: 'swys',
      category: 'seafood',
      origin: 'animal',
      state: 'raw',
      edible_ratio: 100,
      per_100g: makeNutrients({
        kcal: 208, kj: 870, protein_g: 20.4, fat_g: 13.4, carbs_g: 0, fiber_g: 0, net_carbs_g: 0, sugar_g: 0,
        omega3_g: 2.26, omega6_g: 0.9, vit_d_ug: 11, vit_b12_ug: 3.2,
        magnesium_mg: 29, potassium_mg: 363, sodium_mg: 59, selenium_ug: 36, iron_mg: 0.8,
        // vit_c_mg intentionally null (unmeasured), calcium_mg null
      }),
      derived: { protein_per_100kcal: 9.8, macro_energy_pct: { carbs: 0, protein: 40.4, fat: 59.6 } },
      portions: [{ label_zh: '1 块鱼排', label_en: '1 fillet', grams: 150, note_zh: '去皮鱼柳' }],
      tags: ['高蛋白', '富含Omega-3', '富含维D'],
      cautions: [],
    },
    {
      id: 'tomato-raw',
      fdc_id: 3,
      source: 'usda_foundation',
      name_zh: '番茄（生）',
      name_en: 'Tomato, red, ripe, raw',
      aliases_zh: ['西红柿', '洋柿子'],
      pinyin: 'fan qie sheng',
      pinyin_initials: 'fqs',
      category: 'vegetables',
      origin: 'plant',
      state: 'raw',
      edible_ratio: 97,
      per_100g: makeNutrients({
        kcal: 18, kj: 75, protein_g: 0.9, fat_g: 0.2, carbs_g: 3.9, fiber_g: 1.2, net_carbs_g: 2.7, sugar_g: 2.6,
        vit_c_mg: 13.7, folate_ug: 15, potassium_mg: 237, sodium_mg: 5, magnesium_mg: 11, calcium_mg: 10,
      }),
      derived: { protein_per_100kcal: 5, macro_energy_pct: { carbs: 74.3, protein: 17.1, fat: 8.6 } },
      portions: [{ label_zh: '1 个中等', label_en: '1 medium', grams: 150, note_zh: '约拳头大小' }],
      tags: ['低钠', '低热量'],
      cautions: [],
    },
    {
      id: 'pumpkin-seeds-dried',
      fdc_id: 4,
      source: 'usda_sr_legacy',
      name_zh: '南瓜子（干）',
      name_en: 'Seeds, pumpkin and squash seed kernels, dried',
      aliases_zh: ['白瓜子', '南瓜籽'],
      pinyin: 'nan gua zi gan',
      pinyin_initials: 'ngzg',
      category: 'nuts_seeds',
      origin: 'plant',
      state: 'dried',
      edible_ratio: 100,
      per_100g: makeNutrients({
        kcal: 559, kj: 2339, protein_g: 30.2, fat_g: 49.1, carbs_g: 10.7, fiber_g: 6.0, net_carbs_g: 4.7,
        magnesium_mg: 592, iron_mg: 8.8, zinc_mg: 7.8, potassium_mg: 809, sodium_mg: 7,
        calcium_mg: 46, folate_ug: 58, omega3_g: 0.12,
      }),
      derived: { protein_per_100kcal: 5.4, macro_energy_pct: { carbs: 7.1, protein: 19.9, fat: 73 } },
      portions: [{ label_zh: '1 小把', label_en: '1 handful', grams: 28, note_zh: '日常坚果推荐量' }],
      tags: ['高镁', '高蛋白', '高铁', '低钠', '高钾'],
      cautions: ['热量密度高'],
    },
    {
      id: 'oregano-dried',
      fdc_id: 5,
      source: 'usda_sr_legacy',
      name_zh: '牛至叶（干）',
      name_en: 'Spices, oregano, dried',
      aliases_zh: ['披萨草'],
      pinyin: 'niu zhi ye gan',
      pinyin_initials: 'nzyg',
      category: 'herbs_spices',
      origin: 'plant',
      state: 'dried',
      edible_ratio: 100,
      per_100g: makeNutrients({
        kcal: 265, kj: 1109, protein_g: 9, fat_g: 4.3, carbs_g: 68.9, fiber_g: 42.5, net_carbs_g: 26.4,
        calcium_mg: 1597, iron_mg: 36.8, magnesium_mg: 270, potassium_mg: 1260, sodium_mg: 25,
        vit_c_mg: 2.3, folate_ug: 237,
      }),
      derived: { protein_per_100kcal: 3.4, macro_energy_pct: { carbs: 78.6, protein: 10.3, fat: 11.1 } },
      portions: [{ label_zh: '1 茶匙', label_en: '1 tsp', grams: 1, note_zh: '调味量' }],
      tags: ['高纤维'],
      cautions: [],
    },
  ],
};

const mockEvidenceIndex = {
  schema_version: '1.0.0',
  updated_at: '2026-12-20T00:00:00Z',
  disclaimer_zh: '测试免责声明',
  topics: [
    {
      slug: 'magnesium-zinc-recovery',
      title: '镁与锌：运动恢复与睡眠',
      subtitle: '训练人群电解质与微量元素恢复循证解析',
      target_audiences: ['fitness', 'longevity_pa'],
      related_nutrients: ['magnesium_mg', 'zinc_mg'],
      related_categories: ['nuts_seeds', 'vegetables'],
      tldr: ['优先通过坚果种子与深绿叶菜补镁'],
      read_minutes: 4,
      citation_count: 1,
    },
  ],
};

const mockEvidenceTopics = new Map([
  [
    'magnesium-zinc-recovery',
    {
      ...mockEvidenceIndex.topics[0],
      mechanisms: [{ heading: '神经肌肉放松', body: '镁参与 ATP 合成与 GABA 调控。' }],
      practical_tips: [{ action: '每天一小把南瓜子', detail: '约 28g 即可提供显著镁摄入。' }],
      myths_busted: [{ myth: '镁吃越多睡得越香', reality: '仅在边缘缺乏时补足最有效。' }],
      food_examples: [{ name_zh: '南瓜子', why: '天然高镁原型食材' }],
      references: [
        {
          id: 'ref-1',
          authors: 'Zhang Y, et al.',
          year: 2017,
          title: 'Can Magnesium Enhance Exercise Performance?',
          journal: 'Nutrients',
          doi_or_url: 'https://doi.org/10.3390/nu9090946',
          evidence_level: 'Systematic Review',
        },
      ],
      disclaimer_zh: '测试免责声明',
    },
  ],
]);

const mockEvidenceCharter = {
  schema_version: '1.1.0',
  updated_at: '2026-12-20T00:00:00Z',
  title_zh: '透食镜 · 循证收录与文献筛选标准',
  summary_zh: '测试收录标准摘要',
  principles: [{ id: 'p1', title_zh: '去噱头与可核验', detail_zh: '呈现量化范围而非绝对口号。' }],
  evidence_pyramid: [{ tier: 1, level: 'Guideline', label_zh: '权威指南与系统综述', note_zh: '最高优先' }],
  excluded_as_human_proof_zh: '不将动物实验、体外细胞实验或个体体验作为人类饮食依据。',
};

describe('@wholefood/core NutritionEngine', () => {
  const engine = new NutritionEngine(
    mockFoods,
    mockDri,
    mockEvidenceIndex,
    mockEvidenceTopics,
    mockEvidenceCharter,
  );

  it('has zero node:* imports in browser-safe dist output', () => {
    const distDir = join(__dirname, '..', 'dist');
    const files = readdirSync(distDir).filter((f) => f.endsWith('.js') && f !== 'node.js');
    for (const file of files) {
      const content = readFileSync(join(distDir, file), 'utf-8');
      assert.equal(
        /(?:from\s+['"]node:|require\(['"]node:)/.test(content),
        false,
        `Found forbidden Node import in browser-safe file ${file}`,
      );
    }
  });

  it('supports exact, alias, pinyin, initials, English, and filtered search', () => {
    assert.equal(engine.searchFoods('西红柿').results[0].food.id, 'tomato-raw');
    assert.equal(engine.searchFoods('sanwenyu').results[0].food.id, 'salmon-atlantic-raw');
    assert.equal(engine.searchFoods('jxrs').results[0].food.id, 'chicken-breast-raw');
    assert.equal(engine.searchFoods('pumpkin seed').results[0].food.id, 'pumpkin-seeds-dried');
    assert.equal(engine.searchFoods('鸡胸 生').results[0].food.id, 'chicken-breast-raw');

    const plantOnly = engine.searchFoods('', { origin: 'plant', state: 'raw' });
    assert.equal(plantOnly.total, 1);
    assert.equal(plantOnly.results[0].food.id, 'tomato-raw');
  });

  it('scales food detail by grams and household portion while preserving null', () => {
    const byGrams = engine.getFoodDetail('salmon-atlantic-raw', 200);
    assert.ok(byGrams);
    assert.equal(byGrams.scaled.kcal, 416);
    assert.equal(byGrams.scaled.omega3_g, 4.52);
    assert.equal(byGrams.scaled.vit_c_mg, null);
    assert.ok(byGrams.unmeasured_nutrients.includes('vit_c_mg'));

    const byPortion = engine.getFoodDetail('鸡脯肉', { portionIndex: 0, count: 2 });
    assert.ok(byPortion);
    assert.equal(byPortion.match_type, 'exact_alias');
    assert.equal(byPortion.portion_used.grams, 240);
    assert.equal(byPortion.scaled.protein_g, 54);

    assert.throws(() => engine.getFoodDetail('chicken-breast-raw', { portionIndex: 99 }));
  });

  it('ranks foods cleanly, excludes nulls and spices in presets', () => {
    const vitCRanked = engine.rankFoodsByNutrient('vit_c_mg');
    assert.equal(vitCRanked.null_excluded_count, 3);
    assert.equal(vitCRanked.results[0].food.id, 'tomato-raw');

    const lowSodium = engine.rankFoodsByNutrient('sodium_mg', { order: 'asc', limit: 3 });
    assert.equal(lowSodium.results[0].food.id, 'tomato-raw');

    const highMg = engine.rankFoodsByNutrient('high_magnesium');
    assert.equal(highMg.results[0].food.id, 'pumpkin-seeds-dried');
    assert.equal(highMg.results.some((r) => r.food.id === 'oregano-dried'), false);

    const leanProtein = engine.rankFoodsByNutrient('high_protein_lean');
    assert.equal(leanProtein.results[0].food.id, 'chicken-breast-raw');

    const lowNaHighK = engine.rankFoodsByNutrient('low_sodium_high_potassium');
    assert.equal(lowNaHighK.results[0].food.id, 'pumpkin-seeds-dried');
    assert.ok(lowNaHighK.results[0].potassium_to_sodium_ratio > 100);

    for (const presetId of RANKING_PRESET_IDS) {
      const r = engine.rankFoodsByNutrient(presetId);
      assert.equal(r.preset.id, presetId);
    }
  });

  it('estimates a stateless meal and accurately tracks partial vs completely unmeasured nulls', () => {
    const meal = engine.estimateMeal([
      { foodId: 'chicken-breast-raw', grams: 150 },
      { foodId: 'tomato-raw', portionIndex: 0, count: 1 },
      { foodId: 'non-existent-food', grams: 100 },
    ]);

    assert.equal(meal.item_count, 2);
    assert.equal(meal.unresolved_items.length, 1);
    assert.equal(meal.total_grams, 300);
    assert.equal(meal.total_kcal, 207); // 180 + 27
    assert.equal(meal.totals.vit_c_mg, 20.6); // chicken null + tomato 13.7*1.5=20.55 -> 20.6
    assert.equal(meal.totals.vit_d_ug, null); // BOTH null -> MUST stay null, NEVER 0!

    const vitCGap = meal.unmeasured_summary.nutrients_with_gaps.find((g) => g.key === 'vit_c_mg');
    assert.ok(vitCGap);
    assert.equal(vitCGap.unmeasured_items_count, 1);
    assert.equal(vitCGap.measured_items_count, 1);
    assert.equal(vitCGap.is_completely_unmeasured, false);

    const vitDGap = meal.unmeasured_summary.nutrients_with_gaps.find((g) => g.key === 'vit_d_ug');
    assert.ok(vitDGap);
    assert.equal(vitDGap.is_completely_unmeasured, true);
  });

  it('supports evidence listing, filtering, search, charter, and detail lookup', () => {
    assert.equal(engine.listEvidenceTopics({ audience: 'fitness' }).length, 1);
    assert.equal(engine.listEvidenceTopics({ audience: 'pregnancy_family' }).length, 0);
    assert.equal(engine.searchEvidenceTopics('GABA').length, 1);
    const detail = engine.getEvidenceTopic('magnesium-zinc-recovery');
    assert.ok(detail);
    assert.equal(detail.references.length, 1);
    const charter = engine.getEvidenceCharter();
    assert.ok(charter);
    assert.equal(charter.schema_version, '1.1.0');
    assert.equal(charter.principles.length, 1);
  });

  it('inflates compact positional foods dataset while strictly preserving null vs 0', () => {
    const arr = NUTRIENT_KEYS.map((k) => (k === 'kcal' ? 300 : k === 'fiber_g' ? 0 : null));
    const inflated = inflateCompactFoodsDataset({
      schema_version: '1.1.0',
      generated_at: '2026-12-20T00:00:00Z',
      sources: [{ id: 'mext_2020', name: 'MEXT 2020', release: '8th', license: 'CC-BY-4.0' }],
      count: 1,
      nutrient_keys: NUTRIENT_KEYS,
      categories: ['natural_powders'],
      origins: ['plant'],
      states: ['dried'],
      source_ids: ['mext_2020'],
      foods: [
        [
          'matcha-powder',
          900001,
          0,
          '抹茶粉',
          'Matcha powder',
          ['抹茶'],
          'mo cha fen',
          'mcf',
          0,
          0,
          0,
          100,
          arr,
          [9.9, 20, 40, 40],
          [['1 茶匙', '1 tsp', 2, '冲饮']],
          ['高膳食纤维'],
          [],
          'matcha-powder',
        ],
      ],
    });
    assert.equal(inflated.count, 1);
    const f = inflated.foods[0];
    assert.equal(f.id, 'matcha-powder');
    assert.equal(f.source, 'mext_2020');
    assert.equal(f.category, 'natural_powders');
    assert.equal(f.photo_key, 'matcha-powder');
    assert.equal(f.per_100g.kcal, 300);
    assert.equal(f.per_100g.fiber_g, 0);
    assert.equal(f.per_100g.vit_d_ug, null);
    assert.deepEqual(f.portions[0], { label_zh: '1 茶匙', label_en: '1 tsp', grams: 2, note_zh: '冲饮' });
    assert.deepEqual(f.derived, {
      protein_per_100kcal: 9.9,
      macro_energy_pct: { carbs: 20, protein: 40, fat: 40 },
    });
  });

  it('keeps scalePer100g null-safe and calcMacroEnergyPct zero-safe', () => {
    const scaled = scalePer100g(makeNutrients({ protein_g: 10 }), 50);
    assert.equal(scaled.protein_g, 5);
    assert.equal(scaled.vit_d_ug, null);
    assert.deepEqual(calcMacroEnergyPct(0, 0, 0), { carbs: 0, protein: 0, fat: 0 });
  });
});

const hasRealData =
  existsSync(join(realDataDir, 'foods.json')) &&
  existsSync(join(realDataDir, 'dri-china-2023.json'));

describe('@wholefood/core real-data search ranking regressions', () => {
  it(
    'ranks canonical whole foods above derivative oils/flours/pastes/byproducts for 8 audited queries + 虾',
    { skip: hasRealData ? false : 'data/foods.json not present' },
    () => {
      const realEngine = createEngineFromDataDir(realDataDir);
      const expectations = [
        ['牛油果', (f) => f.category === 'fruits' && f.name_zh.includes('牛油果')],
        ['核桃', (f) => f.category === 'nuts_seeds' && f.name_zh.includes('核桃仁')],
        ['糙米', (f) => f.category === 'grains' && !f.name_zh.includes('粉') && f.name_zh.includes('糙米')],
        ['花生', (f) => f.category === 'legumes' && f.name_zh.includes('花生仁')],
        ['椰子', (f) => f.category === 'nuts_seeds' && f.name_zh.includes('椰子肉')],
        ['杏仁', (f) => f.category === 'nuts_seeds' && f.name_zh.includes('巴旦木（生')],
        ['酸奶', (f) => f.category === 'eggs_dairy' && f.name_zh.includes('酸奶') && !f.name_zh.includes('酸奶油')],
        ['豆腐', (f) => f.category === 'legumes' && f.name_zh.includes('豆腐') && !f.aliases_zh.includes('豆腐渣')],
        ['虾', (f) => f.category === 'seafood' && f.name_zh.includes('虾')],
        ['牛油果油', (f) => f.category === 'oils_fats' && f.name_zh.includes('牛油果油')],
        ['花生酱', (f) => f.name_zh.includes('花生酱')],
        ['糙米粉', (f) => f.name_zh.includes('糙米粉')],
      ];

      for (const [query, check] of expectations) {
        const top = realEngine.searchFoods(query, { limit: 1 }).results[0];
        assert.ok(top, `Expected a search hit for "${query}"`);
        assert.equal(
          check(top.food),
          true,
          `Unexpected #1 for "${query}": ${top.food.name_zh} [${top.food.category}|${top.food.state}] (score=${top.score})`,
        );
      }

      // Expanded Step 1 dataset checks (1,251 foods, MEXT 2020, natural_powders, distinct photo_keys)
      const expandedExpectations = [
        ['抹茶', (f) => f.category === 'natural_powders' && f.name_zh.includes('抹茶粉')],
        ['可可', (f) => f.category === 'natural_powders' && f.name_zh.includes('可可粉')],
        ['魔芋', (f) => f.category === 'natural_powders' && f.name_zh.includes('魔芋')],
        ['黄豆芽', (f) => f.photo_key === 'soybean-sprouts'],
        ['绿豆芽', (f) => f.photo_key === 'mung-bean-sprouts'],
        ['天贝', (f) => f.photo_key === 'tempeh'],
        ['纳豆', (f) => f.photo_key === 'natto'],
        ['毛豆', (f) => f.photo_key === 'edamame'],
        ['内酯豆腐', (f) => f.photo_key === 'silken-tofu'],
        ['腐竹', (f) => f.photo_key === 'fuzhu-yuba'],
        ['紫薯', (f) => f.category === 'tubers' && f.name_zh.includes('紫薯')],
        ['火龙果', (f) => f.category === 'fruits' && f.name_zh.includes('火龙果')],
        ['银耳', (f) => f.category === 'fungi_algae' && f.name_zh.includes('银耳')],
        ['秋刀鱼', (f) => f.category === 'seafood' && f.name_zh.includes('秋刀鱼')],
      ];
      for (const [query, check] of expandedExpectations) {
        const top = realEngine.searchFoods(query, { limit: 1 }).results[0];
        assert.ok(top, `Expected a search hit for "${query}"`);
        assert.equal(
          check(top.food),
          true,
          `Unexpected #1 for "${query}": ${top.food.name_zh} [${top.food.category}|${top.food.source}|${top.food.photo_key}] (score=${top.score})`,
        );
      }

      const full = loadDataFromDir(realDataDir);
      const compact = loadDataFromDir(realDataDir, { useCompact: true });
      assert.equal(compact.foodsData.count, full.foodsData.count);
      assert.deepStrictEqual(compact.foodsData.foods, full.foodsData.foods);
    },
  );
});
