import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateCompactFoodsDataset } from './compact.js';
import type { CompactFoodsDataset } from './compact.js';
import { NutritionEngine } from './engine.js';
import type { DriDataset, EvidenceCharter, EvidenceIndex, EvidenceTopicDetail, FoodsDataset } from './types.js';

export interface LoadedDatasets {
  dataDir: string;
  foodsData: FoodsDataset;
  driData: DriDataset;
  evidenceIndex?: EvidenceIndex;
  evidenceTopics: Map<string, EvidenceTopicDetail>;
  evidenceCharter?: EvidenceCharter;
}

export interface LoadDataOptions { useMinified?: boolean; useCompact?: boolean; requireEvidence?: boolean; }

const readJson = <T>(p: string): T => JSON.parse(readFileSync(p, 'utf-8')) as T;
const hasFoods = (dir: string) =>
  existsSync(join(dir, 'dri-china-2023.json')) &&
  (existsSync(join(dir, 'foods.json')) || existsSync(join(dir, 'foods.min.json')) || existsSync(join(dir, 'foods.compact.json')));

export function resolveDefaultDataDir(startDir?: string): string {
  const candidates = [process.env.WHOLEFOOD_DATA_DIR, startDir, process.cwd(), dirname(fileURLToPath(import.meta.url))]
    .filter((v): v is string => Boolean(v?.trim()));
  for (const base of candidates) {
    let cur = resolve(base);
    for (let depth = 0; depth < 8; depth += 1) {
      if (hasFoods(join(cur, 'data'))) return join(cur, 'data');
      if (hasFoods(cur)) return cur;
      const parent = dirname(cur);
      if (parent === cur) break;
      cur = parent;
    }
  }
  throw new Error('Could not locate data/ directory containing foods.json and dri-china-2023.json. Set WHOLEFOOD_DATA_DIR or pass dataDir explicitly.');
}

export function loadDataFromDir(dataDir?: string, options?: LoadDataOptions): LoadedDatasets {
  const dir = dataDir ? resolve(dataDir) : resolveDefaultDataDir();
  const preferred = options?.useCompact ? 'foods.compact.json' : options?.useMinified ? 'foods.min.json' : 'foods.json';
  const foodsPath = [preferred, 'foods.json', 'foods.min.json', 'foods.compact.json'].map((f) => join(dir, f)).find(existsSync);
  if (!foodsPath) throw new Error(`Missing foods dataset file in ${dir}`);
  const driPath = join(dir, 'dri-china-2023.json');
  if (!existsSync(driPath)) throw new Error(`Missing DRIs reference file: ${driPath}`);

  const raw = readJson<FoodsDataset | CompactFoodsDataset>(foodsPath);
  const foodsData = 'nutrient_keys' in raw && Array.isArray(raw.foods[0]) ? inflateCompactFoodsDataset(raw as CompactFoodsDataset) : (raw as FoodsDataset);
  const driData = readJson<DriDataset>(driPath);

  const evidenceDir = join(dir, 'evidence');
  const charterPath = join(evidenceDir, 'charter.json');
  const indexPath = join(evidenceDir, 'index.json');
  const evidenceCharter = existsSync(charterPath) ? readJson<EvidenceCharter>(charterPath) : undefined;
  let evidenceIndex: EvidenceIndex | undefined;
  const evidenceTopics = new Map<string, EvidenceTopicDetail>();

  if (existsSync(indexPath)) {
    evidenceIndex = readJson<EvidenceIndex>(indexPath);
    const topicsDir = join(evidenceDir, 'topics');
    if (existsSync(topicsDir)) {
      for (const file of readdirSync(topicsDir)) {
        if (!file.endsWith('.json')) continue;
        const topic = readJson<EvidenceTopicDetail>(join(topicsDir, file));
        if (topic?.slug) evidenceTopics.set(topic.slug, topic);
      }
    }
  } else if (options?.requireEvidence) {
    throw new Error(`Missing evidence index file: ${indexPath}`);
  }

  return { dataDir: dir, foodsData, driData, evidenceIndex, evidenceTopics, evidenceCharter };
}

export function createEngineFromDataDir(dataDir?: string, options?: LoadDataOptions): NutritionEngine {
  const l = loadDataFromDir(dataDir, options);
  return new NutritionEngine(l.foodsData, l.driData, l.evidenceIndex, l.evidenceTopics, l.evidenceCharter);
}
