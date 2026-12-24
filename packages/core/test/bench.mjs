import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import {
  NUTRIENT_KEYS,
  NutritionEngine,
  RANKING_PRESET_IDS,
  inflateCompactFoodsDataset,
} from '../dist/index.js';
import { loadDataFromDir } from '../dist/node.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(__dirname, '..', '..', '..', 'data');
const compactRaw = JSON.parse(readFileSync(join(dataDir, 'foods.compact.json'), 'utf-8'));
const loaded = loadDataFromDir(dataDir, { useCompact: true });

const QUERIES = [
  '牛油果', '核桃', '糙米', '花生', '椰子', '杏仁', '酸奶', '豆腐', '虾', '鸡胸肉',
  '三文鱼', '西兰花', '西红柿', '番茄', '菠菜', '土豆', '红薯', '紫薯', '牛奶', '鸡蛋',
  '抹茶', '可可', '魔芋', '黄豆芽', '绿豆芽', '天贝', '纳豆', '毛豆', '腐竹', '内酯豆腐',
  '火龙果', '银耳', '秋刀鱼', '带鱼', '皮蛋', 'sanwenyu', 'jxrs', 'ngz', 'mcf', 'xlh',
  'salmon', 'broccoli', 'avocado', 'chicken raw', 'beef cooked', 'tofu', 'egg', 'oat',
  '鸡胸 熟', '低钠',
];

const sampleFoods = loaded.foodsData.foods;
const meal5 = [0, 50, 120, 300, 600].map((i) => ({ foodId: sampleFoods[i].id, grams: 120 }));
const meal10 = [0, 50, 120, 240, 360, 480, 600, 720, 840, 960].map((i) => ({
  foodId: sampleFoods[i].id,
  grams: 80 + (i % 5) * 20,
}));
const detailIds = Array.from({ length: 100 }, (_, i) => sampleFoods[i * 12].id);

let sink = 0;
function bench(name, fn, iterations, warmup = 10) {
  for (let i = 0; i < warmup; i += 1) fn();
  const t0 = performance.now();
  for (let i = 0; i < iterations; i += 1) fn();
  const ms = performance.now() - t0;
  const usPerOp = (ms * 1000) / iterations;
  const opsPerSec = Math.round((iterations / ms) * 1000);
  console.log(
    `${name.padEnd(38)} ${usPerOp.toFixed(1).padStart(9)} μs/op  ${String(opsPerSec).padStart(9)} ops/s  (${ms.toFixed(1)} ms / ${iterations} iters)`,
  );
  return { name, usPerOp, opsPerSec, ms };
}

console.log(`=== @wholefood/core Benchmark (${loaded.foodsData.count} foods, ${NUTRIENT_KEYS.length} nutrients) ===`);
const engine = new NutritionEngine(
  loaded.foodsData,
  loaded.driData,
  loaded.evidenceIndex,
  loaded.evidenceTopics,
  loaded.evidenceCharter,
);

const results = [
  bench('inflateCompactFoodsDataset (1253)', () => {
    sink += inflateCompactFoodsDataset(compactRaw).count;
  }, 80, 5),
  bench('new NutritionEngine (cold init)', () => {
    const e = new NutritionEngine(
      loaded.foodsData,
      loaded.driData,
      loaded.evidenceIndex,
      loaded.evidenceTopics,
      loaded.evidenceCharter,
    );
    sink += e.foodsDataset.count;
  }, 50, 3),
  bench('searchFoods (50 diverse queries)', () => {
    for (const q of QUERIES) sink += engine.searchFoods(q, { limit: 10 }).count;
  }, 30, 3),
  bench('searchFoods (single query avg)', () => {
    sink += engine.searchFoods('三文鱼', { limit: 10 }).count;
  }, 500, 20),
  bench('rankFoods (9 presets + 3 filters)', () => {
    for (const p of RANKING_PRESET_IDS) sink += engine.rankFoodsByNutrient(p, { limit: 20 }).count;
    sink += engine.rankFoodsByNutrient('magnesium_mg', { origin: 'plant', limit: 20 }).count;
    sink += engine.rankFoodsByNutrient('sodium_mg', { order: 'asc', state: 'raw', limit: 20 }).count;
    sink += engine.rankFoodsByNutrient('vit_c_mg', { category: 'vegetables', limit: 20 }).count;
  }, 80, 5),
  bench('estimateMeal (5 items)', () => {
    sink += engine.estimateMeal(meal5).total_kcal ?? 0;
  }, 1500, 50),
  bench('estimateMeal (10 items)', () => {
    sink += engine.estimateMeal(meal10).total_kcal ?? 0;
  }, 800, 30),
  bench('getFoodDetail (100 foods w/ portion)', () => {
    for (const id of detailIds) sink += engine.getFoodDetail(id, { portionIndex: 0, count: 1 })?.scaled.kcal ?? 0;
  }, 40, 5),
];

// Keep sink observable so V8 never drops benchmark work
if (sink === -1) console.log('unreachable', sink);
if (process.env.BENCH_JSON) {
  console.log('BENCH_JSON=' + JSON.stringify(results));
}
