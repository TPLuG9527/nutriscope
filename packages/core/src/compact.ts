import { NUTRIENT_KEYS } from './types.js';
import type {
  DataSourceInfo, FoodCategory, FoodItem, FoodOrigin, FoodPortion, FoodsDataset, FoodState, NutrientKey,
} from './types.js';

export type CompactPortionTuple = [label_zh: string, label_en: string, grams: number, note_zh: string];
export type CompactDerivedTuple = [protein_per_100kcal: number | null, carbs_pct: number, protein_pct: number, fat_pct: number];

/** Fixed 18-element tuple matching data/foods.compact.json (#87). */
export type CompactFoodTuple = [
  id: string, fdc_id: number, source_idx: number, name_zh: string, name_en: string,
  aliases_zh: string[], pinyin: string, pinyin_initials: string, cat_idx: number,
  origin_idx: number, state_idx: number, edible_ratio: number, nutrients: Array<number | null>,
  derived: CompactDerivedTuple, portions: CompactPortionTuple[], tags: string[], cautions: string[],
  photo_key?: string | null,
];

export interface CompactFoodsDataset {
  schema_version: string;
  generated_at: string;
  sources: DataSourceInfo[];
  count: number;
  nutrient_keys: readonly NutrientKey[];
  categories: readonly FoodCategory[];
  origins: readonly FoodOrigin[];
  states: readonly FoodState[];
  source_ids: readonly string[];
  foods: CompactFoodTuple[];
}

/** Inflates positional `data/foods.compact.json` back to `FoodsDataset`. Preserves `null` vs `0`. */
export function inflateCompactFoodsDataset(compact: CompactFoodsDataset): FoodsDataset {
  const { nutrient_keys: keys, source_ids, categories, origins, states, foods: rows } = compact;
  const kLen = keys.length;
  const isFullOrder = kLen === NUTRIENT_KEYS.length && keys.every((k, i) => k === NUTRIENT_KEYS[i]);
  const foods = new Array<FoodItem>(rows.length);

  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r];
    const nArr = row[12];
    const per_100g = {} as Record<NutrientKey, number | null>;

    if (isFullOrder) {
      for (let i = 0; i < kLen; i += 1) {
        const v = nArr[i];
        per_100g[keys[i]] = v === undefined ? null : v;
      }
    } else {
      for (let i = 0; i < NUTRIENT_KEYS.length; i += 1) per_100g[NUTRIENT_KEYS[i]] = null;
      for (let i = 0; i < kLen; i += 1) {
        const v = nArr[i];
        per_100g[keys[i]] = v === undefined ? null : v;
      }
    }

    const pRows = row[14];
    const portions = new Array<FoodPortion>(pRows.length);
    for (let j = 0; j < pRows.length; j += 1) {
      const p = pRows[j];
      portions[j] = { label_zh: p[0], label_en: p[1], grams: p[2], note_zh: p[3] };
    }

    const d = row[13];
    const item: FoodItem = {
      id: row[0], fdc_id: row[1], source: source_ids[row[2]] ?? 'unknown',
      name_zh: row[3], name_en: row[4], aliases_zh: row[5], pinyin: row[6], pinyin_initials: row[7],
      category: categories[row[8]], origin: origins[row[9]], state: states[row[10]], edible_ratio: row[11],
      per_100g,
      derived: { protein_per_100kcal: d[0] ?? null, macro_energy_pct: { carbs: d[1] ?? 0, protein: d[2] ?? 0, fat: d[3] ?? 0 } },
      portions, tags: row[15], cautions: row[16],
    };
    const pk = row[17];
    if (typeof pk === 'string' && pk.length > 0) item.photo_key = pk;
    foods[r] = item;
  }

  return { schema_version: compact.schema_version, generated_at: compact.generated_at, sources: compact.sources, count: compact.count, foods };
}
