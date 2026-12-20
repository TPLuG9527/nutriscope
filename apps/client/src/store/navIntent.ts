import type { NutrientKey, RankingPresetId } from '@wholefood/core';

let pendingRankingTarget: { presetId?: RankingPresetId; nutrientKey?: NutrientKey } | null = null;

export function setPendingRankingTarget(target: {
  presetId?: RankingPresetId;
  nutrientKey?: NutrientKey;
}) {
  pendingRankingTarget = target;
}

export function consumePendingRankingTarget() {
  const next = pendingRankingTarget;
  pendingRankingTarget = null;
  return next;
}
