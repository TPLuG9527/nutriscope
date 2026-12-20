import { NutritionEngine } from '@wholefood/core';
import type {
  DriDataset,
  EvidenceCharter,
  EvidenceIndex,
  EvidenceTopicDetail,
  FoodsDataset,
} from '@wholefood/core';
import brandRaw from '../data/brand.json';
import driRaw from '../data/dri-china-2023.json';
import foodsRaw from '../data/foods.min.json';
import evidenceBundleRaw from '../data/evidence-bundle.json';

export interface BrandConfig {
  slug: string;
  name_zh: string;
  name_en: string;
  slogan_zh: string;
  slogan_en: string;
  tagline_zh: string;
  tagline_en: string;
  miniprogram_subtitle_zh?: string;
  logo_motif?: string;
  license: string;
  data_license: string;
}

export const BRAND: BrandConfig = brandRaw as BrandConfig;

const evidenceBundle = evidenceBundleRaw as {
  charter?: EvidenceCharter | null;
  index: EvidenceIndex;
  topics: Record<string, EvidenceTopicDetail>;
};

let cachedEngine: NutritionEngine | null = null;

export function getEngine(): NutritionEngine {
  if (!cachedEngine) {
    cachedEngine = new NutritionEngine(
      foodsRaw as FoodsDataset,
      driRaw as DriDataset,
      evidenceBundle.index,
      evidenceBundle.topics,
      evidenceBundle.charter ?? undefined,
    );
  }
  return cachedEngine;
}
