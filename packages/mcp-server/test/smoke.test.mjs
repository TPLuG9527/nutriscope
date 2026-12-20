import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { NUTRIENT_KEYS } from '@wholefood/core';

const __dirname = dirname(fileURLToPath(import.meta.url));
const serverBin = resolve(__dirname, '..', 'dist', 'index.js');
const realDataDir = resolve(__dirname, '..', '..', '..', 'data');

function makeFixtureDir() {
  const dir = mkdtempSync(join(tmpdir(), 'wholefood-mcp-test-'));
  mkdirSync(join(dir, 'evidence', 'topics'), { recursive: true });

  const makeNutrients = (overrides = {}) => {
    const out = {};
    for (const k of NUTRIENT_KEYS) out[k] = null;
    return { ...out, ...overrides };
  };

  const dri = {};
  for (const k of NUTRIENT_KEYS) {
    dri[k] = {
      name_zh: k,
      name_en: k,
      unit: k.endsWith('_mg') ? 'mg' : k.endsWith('_ug') ? 'μg' : k.endsWith('_g') ? 'g' : 'kcal',
      group: k.includes('vit_') || k === 'folate_ug' ? 'vitamin' : k.endsWith('_mg') || k.endsWith('_ug') ? 'mineral' : 'macro',
      adult_ref: 100,
      ref_type: 'RNI',
      ul: null,
      direction: k === 'sodium_mg' ? 'limit' : 'higher_better',
    };
  }

  const foods = {
    schema_version: '1.0.0',
    generated_at: '2026-12-20T00:00:00Z',
    sources: [{ id: 'mock', name: 'Mock', release: '1', license: 'CC0-1.0' }],
    count: 2,
    foods: [
      {
        id: 'egg-whole-raw',
        fdc_id: 101,
        source: 'usda_foundation',
        name_zh: '鸡蛋（生）',
        name_en: 'Egg, whole, raw',
        aliases_zh: ['全蛋'],
        pinyin: 'ji dan sheng',
        pinyin_initials: 'jds',
        category: 'eggs_dairy',
        origin: 'animal',
        state: 'raw',
        edible_ratio: 88,
        per_100g: makeNutrients({
          kcal: 143, kj: 598, protein_g: 12.6, fat_g: 9.5, carbs_g: 0.7, fiber_g: 0, net_carbs_g: 0.7,
          cholesterol_mg: 372, vit_d_ug: 2.0, vit_b12_ug: 0.89, magnesium_mg: 12, potassium_mg: 138, sodium_mg: 142,
        }),
        derived: { protein_per_100kcal: 8.8, macro_energy_pct: { carbs: 2, protein: 36.3, fat: 61.7 } },
        portions: [{ label_zh: '1 个中等', label_en: '1 large egg', grams: 50, note_zh: '去壳可食部约 50g' }],
        tags: ['高蛋白'],
        cautions: [],
      },
      {
        id: 'broccoli-raw',
        fdc_id: 102,
        source: 'usda_foundation',
        name_zh: '西兰花（生）',
        name_en: 'Broccoli, raw',
        aliases_zh: ['绿花菜'],
        pinyin: 'xi lan hua sheng',
        pinyin_initials: 'xlhs',
        category: 'vegetables',
        origin: 'plant',
        state: 'raw',
        edible_ratio: 78,
        per_100g: makeNutrients({
          kcal: 34, kj: 142, protein_g: 2.8, fat_g: 0.4, carbs_g: 6.6, fiber_g: 2.6, net_carbs_g: 4.0,
          vit_c_mg: 89.2, folate_ug: 63, magnesium_mg: 21, potassium_mg: 316, sodium_mg: 33,
        }),
        derived: { protein_per_100kcal: 8.2, macro_energy_pct: { carbs: 64.1, protein: 27.2, fat: 8.7 } },
        portions: [{ label_zh: '1 碗', label_en: '1 cup', grams: 91, note_zh: '生重切块' }],
        tags: ['富含维C', '低钠', '高钾'],
        cautions: [],
      },
    ],
  };

  const index = {
    schema_version: '1.0.0',
    updated_at: '2026-12-20T00:00:00Z',
    disclaimer_zh: '科普参考，非医疗建议。',
    topics: [
      {
        slug: 'eggs-cholesterol-myth',
        title: '蛋黄与胆固醇辟谣',
        subtitle: '膳食胆固醇对大多数健康人群血脂影响有限',
        target_audiences: ['fitness', 'chronic_risk'],
        related_nutrients: ['cholesterol_mg', 'protein_g'],
        related_categories: ['eggs_dairy'],
        tldr: ['健康成人适量吃整蛋无需妖魔化蛋黄'],
        read_minutes: 3,
        citation_count: 1,
      },
    ],
  };

  const topic = {
    ...index.topics[0],
    evidence_certainty: 'moderate',
    evidence_certainty_label_zh: '中等确定性·存在个体差异',
    population_scope_zh: '适用于健康成人日常膳食参考，高脂血症或糖尿病患者请遵医嘱。',
    limitations_zh: ['观察性队列研究难以完全排除饮食混杂因素。', '高胆固醇反应者存在个体差异。'],
    self_adjustment_zh: '可作为日常摄入起点，结合年度血脂体检结果动态微调。',
    mechanisms: [{ heading: '内源合成调控', body: '肝脏会根据膳食胆固醇动态下调内源合成。' }],
    practical_tips: [{ action: '关注整体饱和脂肪摄入', detail: '相比蛋黄本身，过量饱和脂肪更影响 LDL-C。' }],
    myths_busted: [{ myth: '每天超过 1 个蛋就会高血脂', reality: '健康人群受个体反应差异影响，需看整体饮食模式。' }],
    food_examples: [{ name_zh: '鸡蛋', why: '优质蛋白与胆碱来源' }],
    references: [
      {
        id: 'ref-1',
        authors: 'Carson JAS, et al.',
        year: 2020,
        title: 'Dietary Cholesterol and Cardiovascular Risk',
        journal: 'Circulation',
        doi_or_url: 'https://doi.org/10.1161/CIR.0000000000000743',
        evidence_level: 'Guideline',
        population_and_sample: 'AHA 科学声明综合多项前瞻性队列与 RCT',
        key_finding_quantified: '优先控制整体饮食模式及饱和脂肪比例',
        why_selected: '权威心血管指南级共识文件',
      },
    ],
    disclaimer_zh: '科普参考，非医疗建议。',
  };

  const charter = {
    schema_version: '1.1.0',
    updated_at: '2026-12-20T00:00:00Z',
    title_zh: '透食镜 · 循证收录与文献筛选标准',
    summary_zh: '基于证据金字塔与人群匹配原则筛选公开同行评审文献。',
    principles: [{ id: 'p1', title_zh: '克制去噱头', detail_zh: '以健康获益与可核验数据为先。' }],
    evidence_pyramid: [{ tier: 1, level: 'Guideline', label_zh: '权威指南', note_zh: '优先采纳' }],
    excluded_as_human_proof_zh: '不将动物或体外实验直接外推为人类饮食建议。',
  };

  writeFileSync(join(dir, 'foods.json'), JSON.stringify(foods));
  writeFileSync(join(dir, 'dri-china-2023.json'), JSON.stringify(dri));
  writeFileSync(join(dir, 'evidence', 'charter.json'), JSON.stringify(charter));
  writeFileSync(join(dir, 'evidence', 'index.json'), JSON.stringify(index));
  writeFileSync(join(dir, 'evidence', 'topics', 'eggs-cholesterol-myth.json'), JSON.stringify(topic));
  return dir;
}

