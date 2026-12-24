import { NUTRIENT_KEYS } from './types.js';
import type { DriDataset, DriEntry, MacroEnergyPct, NutrientDetail, NutrientKey } from './types.js';

export const NUTRIENT_COUNT = NUTRIENT_KEYS.length;

export const NUTRIENT_INDEX = (() => {
  const out = {} as Record<NutrientKey, number>;
  for (let i = 0; i < NUTRIENT_KEYS.length; i += 1) out[NUTRIENT_KEYS[i]] = i;
  return out;
})();

const ZERO_DEC = new Set<NutrientKey>(['kcal', 'kj', 'sodium_mg', 'potassium_mg', 'phosphorus_mg', 'calcium_mg', 'magnesium_mg']);
const TWO_DEC = new Set<NutrientKey>([
  'omega3_g', 'omega6_g', 'vit_b1_mg', 'vit_b2_mg', 'vit_b3_mg', 'vit_b5_mg', 'vit_b6_mg',
  'vit_b12_ug', 'vit_d_ug', 'vit_e_mg', 'vit_k_ug', 'iron_mg', 'zinc_mg', 'selenium_ug', 'copper_mg', 'manganese_mg',
]);
const ROUND_MODE = new Uint8Array(NUTRIENT_KEYS.map((k) => (ZERO_DEC.has(k) ? 0 : TWO_DEC.has(k) ? 2 : 1)));

export function roundTo(value: number, decimals: number): number {
  const f = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * f) / f;
}

export function roundNutrientByIdx(value: number, idx: number): number {
  if (!Number.isFinite(value)) return 0;
  const mode = ROUND_MODE[idx];
  return roundTo(value, mode === 0 ? (Math.abs(value) < 10 ? 1 : 0) : mode);
}

export function roundNutrient(value: number, key?: NutrientKey): number {
  if (!Number.isFinite(value)) return 0;
  if (!key) return roundTo(value, 1);
  return roundNutrientByIdx(value, NUTRIENT_INDEX[key]);
}

/** Scales per-100g values to `grams`. Strictly preserves `null` (never converts to `0`). */
export function scalePer100g(per100g: Record<NutrientKey, number | null>, grams: number): Record<NutrientKey, number | null> {
  const result = {} as Record<NutrientKey, number | null>;
  for (let i = 0; i < NUTRIENT_COUNT; i += 1) {
    const key = NUTRIENT_KEYS[i];
    const raw = per100g[key];
    result[key] = raw === null || raw === undefined ? null : roundNutrientByIdx((raw * grams) / 100, i);
  }
  return result;
}

export function calcProteinPer100kcal(proteinG: number | null, kcal: number | null): number | null {
  return proteinG === null || kcal === null || kcal <= 0 ? null : roundTo((proteinG / kcal) * 100, 1);
}

export function calcMacroEnergyPct(proteinG: number | null, fatG: number | null, carbsG: number | null): MacroEnergyPct {
  const p = proteinG !== null && proteinG > 0 ? proteinG * 4 : 0;
  const f = fatG !== null && fatG > 0 ? fatG * 9 : 0;
  const c = carbsG !== null && carbsG > 0 ? carbsG * 4 : 0;
  const total = p + f + c;
  if (total <= 0) return { carbs: 0, protein: 0, fat: 0 };
  const protein = roundTo((p / total) * 100, 1);
  const fat = roundTo((f / total) * 100, 1);
  return { carbs: roundTo(Math.max(0, 100 - protein - fat), 1), protein, fat };
}

export function calcDriPct(value: number | null, dri: DriEntry): number | null {
  return value === null || !Number.isFinite(value) || !dri.adult_ref || dri.adult_ref <= 0
    ? null
    : roundTo((value / dri.adult_ref) * 100, 1);
}

export function makeNutrientDetail(
  key: NutrientKey, dri: DriEntry, value: number | null,
  measured?: number, unmeasured?: number,
): NutrientDetail {
  const detail: NutrientDetail = {
    key, name_zh: dri.name_zh, name_en: dri.name_en, unit: dri.unit, group: dri.group,
    value, dri_pct: value !== null ? calcDriPct(value, dri) : null,
    adult_ref: dri.adult_ref, ref_type: dri.ref_type, ul: dri.ul, direction: dri.direction,
    exceeds_ul: value !== null && dri.ul !== null && dri.ul > 0 ? value > dri.ul : false,
  };
  if (measured !== undefined && unmeasured !== undefined) {
    detail.measured_items_count = measured;
    detail.unmeasured_items_count = unmeasured;
    detail.is_partial = unmeasured > 0 && measured > 0;
  }
  return detail;
}

export function buildNutrientDetails(
  values: Record<NutrientKey, number | null>,
  driData: DriDataset,
  coverage?: Partial<Record<NutrientKey, { measured: number; unmeasured: number }>>,
): NutrientDetail[] {
  const out = new Array<NutrientDetail>(NUTRIENT_COUNT);
  for (let i = 0; i < NUTRIENT_COUNT; i += 1) {
    const key = NUTRIENT_KEYS[i];
    const cov = coverage?.[key];
    out[i] = makeNutrientDetail(key, driData[key], values[key] ?? null, cov?.measured, cov?.unmeasured);
  }
  return out;
}

export function isNutrientKey(value: string): value is NutrientKey {
  return Object.prototype.hasOwnProperty.call(NUTRIENT_INDEX, value);
}
