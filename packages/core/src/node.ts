import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NutritionEngine } from './engine.js';
import type {
  DriDataset,
  EvidenceCharter,
  EvidenceIndex,
  EvidenceTopicDetail,
  FoodsDataset,
} from './types.js';

export interface LoadedDatasets {
  dataDir: string;
  foodsData: FoodsDataset;
  driData: DriDataset;
  evidenceIndex?: EvidenceIndex;
  evidenceTopics: Map<string, EvidenceTopicDetail>;
  evidenceCharter?: EvidenceCharter;
}

export interface LoadDataOptions {
  /** Use compact data/foods.min.json when present instead of data/foods.json */
  useMinified?: boolean;
  /** Throw if data/evidence/index.json is missing */
  requireEvidence?: boolean;
}

function readJson<T>(filePath: string): T {
  const raw = readFileSync(filePath, 'utf-8');
  return JSON.parse(raw) as T;
}

/**
 * Walks upward from the given start directory (or this module's directory / cwd)
 * to locate the monorepo `data/` folder containing `foods.json` and `dri-china-2023.json`.
 */
export function resolveDefaultDataDir(startDir?: string): string {
  const moduleDir = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    process.env.WHOLEFOOD_DATA_DIR,
    startDir,
    process.cwd(),
    moduleDir,
  ].filter((v): v is string => Boolean(v && v.trim().length > 0));

  for (const base of candidates) {
    let current = resolve(base);
    for (let depth = 0; depth < 8; depth += 1) {
      const dataCandidate = join(current, 'data');
      if (
        existsSync(join(dataCandidate, 'dri-china-2023.json')) &&
        (existsSync(join(dataCandidate, 'foods.json')) ||
          existsSync(join(dataCandidate, 'foods.min.json')))
      ) {
        return dataCandidate;
      }
      if (
        existsSync(join(current, 'dri-china-2023.json')) &&
        (existsSync(join(current, 'foods.json')) || existsSync(join(current, 'foods.min.json')))
      ) {
        return current;
      }
      const parent = dirname(current);
      if (parent === current) break;
      current = parent;
    }
  }

  throw new Error(
    'Could not locate data/ directory containing foods.json and dri-china-2023.json. ' +
      'Set WHOLEFOOD_DATA_DIR or pass dataDir explicitly.',
  );
}

export function loadDataFromDir(dataDir?: string, options?: LoadDataOptions): LoadedDatasets {
  const dir = dataDir ? resolve(dataDir) : resolveDefaultDataDir();

  const preferredFoods = options?.useMinified ? 'foods.min.json' : 'foods.json';
  const fallbackFoods = options?.useMinified ? 'foods.json' : 'foods.min.json';
  let foodsPath = join(dir, preferredFoods);
  if (!existsSync(foodsPath)) {
    foodsPath = join(dir, fallbackFoods);
  }
  if (!existsSync(foodsPath)) {
    throw new Error(`Missing foods dataset file in ${dir} (expected foods.json or foods.min.json)`);
  }

  const driPath = join(dir, 'dri-china-2023.json');
  if (!existsSync(driPath)) {
    throw new Error(`Missing DRIs reference file: ${driPath}`);
  }

  const foodsData = readJson<FoodsDataset>(foodsPath);
  const driData = readJson<DriDataset>(driPath);

  let evidenceIndex: EvidenceIndex | undefined;
  let evidenceCharter: EvidenceCharter | undefined;
  const evidenceTopics = new Map<string, EvidenceTopicDetail>();
  const evidenceDir = join(dir, 'evidence');
  const evidenceIndexPath = join(evidenceDir, 'index.json');
  const evidenceCharterPath = join(evidenceDir, 'charter.json');

  if (existsSync(evidenceCharterPath)) {
    evidenceCharter = readJson<EvidenceCharter>(evidenceCharterPath);
  }

  if (existsSync(evidenceIndexPath)) {
    evidenceIndex = readJson<EvidenceIndex>(evidenceIndexPath);
    const topicsDir = join(evidenceDir, 'topics');
    if (existsSync(topicsDir)) {
      for (const entry of readdirSync(topicsDir)) {
        if (!entry.endsWith('.json')) continue;
        const topic = readJson<EvidenceTopicDetail>(join(topicsDir, entry));
        if (topic && topic.slug) {
          evidenceTopics.set(topic.slug, topic);
        }
      }
    }
  } else if (options?.requireEvidence) {
    throw new Error(`Missing evidence index file: ${evidenceIndexPath}`);
  }

  return {
    dataDir: dir,
    foodsData,
    driData,
    evidenceIndex,
    evidenceTopics,
    evidenceCharter,
  };
}

export function createEngineFromDataDir(
  dataDir?: string,
  options?: LoadDataOptions,
): NutritionEngine {
  const loaded = loadDataFromDir(dataDir, options);
  return new NutritionEngine(
    loaded.foodsData,
    loaded.driData,
    loaded.evidenceIndex,
    loaded.evidenceTopics,
    loaded.evidenceCharter,
  );
}