async function runSmokeAgainstDataDir(dataDir, { expectV11 = false } = {}) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [serverBin, '--data-dir', dataDir],
    stderr: 'pipe',
  });
  const client = new Client({ name: 'smoke-test', version: '1.0.0' });
  await client.connect(transport);
  try {
    const serverInfo = client.getServerVersion();
    assert.equal(serverInfo?.name, 'nutriscope-mcp');

    const listed = await client.listTools();
    const names = listed.tools.map((t) => t.name).sort();
    assert.deepEqual(names, [
      'estimate_meal',
      'get_evidence_topic',
      'get_food_detail',
      'list_evidence_topics',
      'rank_foods_by_nutrient',
      'search_foods',
    ]);

    const searchRes = await client.callTool({
      name: 'search_foods',
      arguments: { query: '鸡' },
    });
    assert.equal(searchRes.isError, undefined);
    const searchJson = JSON.parse(searchRes.content[1].text);
    assert.ok(searchJson.total >= 1);

    const firstId = searchJson.results[0].id;
    const detailRes = await client.callTool({
      name: 'get_food_detail',
      arguments: { food: firstId, portion_index: 0, count: 2 },
    });
    assert.equal(detailRes.isError, undefined);
    const detailJson = JSON.parse(detailRes.content[1].text);
    assert.equal(detailJson.food.id, firstId);
    assert.equal(detailJson.nutrients.length, 37);

    const rankRes = await client.callTool({
      name: 'rank_foods_by_nutrient',
      arguments: { preset: 'low_sodium_high_potassium', limit: 5 },
    });
    assert.equal(rankRes.isError, undefined);
    const rankJson = JSON.parse(rankRes.content[1].text);
    assert.equal(rankJson.preset.id, 'low_sodium_high_potassium');
    assert.ok(rankJson.count >= 1);

    const mealRes = await client.callTool({
      name: 'estimate_meal',
      arguments: {
        items: [
          { food: firstId, grams: 150 },
          { food: searchJson.results.length > 1 ? searchJson.results[1].id : firstId, grams: 100 },
        ],
      },
    });
    assert.equal(mealRes.isError, undefined);
    const mealJson = JSON.parse(mealRes.content[1].text);
    assert.equal(mealJson.item_count, 2);
    assert.equal(mealJson.nutrients.length, 37);
    assert.ok(mealJson.unmeasured_summary);

    const evListRes = await client.callTool({
      name: 'list_evidence_topics',
      arguments: { include_charter: true },
    });
    assert.equal(evListRes.isError, undefined);
    const evListJson = JSON.parse(evListRes.content[1].text);
    assert.ok(evListJson.count >= 1);
    if (expectV11) {
      assert.ok(evListJson.charter_summary);
      assert.equal(evListJson.charter.schema_version, '1.1.0');
    }

    const firstSlug = evListJson.topics[0].slug;
    const evDetailRes = await client.callTool({
      name: 'get_evidence_topic',
      arguments: { slug: firstSlug },
    });
    assert.equal(evDetailRes.isError, undefined);
    const evDetailJson = JSON.parse(evDetailRes.content[1].text);
    assert.equal(evDetailJson.slug, firstSlug);
    assert.ok(Array.isArray(evDetailJson.references) && evDetailJson.references.length >= 1);

    if (expectV11) {
      assert.ok(evDetailJson.evidence_certainty);
      assert.ok(evDetailJson.evidence_certainty_label_zh);
      assert.ok(evDetailJson.population_scope_zh);
      assert.ok(Array.isArray(evDetailJson.limitations_zh) && evDetailJson.limitations_zh.length >= 2);
      assert.ok(evDetailJson.self_adjustment_zh);
      assert.ok(evDetailJson.references[0].population_and_sample);
      assert.ok(evDetailJson.references[0].key_finding_quantified);
      assert.ok(evDetailJson.references[0].why_selected);
    }
  } finally {
    await client.close();
  }
}

describe('@wholefood/mcp-server stdio smoke test', () => {
  it('exposes and executes all 6 tools over stdio with fixture data', async () => {
    const dir = makeFixtureDir();
    try {
      await runSmokeAgainstDataDir(dir, { expectV11: true });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  const hasRealData =
    existsSync(join(realDataDir, 'foods.json')) &&
    existsSync(join(realDataDir, 'dri-china-2023.json')) &&
    existsSync(join(realDataDir, 'evidence', 'index.json'));
  const hasRealV11 = existsSync(join(realDataDir, 'evidence', 'charter.json'));

  it(
    'runs end-to-end against real data/ when datasets are present',
    { skip: hasRealData ? false : 'data/foods.json or data/evidence/index.json not ready yet' },
    async () => {
      await runSmokeAgainstDataDir(realDataDir, { expectV11: hasRealV11 });
    },
  );
});
