import { NUTRIENT_KEYS } from './types.js';
import type {
  DriDataset,
  DriEntry,
  MacroEnergyPct,
  NutrientDetail,
  NutrientKey,
} from './types.js';

const ZERO_DECIMALS = new Set<NutrientKey>([
  'kcal',
  'kj',
  'sodium_mg',
  'potassium_mg',
  'phosphorus_mg',
  'calcium_mg',
  'magnesium_mg',
]);

const TWO_DECIMALS = new Set<NutrientKey>([
  'omega3_g',
  'omega6_g',
  'vit_b1_mg',
  'vit_b2_mg',
  'vit_b3_mg',
  'vit_b5_mg',
  'vit_b6_mg',
  'vit_b12_ug',
  'vit_d_ug',
  'vit_e_mg',
  'vit_k_ug',
  'iron_mg',
  'zinc_mg',
  'selenium_ug',
  'copper_mg',
  'manganese_mg',
]);

export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function roundNutrient(value: number, key?: NutrientKey): number {
  if (!Number.isFinite(value)) return 0;
  if (key && ZERO_DECIMALS.has(key)) {
    return roundTo(value, Math.abs(value) < 10 ? 1 : 0);
  }
  if (key && TWO_DECIMALS.has(key)) {
    return roundTo(value, 2);
  }
  return roundTo(value, 1);
}

/**
 * Scales per-100g nutrient values to the requested grams.
 * Strictly preserves `null` (unmeasured) and never converts `null` to `0`.
 */
export function scalePer100g(
  per100g: Record<NutrientKey, number | null>,
  grams: number,
): Record<NutrientKey, number | null> {
  const factor = grams / 100;
  const result = {} as Record<NutrientKey, number | null>;
  for (const key of NUTRIENT_KEYS) {
    const raw = per100g[key];
    result[key] = raw === null || raw === undefined ? null : roundNutrient(raw * factor, key);
  }
  return result;
}

export function calcProteinPer100kcal(
  proteinG: number | null,
  kcal: number | null,
): number | null {
  if (proteinG === null || kcal === null || kcal <= 0) return null;
  return roundTo((proteinG / kcal) * 100, 1);
}

export function calcMacroEnergyPct(
  proteinG: number | null,
  fatG: number | null,
  carbsG: number | null,
): MacroEnergyPct {
  const pKcal = proteinG !== null && proteinG > 0 ? proteinG * 4 : 0;
  const fKcal = fatG !== null && fatG > 0 ? fatG * 9 : 0;
  const cKcal = carbsG !== null && carbsG > 0 ? carbsG * 4 : 0;
  const total = pKcal + fKcal + cKcal;

  if (total <= 0) {
    return { carbs: 0, protein: 0, fat: 0 };
  }

  const protein = roundTo((pKcal / total) * 100, 1);
  const fat = roundTo((fKcal / total) * 100, 1);
  const carbs = roundTo(Math.max(0, 100 - protein - fat), 1);

  return { carbs, protein, fat };
}

export function calcDriPct(value: number | null, dri: DriEntry): number | null {
  if (value === null || !Number.isFinite(value)) return null;
  if (!dri.adult_ref || dri.adult_ref <= 0) return null;
  return roundTo((value / dri.adult_ref) * 100, 1);
}

export function buildNutrientDetails(
  values: Record<NutrientKey, number | null>,
  driData: DriDataset,
  coverage?: Partial<Record<NutrientKey, { measured: number; unmeasured: number }>>,
): NutrientDetail[] {
  return NUTRIENT_KEYS.map((key) => {
    const dri = driData[key];
    const value = values[key] ?? null;
    const driPct = value !== null ? calcDriPct(value, dri) : null;
    const exceedsUl = value !== null && dri.ul !== null && dri.ul > 0 ? value > dri.ul : false;
    const cov = coverage?.[key];

    const detail: NutrientDetail = {
      key,
      name_zh: dri.name_zh,
      name_en: dri.name_en,
      unit: dri.unit,
      group: dri.group,
      value,
      dri_pct: driPct,
      adult_ref: dri.adult_ref,
      ref_type: dri.ref_type,
      ul: dri.ul,
      direction: dri.direction,
      exceeds_ul: exceedsUl,
    };

    if (cov) {
      detail.measured_items_count = cov.measured;
      detail.unmeasured_items_count = cov.unmeasured;
      detail.is_partial = cov.unmeasured > 0 && cov.measured > 0;
    }

    return detail;
  });
}

export function isNutrientKey(value: string): value is NutrientKey {
  return (NUTRIENT_KEYS as readonly string[]).includes(value);
}
