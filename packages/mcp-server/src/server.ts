import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  FOOD_CATEGORIES, FOOD_ORIGINS, FOOD_STATES, listRankingPresets,
  NUTRIENT_KEYS, RANKING_PRESET_IDS, TARGET_AUDIENCES,
} from '@wholefood/core';
import type {
  FoodCategory, FoodOrigin, FoodState, NutrientKey, NutritionEngine, RankingPresetId, TargetAudience,
} from '@wholefood/core';

const NutrientKeySchema = z.enum(NUTRIENT_KEYS);
const FoodCategorySchema = z.enum(FOOD_CATEGORIES);
const FoodOriginSchema = z.enum(FOOD_ORIGINS);
const FoodStateSchema = z.enum(FOOD_STATES);
const TargetAudienceSchema = z.enum(TARGET_AUDIENCES);
const RankingPresetSchema = z.enum(RANKING_PRESET_IDS);

const ok = (summary: string, data: unknown) => ({
  content: [{ type: 'text' as const, text: summary }, { type: 'text' as const, text: JSON.stringify(data, null, 2) }],
});
const fail = (message: string) => ({ isError: true, content: [{ type: 'text' as const, text: message }] });
const fmt = (v: number | null, u = '') => (v === null || v === undefined ? '未测定(null)' : `${v}${u}`);

