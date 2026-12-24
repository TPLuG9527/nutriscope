import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import {
  FOOD_CATEGORIES, FOOD_ORIGINS, FOOD_STATES, NUTRIENT_KEYS,
  RANKING_PRESET_IDS, inflateCompactFoodsDataset, roundNutrient,
} from '../dist/index.js';
import { createEngineFromDataDir, loadDataFromDir } from '../dist/node.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(__dirname, '..', '..', '..', 'data');
const loaded = loadDataFromDir(dataDir, { useCompact: true });
const engine = createEngineFromDataDir(dataDir, { useCompact: true });
const allFoods = loaded.foodsData.foods;

// Deterministic Mulberry32 PRNG for reproducible 500+ trial property checks
function makeRng(seed = 20261221) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function compactFromFoodsDataset(ds) {
  const srcIds = Array.from(new Set(ds.foods.map((f) => f.source)));
  const cats = Array.from(new Set(ds.foods.map((f) => f.category)));
  const origins = Array.from(new Set(ds.foods.map((f) => f.origin)));
  const states = Array.from(new Set(ds.foods.map((f) => f.state)));
  return {
    schema_version: ds.schema_version,
    generated_at: ds.generated_at,
    sources: ds.sources,
    count: ds.count,
    nutrient_keys: NUTRIENT_KEYS,
    categories: cats,
    origins,
    states,
    source_ids: srcIds,
    foods: ds.foods.map((f) => [
      f.id, f.fdc_id, srcIds.indexOf(f.source), f.name_zh, f.name_en,
      f.aliases_zh, f.pinyin, f.pinyin_initials,
      cats.indexOf(f.category), origins.indexOf(f.origin), states.indexOf(f.state),
      f.edible_ratio,
      NUTRIENT_KEYS.map((k) => f.per_100g[k]),
      [f.derived.protein_per_100kcal, f.derived.macro_energy_pct.carbs, f.derived.macro_energy_pct.protein, f.derived.macro_energy_pct.fat],
      f.portions.map((p) => [p.label_zh, p.label_en, p.grams, p.note_zh]),
      f.tags, f.cautions, ...(f.photo_key ? [f.photo_key] : []),
    ]),
  };
}

function decimalTolForKey(key) {
  if (['kcal', 'kj', 'sodium_mg', 'potassium_mg', 'phosphorus_mg', 'calcium_mg', 'magnesium_mg'].includes(key)) return 1.05;
  if (['omega3_g', 'omega6_g', 'vit_b1_mg', 'vit_b2_mg', 'vit_b3_mg', 'vit_b5_mg', 'vit_b6_mg', 'vit_b12_ug', 'vit_d_ug', 'vit_e_mg', 'vit_k_ug', 'iron_mg', 'zinc_mg', 'selenium_ug', 'copper_mg', 'manganese_mg'].includes(key)) return 0.02;
  return 0.15;
}