export function createWholefoodMcpServer(engine: NutritionEngine): McpServer {
  const server = new McpServer({ name: 'nutriscope-mcp', version: '0.1.0' });

  const defs: Array<[string, string, z.ZodRawShape, (args: any) => ReturnType<typeof ok> | ReturnType<typeof fail>]> = [
    [
      'search_foods',
      '按中文名、别名（如西红柿/番茄、三文鱼/大马哈鱼）、拼音、首字母或英文名搜索自然原型食物（USDA CC0 + MEXT 公开库，不含复合菜品/加工零食）。返回每 100g 热量、三大营养素、状态（生/熟/干）、常见家用份量与标签。',
      {
        query: z.string().default('').describe('搜索词：中文名、别名、拼音、首字母或英文名；留空时按筛选条件浏览。'),
        category: FoodCategorySchema.optional().describe(`食物分类过滤：${FOOD_CATEGORIES.join('/')}`),
        origin: FoodOriginSchema.optional().describe('来源过滤：plant（植物）/animal（动物）/fungi（菌藻）/mixed'),
        state: FoodStateSchema.optional().describe('状态过滤：raw（生）/cooked（熟）/dried（干）'),
        tags: z.array(z.string()).optional().describe('标签过滤（全部匹配），例如 ["高蛋白","低钠"]'),
        limit: z.number().int().min(1).max(50).default(10).describe('返回条数上限（默认 10，最大 50）'),
      },
      ({ query, category, origin, state, tags, limit }) => {
        const res = engine.searchFoods(query, { category: category as FoodCategory | undefined, origin: origin as FoodOrigin | undefined, state: state as FoodState | undefined, tags, limit });
        const results = res.results.map(({ food: f, score, matched_field }) => ({
          id: f.id, name_zh: f.name_zh, name_en: f.name_en, aliases_zh: f.aliases_zh,
          category: f.category, origin: f.origin, state: f.state, edible_ratio: f.edible_ratio,
          score, matched_field, photo_key: f.photo_key,
          per_100g_summary: { kcal: f.per_100g.kcal, protein_g: f.per_100g.protein_g, fat_g: f.per_100g.fat_g, carbs_g: f.per_100g.carbs_g, fiber_g: f.per_100g.fiber_g, net_carbs_g: f.per_100g.net_carbs_g, protein_per_100kcal: f.derived.protein_per_100kcal },
          portions: f.portions.map((p, index) => ({ index, ...p })),
          tags: f.tags,
        }));
        const text = [
          `搜索 "${res.query || '(全部)'}" 共命中 ${res.total} 种原型食物，展示前 ${res.count} 条：`,
          ...results.map((r, i) => `${i + 1}. ${r.name_zh}（${r.state} | id: ${r.id}）— ${fmt(r.per_100g_summary.kcal, ' kcal')} / 蛋白 ${fmt(r.per_100g_summary.protein_g, 'g')} / 脂肪 ${fmt(r.per_100g_summary.fat_g, 'g')} / 碳水 ${fmt(r.per_100g_summary.carbs_g, 'g')}`),
        ].join('\n');
        return ok(text, { query: res.query, total: res.total, count: res.count, results });
      },
    ],
    [
      'get_food_detail',
      '获取单个自然原型食物的完整 37 项营养素（宏量 + 脂肪酸 + 全维生素 + 全矿物质）、%中国居民 DRIs 2023、可食部比例、蛋白密度、净碳水、家用份量表与温和警示。支持按克重或 portion_index × count 缩放。注意 null 表示源库未测定，绝不等同于 0。',
      {
        food: z.string().min(1).describe('食物 ID（推荐）、中文名、别名、拼音或英文名'),
        grams: z.number().positive().max(10000).optional().describe('自定义克重（默认 100g；若同时提供 portion_index 则优先使用 portion_index）'),
        portion_index: z.number().int().min(0).optional().describe('食物 portions 数组索引（从 0 开始，可通过 search_foods 获取）'),
        count: z.number().positive().max(100).optional().describe('份数倍率（默认 1，可填 0.5 或 2 等）'),
      },
      ({ food, grams, portion_index, count }) => {
        try {
          const d = engine.getFoodDetail(food, { grams, portionIndex: portion_index, count });
          if (!d) return fail(`未找到匹配 "${food}" 的原型食物，请先调用 search_foods 确认关键词或 ID。`);
          const f = d.food, p = d.portion_used, m = d.derived.macro_energy_pct;
          const lines = [
            `${f.name_zh}（${f.name_en}）| 状态: ${f.state} | 可食部: ${f.edible_ratio}% | 匹配方式: ${d.match_type}`,
            `计算份量: ${p.label_zh}（${p.grams}g）`,
            `热量: ${fmt(d.scaled.kcal, ' kcal')} | 蛋白: ${fmt(d.scaled.protein_g, 'g')}（密度 ${fmt(d.derived.protein_per_100kcal, ' g/100kcal')}）| 脂肪: ${fmt(d.scaled.fat_g, 'g')} | 碳水: ${fmt(d.scaled.carbs_g, 'g')}（净碳水 ${fmt(d.derived.net_carbs_g, 'g')}）`,
            `三大供能比: 碳水 ${m.carbs}% / 蛋白 ${m.protein}% / 脂肪 ${m.fat}%`,
            d.highlights.length ? `亮点微量元素（≥15% DRIs）: ${d.highlights.map((h) => `${h.name_zh} ${h.value}${h.unit} (${h.dri_pct}%)`).join('、')}` : '亮点微量元素: 当前份量暂无 ≥15% DRIs 的微量元素亮点。',
            ...(d.unmeasured_nutrients.length ? [`数据说明: ${d.unmeasured_nutrients.length} 项营养素未测定（null，未计为 0）: ${d.unmeasured_nutrients.join(', ')}`] : []),
          ];
          return ok(lines.join('\n'), {
            match_type: d.match_type,
            food: { id: f.id, fdc_id: f.fdc_id, source: f.source, name_zh: f.name_zh, name_en: f.name_en, aliases_zh: f.aliases_zh, category: f.category, origin: f.origin, state: f.state, edible_ratio: f.edible_ratio, photo_key: f.photo_key, portions: f.portions.map((item, index) => ({ index, ...item })), tags: f.tags },
            portion_used: p, derived: d.derived, highlights: d.highlights, cautions: d.cautions, unmeasured_nutrients: d.unmeasured_nutrients, nutrients: d.scaled_nutrients,
          });
        } catch (err) {
          return fail(err instanceof Error ? err.message : String(err));
        }
      },
    ],
    [
      'rank_foods_by_nutrient',
      '按任意单一营养素或常见人群预设榜单反向查找原型食物（例如：高蛋白低脂、高镁、低钠高钾、高纤维、富含 Omega-3、高铁、高钙、高叶酸、富含维 C）。严格排除未测定（null）记录并汇报排除数量。',
      {
        nutrient: NutrientKeySchema.optional().describe('原始营养素键（37 项之一），例如 magnesium_mg, potassium_mg, vit_d_ug'),
        preset: RankingPresetSchema.optional().describe(`人群/营养预设榜单：${listRankingPresets().map((p) => `${p.id}(${p.label_zh})`).join('、')}`),
        order: z.enum(['desc', 'asc']).optional().describe('排序方向（默认 desc；低钠等可设为 asc）'),
        category: FoodCategorySchema.optional().describe('仅在该食物分类中排行'),
        origin: FoodOriginSchema.optional().describe('来源过滤：plant/animal/fungi/mixed'),
        state: FoodStateSchema.optional().describe('状态过滤：raw/cooked/dried'),
        max_kcal: z.number().positive().optional().describe('每 100g 热量上限 kcal'),
        min_protein: z.number().min(0).optional().describe('每 100g 最低蛋白质 g'),
        max_sodium: z.number().min(0).optional().describe('每 100g 最高钠含量 mg'),
        include_herbs_spices: z.boolean().optional().describe('使用预设榜单时是否包含香料香草（默认 false，避免干香料干扰日常食材排行）'),
        limit: z.number().int().min(1).max(50).default(15).describe('返回前 N 名（默认 15，最大 50）'),
      },
      ({ nutrient, preset, order, category, origin, state, max_kcal, min_protein, max_sodium, include_herbs_spices, limit }) => {
        if (!nutrient && !preset) return fail('请至少提供 nutrient 或 preset 参数之一。');
        const r = engine.rankFoodsByNutrient((preset ?? nutrient) as NutrientKey | RankingPresetId, {
          order, category: category as FoodCategory | undefined, origin: origin as FoodOrigin | undefined,
          state: state as FoodState | undefined, maxKcal: max_kcal, minProtein: min_protein,
          maxSodium: max_sodium, includeHerbsSpices: include_herbs_spices, limit,
        });
        const results = r.results.map((h) => ({
          rank: h.rank, id: h.food.id, name_zh: h.food.name_zh, name_en: h.food.name_en,
          category: h.food.category, origin: h.food.origin, state: h.food.state,
          metric_value: h.metric_value, metric_label: h.metric_label, nutrient_value_per_100g: h.value,
          dri_pct_per_100g: h.dri_pct, kcal_per_100g: h.kcal_per_100g, protein_per_100kcal: h.protein_per_100kcal,
          potassium_to_sodium_ratio: h.potassium_to_sodium_ratio, tags: h.food.tags,
        }));
        const text = [
          `榜单：${r.criterion_name_zh}（${r.order === 'desc' ? '降序' : '升序'} | 匹配 ${r.total_matched} 种，已排除 null 未测定 ${r.null_excluded_count} 种）`,
          ...(r.preset ? [`说明：${r.preset.description_zh}`] : []),
          ...results.map((x) => `#${x.rank} ${x.name_zh}（${x.state} | ${x.id}）— ${x.metric_label}${x.dri_pct_per_100g !== null ? ` | DRIs ${x.dri_pct_per_100g}%` : ''} | ${fmt(x.kcal_per_100g, ' kcal/100g')}`),
        ].join('\n');
        return ok(text, { criterion: r.criterion, criterion_name_zh: r.criterion_name_zh, unit: r.unit, sort_mode: r.sort_mode, order: r.order, preset: r.preset ?? null, total_matched: r.total_matched, null_excluded_count: r.null_excluded_count, count: r.count, results });
      },
    ],
    [
      'estimate_meal',
      '无状态的“+”一餐快速估算器：汇总多份自然原型食物的总热量、宏量营养素、三大供能比、蛋白密度及全部 37 项微量元素总量与 %中国 DRIs 2023。绝不把 null 当 0，精确返回每个营养素的 unmeasured_items_count。',
      {
        items: z.array(z.object({
          food: z.string().min(1).describe('食物 ID（推荐）、中文名、别名或英文名'),
          grams: z.number().positive().max(5000).optional().describe('克重（默认 100g；若提供 portion_index 则优先使用份量）'),
          portion_index: z.number().int().min(0).optional().describe('食物 portions 索引（从 0 开始）'),
          count: z.number().positive().max(50).optional().describe('份数倍率（默认 1）'),
        })).min(1).max(30).describe('本餐食材列表（1~30 项）'),
      },
      ({ items }) => {
        const meal = engine.estimateMeal(items.map((x: { food: string; grams?: number; portion_index?: number; count?: number }) => ({ foodId: x.food, grams: x.grams, portionIndex: x.portion_index, count: x.count })));
        const lines = [
          `一餐估算（共 ${meal.item_count} 项食材，总重 ${meal.total_grams}g）`,
          ...meal.items.map((x) => `- ${x.name_zh}（${x.state}）${x.portion_used.label_zh}（${x.portion_used.grams}g）：${fmt(x.kcal, ' kcal')} | 蛋白 ${fmt(x.protein_g, 'g')} | 脂肪 ${fmt(x.fat_g, 'g')} | 碳水 ${fmt(x.carbs_g, 'g')}`),
          `合计：${fmt(meal.total_kcal, ' kcal')} | 蛋白 ${fmt(meal.total_macros.protein_g, 'g')}（${fmt(meal.protein_per_100kcal, ' g/100kcal')}）| 脂肪 ${fmt(meal.total_macros.fat_g, 'g')} | 碳水 ${fmt(meal.total_macros.carbs_g, 'g')}（净碳水 ${fmt(meal.total_macros.net_carbs_g, 'g')}）| 纤维 ${fmt(meal.total_macros.fiber_g, 'g')}`,
          `供能比：碳水 ${meal.macro_energy_pct.carbs}% / 蛋白 ${meal.macro_energy_pct.protein}% / 脂肪 ${meal.macro_energy_pct.fat}%`,
          meal.highlights.length ? `亮点营养素（≥20% DRIs）：${meal.highlights.map((h) => `${h.name_zh} ${h.value}${h.unit} (${h.dri_pct}%)`).join('、')}` : '亮点营养素：暂无 ≥20% DRIs 的微量元素亮点。',
          `数据完整度提示：${meal.unmeasured_summary.note_zh}`,
          ...(meal.unresolved_items.length ? [`未识别食材（未计入合计）：${meal.unresolved_items.map((u) => u.foodId).join('、')}`] : []),
        ];
        return ok(lines.join('\n'), meal);
      },
    ],
    [
      'list_evidence_topics',
      '列出循证营养专题库目录（基于公开同行评审文献与权威指南的克制、去噱头科普），返回确定性分级、适用人群范围与收录标准摘要；支持按目标人群、相关营养素、食物分类或关键词筛选。',
      {
        audience: TargetAudienceSchema.optional().describe('人群筛选：fitness/chronic_risk/longevity_pa/pregnancy_family/plant_lowcarb'),
        nutrient: NutrientKeySchema.optional().describe('相关营养素筛选，如 protein_g, magnesium_mg, sodium_mg, iron_mg'),
        category: FoodCategorySchema.optional().describe('相关食物分类筛选'),
        keyword: z.string().optional().describe('关键词搜索（匹配标题、摘要、核心结论及专题正文）'),
        include_charter: z.boolean().default(false).describe('是否返回完整收录与文献筛选标准（默认 false，响应始终包含精简 charter_summary）'),
      },
      ({ audience, nutrient, category, keyword, include_charter }) => {
        const topics = engine.listEvidenceTopics({ audience: audience as TargetAudience | undefined, nutrient: nutrient as NutrientKey | undefined, category: category as FoodCategory | undefined, keyword });
        const disclaimer = engine.getEvidenceDisclaimer();
        const charter = engine.getEvidenceCharter();
        const charter_summary = charter ? { schema_version: charter.schema_version, title_zh: charter.title_zh, summary_zh: charter.summary_zh, principles_count: charter.principles.length, pyramid_tiers: charter.evidence_pyramid.map((p) => `T${p.tier}:${p.label_zh}`), excluded_as_human_proof_zh: charter.excluded_as_human_proof_zh } : null;
        const lines = [
          `共找到 ${topics.length} 个循证营养专题：`,
          ...(charter_summary ? [`收录标准：${charter_summary.title_zh} — ${charter_summary.summary_zh}`] : []),
          ...topics.map((t, i) => `${i + 1}. [${t.slug}] ${t.title}（${[t.evidence_certainty_label_zh ? `确定性：${t.evidence_certainty_label_zh}` : null, `${t.citation_count} 篇文献`, `约 ${t.read_minutes} 分钟阅读`].filter(Boolean).join(' | ')}）\n   ${t.subtitle}${t.population_scope_zh ? `\n   适用人群：${t.population_scope_zh}` : ''}`),
          `免责声明：${disclaimer}`,
        ];
        return ok(lines.join('\n'), { count: topics.length, disclaimer_zh: disclaimer, charter_summary, topics, ...(include_charter && charter ? { charter } : {}) });
      },
    ],
    [
      'get_evidence_topic',
      '获取指定循证营养专题的完整内容：确定性分级、适用人群范围、核心结论 TL;DR、生理机制解析、日常实操建议、常见认知核查、证据局限性、个体化反馈微调建议、已核验参考文献（含人群样本、量化发现与入选理由）及医学免责声明。',
      { slug: z.string().min(1).describe('专题 slug，例如 protein-intake-synthesis 或 sodium-potassium-balance') },
      ({ slug }) => {
        const t = engine.getEvidenceTopic(slug);
        if (!t) {
          const avail = engine.listEvidenceTopics().map((x) => x.slug);
          return fail(`未找到专题 "${slug}"。${avail.length ? `可用专题 slug：${avail.join(', ')}` : '当前数据目录尚未加载循证专题详情。'}`);
        }
        const lines = [
          `# ${t.title}`, t.subtitle,
          ...(t.evidence_certainty_label_zh ? [`确定性分级：${t.evidence_certainty_label_zh}${t.evidence_certainty ? ` (${t.evidence_certainty})` : ''}`] : []),
          ...(t.population_scope_zh ? [`适用人群范围：${t.population_scope_zh}`] : []),
          '', '## 核心结论（TL;DR）', ...t.tldr.map((x) => `- ${x}`),
          '', `## 常见认知核查（${t.myths_busted.length} 条）`, ...t.myths_busted.map((m) => `- 常见说法：${m.myth}\n  现有证据：${m.reality}`),
          ...(t.limitations_zh?.length ? ['', '## 证据局限性与适用边界', ...t.limitations_zh.map((x) => `- ${x}`)] : []),
          ...(t.self_adjustment_zh ? ['', '## 个体化反馈与动态微调', t.self_adjustment_zh] : []),
          '', `## 参考文献（${t.references.length} 篇）`,
          ...t.references.map((r) => {
            const ex = [r.population_and_sample && `人群样本：${r.population_and_sample}`, r.key_finding_quantified && `量化发现：${r.key_finding_quantified}`, r.why_selected && `入选理由：${r.why_selected}`].filter(Boolean).map((l) => `\n  ${l}`).join('');
            return `[${r.id}] ${r.authors} (${r.year}). ${r.title}. ${r.journal}. [${r.evidence_level}] ${r.doi_or_url}${ex}`;
          }),
          '', `免责声明：${t.disclaimer_zh}`,
        ];
        return ok(lines.join('\n'), t);
      },
    ],
  ];

  for (const [name, description, schema, handler] of defs) {
    server.tool(name, description, schema, async (args) => handler(args));
  }
  return server;
}