describe('Principal-Engineer Property & Invariant Suite', () => {
  it('P1: No derivative hijack across 16 base whole-food queries (+ natural_powders & explicit derivatives)', () => {
    const derivativeTerms = ['油', '面粉', '粉', '酱', '渣', '糠', '酸奶油'];
    const baseWholeFoods = [
      '牛油果', '核桃', '糙米', '花生', '椰子', '杏仁', '酸奶', '豆腐',
      '芝麻', '亚麻籽', '紫苏籽', '南瓜子', '葵花籽', '大豆', '燕麦', '玉米',
    ];
    for (const q of baseWholeFoods) {
      const top = engine.searchFoods(q, { limit: 1 }).results[0];
      assert.ok(top, `Missing result for "${q}"`);
      assert.notEqual(top.food.category, 'oils_fats', `Oil hijacked "${q}" → ${top.food.name_zh}`);
      for (const term of derivativeTerms) {
        const isSelfSubstring = q.includes(term);
        assert.equal(
          (!isSelfSubstring && top.food.name_zh.includes(term)) ||
            top.food.name_zh.includes(`${q}${term}`) ||
            top.food.aliases_zh.some((a) => a === `${q}${term}`),
          false,
          `Derivative "${term}" hijacked "${q}" → ${top.food.name_zh}`,
        );
      }
    }
    for (const q of ['抹茶', '可可', '魔芋', '乳清蛋白']) {
      const top = engine.searchFoods(q, { limit: 1 }).results[0];
      assert.equal(top.food.category, 'natural_powders', `Expected natural_powders for "${q}", got ${top.food.name_zh}`);
    }
    assert.ok(engine.searchFoods('牛油果油', { limit: 1 }).results[0].food.name_zh.includes('牛油果油'));
    assert.ok(engine.searchFoods('花生酱', { limit: 1 }).results[0].food.name_zh.includes('花生酱'));
    assert.ok(engine.searchFoods('糙米粉', { limit: 1 }).results[0].food.name_zh.includes('糙米粉'));
  });

  it('P2: Exhaustive Self-Retrieval Invariant across ALL 1,253 foods (id & name_zh)', () => {
    const idMisses = [];
    const nameMisses = [];
    for (const food of allFoods) {
      const byId = engine.searchFoods(food.id, { limit: 5 }).results;
      if (!byId.length || byId[0].score !== byId.find((r) => r.food.id === food.id)?.score) {
        idMisses.push(`${food.id} => ${byId[0]?.food.id ?? 'NONE'}`);
      }
      const byName = engine.searchFoods(food.name_zh, { limit: 5 }).results;
      const topScore = byName[0]?.score;
      const match = byName.find((r) => r.food.id === food.id);
      if (!match || match.score < topScore) {
        nameMisses.push(`${food.name_zh} (${food.id}) => ${byName[0]?.food.name_zh ?? 'NONE'} (${byName[0]?.food.id ?? 'NONE'})`);
      }
    }
    assert.deepEqual(idMisses, [], `Self-retrieval id counterexamples (${idMisses.length}): ${idMisses.slice(0, 10).join('; ')}`);
    assert.deepEqual(nameMisses, [], `Self-retrieval name_zh counterexamples (${nameMisses.length}): ${nameMisses.slice(0, 10).join('; ')}`);
  });

  it('P3: Compact Bijection across ALL 1,253 real foods + 500 randomized synthetic foods', () => {
    const full = loadDataFromDir(dataDir);
    assert.deepStrictEqual(loaded.foodsData.foods, full.foodsData.foods);

    const rng = makeRng(101);
    const synFoods = Array.from({ length: 500 }, (_, i) => {
      const per_100g = {};
      for (const k of NUTRIENT_KEYS) {
        const r = rng();
        per_100g[k] = r < 0.25 ? null : r < 0.4 ? 0 : Math.round(rng() * 10000) / 100;
      }
      const item = {
        id: `syn-${i}`, fdc_id: 100000 + i,
        source: i % 2 === 0 ? 'usda_sr_legacy' : 'mext_2020',
        name_zh: `测试食物${i}`, name_en: `Synthetic Food ${i}`,
        aliases_zh: i % 3 === 0 ? [] : [`别名${i}`],
        pinyin: `ce shi ${i}`, pinyin_initials: `cs${i}`,
        category: FOOD_CATEGORIES[Math.floor(rng() * FOOD_CATEGORIES.length)],
        origin: FOOD_ORIGINS[Math.floor(rng() * FOOD_ORIGINS.length)],
        state: FOOD_STATES[Math.floor(rng() * FOOD_STATES.length)],
        edible_ratio: 1 + Math.floor(rng() * 100),
        per_100g,
        derived: { protein_per_100kcal: rng() < 0.2 ? null : Math.round(rng() * 250) / 10, macro_energy_pct: { carbs: 30, protein: 40, fat: 30 } },
        portions: [{ label_zh: '1 份', label_en: '1 serving', grams: 10 + Math.floor(rng() * 200), note_zh: i % 2 === 0 ? '' : '说明' }],
        tags: i % 2 === 0 ? [] : ['测试'],
        cautions: i % 3 === 0 ? [] : ['提示'],
      };
      if (i % 4 !== 0) item.photo_key = `syn-pk-${i % 100}`;
      return item;
    });
    const synDs = { schema_version: '1.1.0', generated_at: '2026-12-21T00:00:00Z', sources: [], count: 500, foods: synFoods };
    const inflated = inflateCompactFoodsDataset(compactFromFoodsDataset(synDs));
    assert.deepStrictEqual(inflated, synDs);
  });

  it('P4: Meal Estimator Algebraic Properties (500+ randomized trials: Additivity, Homogeneity, Commutativity, Null Monoid)', () => {
    const rng = makeRng(424242);
    const nFoods = allFoods.length;

    // 500 Additivity trials: estimateMeal([A(g1), A(g2)]) == estimateMeal([A(g1+g2)])
    for (let t = 0; t < 500; t += 1) {
      const f = allFoods[Math.floor(rng() * nFoods)];
      const g1 = Math.round((1 + rng() * 150) * 10) / 10;
      const g2 = Math.round((1 + rng() * 150) * 10) / 10;
      const split = engine.estimateMeal([{ foodId: f.id, grams: g1 }, { foodId: f.id, grams: g2 }]);
      const merged = engine.estimateMeal([{ foodId: f.id, grams: Math.round((g1 + g2) * 10) / 10 }]);
      for (const k of NUTRIENT_KEYS) {
        const a = split.totals[k], b = merged.totals[k];
        if (a === null || b === null) assert.equal(a, b, `Null mismatch additivity ${f.id} ${k}`);
        else assert.ok(Math.abs(a - b) <= decimalTolForKey(k), `Additivity diff ${f.id} ${k}: ${a} vs ${b}`);
      }
    }

    // 500 Positive Homogeneity + Commutativity trials
    for (let t = 0; t < 500; t += 1) {
      const count = 2 + Math.floor(rng() * 4);
      const items = Array.from({ length: count }, () => ({
        foodId: allFoods[Math.floor(rng() * nFoods)].id,
        grams: Math.round((10 + rng() * 120) * 10) / 10,
      }));
      const kScale = 0.5 + Math.floor(rng() * 4) * 0.5;
      const base = engine.estimateMeal(items);
      const scaled = engine.estimateMeal(items.map((x) => ({ ...x, grams: x.grams * kScale })));
      const shuffled = engine.estimateMeal([...items].reverse());

      for (const key of NUTRIENT_KEYS) {
        const bv = base.totals[key], sv = scaled.totals[key], rv = shuffled.totals[key];
        assert.equal(bv === null, rv === null);
        if (bv !== null) {
          assert.ok(Math.abs(bv - rv) <= decimalTolForKey(key), `Commutativity ${key}: ${bv} vs ${rv}`);
          const expected = roundNutrient(bv * kScale, key);
          const tol = Math.max(decimalTolForKey(key) * (kScale + 1), Math.abs(expected) * 0.015);
          assert.ok(Math.abs(sv - expected) <= tol, `Homogeneity k=${kScale} ${key}: ${sv} vs ${expected}`);
          assert.ok(Number.isFinite(sv));
        }
      }
    }

    // Strict Null Monoid & zero-safety (grams=0, null⊕null=null, x⊕null=x, 0⊕0=0)
    const fWithNulls = allFoods.find((f) => f.per_100g.vit_c_mg === null && f.per_100g.kcal !== null);
    const fWithZero = allFoods.find((f) => f.per_100g.fiber_g === 0);
    const fWithVitC = allFoods.find((f) => f.per_100g.vit_c_mg !== null && f.per_100g.vit_c_mg > 5);
    assert.ok(fWithNulls && fWithZero && fWithVitC);

    const nn = engine.estimateMeal([{ foodId: fWithNulls.id, grams: 100 }, { foodId: fWithNulls.id, grams: 100 }]);
    assert.equal(nn.totals.vit_c_mg, null);
    assert.equal(nn.unmeasured_summary.nutrients_with_gaps.find((g) => g.key === 'vit_c_mg').is_completely_unmeasured, true);

    const xn = engine.estimateMeal([{ foodId: fWithVitC.id, grams: 100 }, { foodId: fWithNulls.id, grams: 100 }]);
    const vitCDetail = xn.nutrients.find((n) => n.key === 'vit_c_mg');
    assert.equal(vitCDetail.unmeasured_items_count, 1);
    assert.equal(vitCDetail.is_partial, true);
    assert.equal(xn.totals.vit_c_mg, roundNutrient(fWithVitC.per_100g.vit_c_mg, 'vit_c_mg'));

    const zz = engine.estimateMeal([{ foodId: fWithZero.id, grams: 100 }, { foodId: fWithZero.id, grams: 100 }]);
    const fiberDetail = zz.nutrients.find((n) => n.key === 'fiber_g');
    assert.equal(zz.totals.fiber_g, 0);
    assert.equal(fiberDetail.is_partial, false);

    const zeroGrams = engine.estimateMeal([{ foodId: fWithVitC.id, grams: 0 }]);
    assert.equal(zeroGrams.total_kcal, 0);
    assert.deepEqual(zeroGrams.macro_energy_pct, { carbs: 0, protein: 0, fat: 0 });
    assert.equal(zeroGrams.protein_per_100kcal, null);
    for (const k of NUTRIENT_KEYS) {
      const v = zeroGrams.totals[k];
      assert.ok(v === null || Number.isFinite(v), `Non-finite on grams=0 for ${k}`);
    }
  });

  it('P5: Exhaustive Ranking Soundness & Item Conservation (37 nutrients × desc/asc + 9 presets)', () => {
    for (const key of NUTRIENT_KEYS) {
      for (const order of ['desc', 'asc']) {
        const res = engine.rankFoodsByNutrient(key, { order, limit: allFoods.length + 10 });
        assert.equal(
          res.total_matched + res.null_excluded_count,
          allFoods.length,
          `Conservation broken for ${key} (${order})`,
        );
        for (let i = 0; i < res.results.length; i += 1) {
          const cur = res.results[i];
          assert.ok(cur.value !== null && Number.isFinite(cur.value));
          if (i > 0) {
            const prev = res.results[i - 1];
            assert.ok(
              order === 'desc' ? prev.metric_value >= cur.metric_value : prev.metric_value <= cur.metric_value,
              `Non-monotonic rank for ${key} (${order}) at ${i}`,
            );
          }
        }
      }
    }

    for (const presetId of RANKING_PRESET_IDS) {
      const res = engine.rankFoodsByNutrient(presetId, { limit: allFoods.length + 10 });
      assert.ok(res.results.length > 0, `Empty preset ${presetId}`);
      for (let i = 1; i < res.results.length; i += 1) {
        assert.ok(res.results[i - 1].metric_value >= res.results[i].metric_value, `Non-monotonic preset ${presetId}`);
      }
      assert.ok(res.results.every((r) => r.value !== null && Number.isFinite(r.metric_value)));
    }
  });

  it('P6: Isomorphic Isolation Guard (zero node:, require(, process. in browser dist/*.js)', () => {
    const distDir = join(__dirname, '..', 'dist');
    const files = readdirSync(distDir).filter((f) => f.endsWith('.js') && f !== 'node.js');
    assert.ok(files.length >= 5);
    for (const file of files) {
      const code = readFileSync(join(distDir, file), 'utf-8');
      assert.equal(/node:|require\(|\bprocess\./.test(code), false, `Forbidden Node reference in dist/${file}`);
    }
  });
});
