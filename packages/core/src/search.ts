import type { FoodItem, SearchMatchField } from './types.js';

export interface IndexedFood {
  food: FoodItem;
  idx: number;
  idLower: string;
  nameZhLower: string;
  nameZhBases: string[];
  nameZhPrefixes: string[];
  nameZhStems: string[];
  baseNameLen: number;
  aliasesZhLower: string[];
  aliasZhBases: string[];
  aliasZhStems: string[];
  nameEnLower: string;
  nameEnTokens: string[];
  pinyinCompact: string;
  pinyinSpaced: string;
  initialsLower: string;
  combinedCorpus: string;
  isFoundation: boolean;
  isRaw: boolean;
  isOilFat: boolean;
  isNaturalPowder: boolean;
  lenPenalty: number;
}

export interface SearchIndex {
  foods: IndexedFood[];
  byId: Map<string, IndexedFood>;
  byNameZh: Map<string, IndexedFood>;
  byAliasZh: Map<string, IndexedFood>;
  byNameEn: Map<string, IndexedFood>;
  gram1: Map<string, number[]>;
  gram2: Map<string, number[]>;
  browseOrder: number[];
  stamp: Int32Array;
  stampGen: number;
}

const STATE_LABELS: Record<string, string> = { raw: '生 raw', cooked: '熟 cooked', dried: '干 dried' };
const DERIVATIVE_SUFFIX_TERMS = ['面粉', '油', '粉', '酱', '渣', '糠', '奶', '饮'] as const;
const STEM_CATS = new Set(['nuts_seeds', 'legumes']);

export function normalizeQuery(input: string): string {
  return input.trim().toLowerCase().replace(/[（()）,，、/]+/g, ' ').replace(/\s+/g, ' ');
}

function extractBases(raw: string): string[] {
  const clean = raw.toLowerCase().replace(/[（(][^）)]*[）)]/g, ' ').trim();
  const segs = clean.split(/[/、，,]+/).map((s) => s.trim()).filter(Boolean);
  return segs.length > 0 ? Array.from(new Set(segs)) : [raw.toLowerCase().trim()];
}

function extractStems(bases: string[], category: string): string[] {
  if (!STEM_CATS.has(category)) return [];
  return Array.from(new Set(bases.filter((b) => b.length >= 3 && b.endsWith('仁')).map((b) => b.slice(0, -1))));
}

function pushPosting(map: Map<string, number[]>, key: string, docId: number): void {
  const list = map.get(key);
  if (!list) map.set(key, [docId]);
  else if (list[list.length - 1] !== docId) list.push(docId);
}

function indexTextGrams(map1: Map<string, number[]>, map2: Map<string, number[]>, text: string, docId: number): void {
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch !== ' ') pushPosting(map1, ch, docId);
    if (i + 1 < text.length) {
      const next = text[i + 1];
      if (ch !== ' ' && next !== ' ') pushPosting(map2, ch + next, docId);
    }
  }
}

export function buildSearchIndex(rawFoods: FoodItem[]): SearchIndex {
  const foods = new Array<IndexedFood>(rawFoods.length);
  const byId = new Map<string, IndexedFood>();
  const byNameZh = new Map<string, IndexedFood>();
  const byAliasZh = new Map<string, IndexedFood>();
  const byNameEn = new Map<string, IndexedFood>();
  const gram1 = new Map<string, number[]>();
  const gram2 = new Map<string, number[]>();

  for (let idx = 0; idx < rawFoods.length; idx += 1) {
    const food = rawFoods[idx];
    const idLower = food.id.toLowerCase();
    const nameZhLower = food.name_zh.toLowerCase();
    const nameZhBases = extractBases(food.name_zh);
    const nameZhPrefixes = Array.from(new Set(nameZhBases.filter((b) => b.length >= 3 && b.startsWith('鲜')).map((b) => b.slice(1))));
    const nameZhStems = extractStems(nameZhBases, food.category);
    const baseNameLen = Math.min(...nameZhBases.map((b) => b.length));
    const aliasesZhLower = (food.aliases_zh ?? []).map((a) => a.toLowerCase());
    const aliasZhBases = Array.from(new Set((food.aliases_zh ?? []).flatMap(extractBases)));
    const aliasZhStems = extractStems(aliasZhBases, food.category);
    const nameEnLower = food.name_en.toLowerCase();
    const nameEnTokens = nameEnLower.split(/[^a-z0-9]+/).filter(Boolean);
    const pinyinSpaced = (food.pinyin ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
    const pinyinCompact = pinyinSpaced.replace(/\s+/g, '');
    const initialsLower = (food.pinyin_initials ?? '').toLowerCase().trim();
    const tagsJoined = (food.tags ?? []).join(' ').toLowerCase();
    const combinedCorpus = `${idLower} ${nameZhLower} ${aliasesZhLower.join(' ')} ${nameEnLower} ${pinyinSpaced} ${pinyinCompact} ${initialsLower} ${food.category} ${food.origin} ${STATE_LABELS[food.state] ?? food.state} ${tagsJoined}`;

    const entry: IndexedFood = {
      food, idx, idLower, nameZhLower, nameZhBases, nameZhPrefixes, nameZhStems, baseNameLen,
      aliasesZhLower, aliasZhBases, aliasZhStems, nameEnLower, nameEnTokens,
      pinyinCompact, pinyinSpaced, initialsLower, combinedCorpus,
      isFoundation: food.source === 'usda_foundation',
      isRaw: food.state === 'raw',
      isOilFat: food.category === 'oils_fats',
      isNaturalPowder: food.category === 'natural_powders',
      lenPenalty: Math.min(20, Math.max(0, baseNameLen - 2) * 1.2),
    };
    foods[idx] = entry;
    byId.set(idLower, entry);
    if (!byNameZh.has(nameZhLower)) byNameZh.set(nameZhLower, entry);
    for (const a of aliasesZhLower) if (!byAliasZh.has(a)) byAliasZh.set(a, entry);
    if (!byNameEn.has(nameEnLower)) byNameEn.set(nameEnLower, entry);
    indexTextGrams(gram1, gram2, combinedCorpus, idx);
  }

  // Pre-sort browse order once: Foundation first, then Chinese name.
  const browseOrder = Array.from({ length: rawFoods.length }, (_, i) => i).sort((a, b) => {
    const fa = foods[a], fb = foods[b];
    if (fa.isFoundation !== fb.isFoundation) return fa.isFoundation ? -1 : 1;
    return fa.food.name_zh.localeCompare(fb.food.name_zh, 'zh-Hans-CN');
  });

  return { foods, byId, byNameZh, byAliasZh, byNameEn, gram1, gram2, browseOrder, stamp: new Int32Array(rawFoods.length), stampGen: 0 };
}

function intersectSorted(lists: number[][]): number[] {
  if (lists.length === 0) return [];
  lists.sort((a, b) => a.length - b.length);
  let cur = lists[0];
  for (let l = 1; l < lists.length && cur.length > 0; l += 1) {
    const next = lists[l];
    const out: number[] = [];
    let i = 0, j = 0;
    while (i < cur.length && j < next.length) {
      if (cur[i] === next[j]) { out.push(cur[i]); i += 1; j += 1; }
      else if (cur[i] < next[j]) i += 1;
      else j += 1;
    }
    cur = out;
  }
  return cur;
}

/** O(k) candidate retrieval using 2-gram intersection; falls back to 1-gram union for subsequence typos. */
export function getSearchCandidates(si: SearchIndex, normalized: string): number[] {
  const tokens = normalized.split(' ').filter(Boolean);
  const perTokenLists: number[][] = [];
  for (const token of tokens) {
    const tCompact = token.replace(/\s+/g, '');
    if (tCompact.length === 0) continue;
    if (tCompact.length === 1) {
      const l = si.gram1.get(tCompact);
      if (!l) return [];
      perTokenLists.push(l);
      continue;
    }
    const g2Lists: number[][] = [];
    let missing = false;
    for (let i = 0; i + 1 < tCompact.length; i += 1) {
      const l = si.gram2.get(tCompact.slice(i, i + 2));
      if (!l) { missing = true; break; }
      g2Lists.push(l);
    }
    if (!missing && g2Lists.length > 0) {
      const inter = intersectSorted(g2Lists);
      if (inter.length > 0) { perTokenLists.push(inter); continue; }
    }
    // Typo / subsequence fallback via rarest 1-gram (matches any subsequence containing all chars)
    const g1Lists: number[][] = [];
    for (let i = 0; i < tCompact.length; i += 1) {
      const l = si.gram1.get(tCompact[i]);
      if (!l) { g1Lists.length = 0; break; }
      g1Lists.push(l);
    }
    if (g1Lists.length === 0) return [];
    perTokenLists.push(intersectSorted(g1Lists));
  }
  if (perTokenLists.length === 0) return [];
  const primary = perTokenLists.length === 1 ? perTokenLists[0] : intersectSorted(perTokenLists);
  // Deduplicate cleanly using monotonic stamp if needed (sorted lists are already unique).
  if (primary.length > 0) return primary;
  // Last-resort: union of first-token 1-grams when multi-token phrase had partial mismatch
  if (tokens.length > 1) return [];
  const first = normalized.replace(/\s+/g, '');
  if (first.length < 2) return [];
  si.stampGen = (si.stampGen + 1) | 0;
  if (si.stampGen === 0) { si.stamp.fill(0); si.stampGen = 1; }
  const out: number[] = [];
  for (let i = 0; i < first.length; i += 1) {
    const l = si.gram1.get(first[i]);
    if (!l) continue;
    for (let j = 0; j < l.length; j += 1) {
      const id = l[j];
      if (si.stamp[id] !== si.stampGen) { si.stamp[id] = si.stampGen; out.push(id); }
    }
  }
  return out;
}

function isSubsequence(needle: string, haystack: string): boolean {
  if (needle.length < 2 || haystack.length < needle.length) return false;
  let i = 0;
  for (let j = 0; j < haystack.length && i < needle.length; j += 1) if (haystack[j] === needle[i]) i += 1;
  return i === needle.length;
}

function matchedDerivativeSuffix(text: string, token: string, query: string): string | null {
  for (let pos = text.indexOf(token); pos !== -1; pos = text.indexOf(token, pos + 1)) {
    const after = text.slice(pos + token.length);
    const hit = DERIVATIVE_SUFFIX_TERMS.find((term) => after.startsWith(term) && !query.endsWith(term));
    if (hit) return hit;
  }
  return null;
}

function scoreToken(idx: IndexedFood, token: string, compact: string): { score: number; field: SearchMatchField; clean?: boolean } | null {
  if (idx.idLower === token) return { score: 1000, field: 'id', clean: true };
  if (idx.nameZhLower === token) return { score: 1000, field: 'name_zh', clean: true };
  if (idx.nameZhBases.includes(token)) return { score: 970, field: 'name_zh', clean: true };
  if (idx.aliasesZhLower.includes(token)) return { score: 950, field: 'alias_zh', clean: true };
  if (idx.aliasZhBases.includes(token)) return { score: 935, field: 'alias_zh', clean: true };
  if (idx.nameEnLower === token) return { score: 920, field: 'name_en', clean: true };
  if (idx.nameZhStems.includes(token)) return { score: 910, field: 'name_zh', clean: true };
  if (idx.aliasZhStems.includes(token)) return { score: 890, field: 'alias_zh', clean: true };
  if (compact && idx.pinyinCompact === compact) return { score: 880, field: 'pinyin', clean: true };
  if (compact && idx.initialsLower === compact) return { score: 820, field: 'pinyin_initials', clean: true };
  if (token.length >= 2) {
    if (idx.nameZhBases.some((b) => b.endsWith(token))) return { score: 810, field: 'name_zh', clean: true };
    if (idx.aliasZhBases.some((b) => b.endsWith(token))) return { score: 785, field: 'alias_zh', clean: true };
  }
  if (idx.nameZhBases.some((b) => b.startsWith(token)) || idx.nameZhPrefixes.some((p) => p.startsWith(token)) || idx.nameZhLower.startsWith(token)) return { score: 760, field: 'name_zh' };
  if (idx.aliasZhBases.some((b) => b.startsWith(token)) || idx.aliasesZhLower.some((a) => a.startsWith(token))) return { score: 720, field: 'alias_zh' };
  if (idx.nameEnLower.startsWith(token)) return { score: 700, field: 'name_en' };
  if (compact && (idx.pinyinSpaced.startsWith(token) || idx.pinyinCompact.startsWith(compact))) return { score: 660, field: 'pinyin' };
  if (compact && idx.initialsLower.startsWith(compact)) return { score: 620, field: 'pinyin_initials' };
  if (idx.nameEnTokens.some((w) => w === token)) return { score: 600, field: 'name_en' };
  if (idx.nameEnTokens.some((w) => w.startsWith(token))) return { score: 560, field: 'name_en' };
  if (idx.nameZhLower.includes(token)) return { score: 520, field: 'name_zh' };
  if (idx.aliasesZhLower.some((a) => a.includes(token))) return { score: 480, field: 'alias_zh' };
  if (idx.nameEnLower.includes(token)) return { score: 440, field: 'name_en' };
  if (compact && (idx.pinyinSpaced.includes(token) || idx.pinyinCompact.includes(compact))) return { score: 400, field: 'pinyin' };
  if (compact && idx.initialsLower.includes(compact)) return { score: 360, field: 'pinyin_initials' };
  if (isSubsequence(token, idx.nameZhLower)) return { score: Math.max(150, 260 - (idx.nameZhLower.length - token.length) * 5), field: 'name_zh' };
  if (idx.aliasesZhLower.some((a) => isSubsequence(token, a))) return { score: 220, field: 'alias_zh' };
  if (compact.length >= 3 && isSubsequence(compact, idx.pinyinCompact)) return { score: Math.max(140, 210 - (idx.pinyinCompact.length - compact.length) * 3), field: 'pinyin' };
  return null;
}

export function scoreFoodMatch(idx: IndexedFood, normalized: string): { score: number; field: SearchMatchField } | null {
  if (!normalized) return { score: idx.isFoundation ? 10 : 1, field: 'browse' };
  const compact = normalized.replace(/\s+/g, '');
  let best = scoreToken(idx, normalized, compact);
  const tokens = normalized.split(' ').filter(Boolean);
  if (tokens.length > 1) {
    let total = 0, ok = true;
    for (const t of tokens) {
      const hit = scoreToken(idx, t, t.replace(/\s+/g, ''));
      if (hit) total += hit.score;
      else if (idx.combinedCorpus.includes(t)) total += 300;
      else { ok = false; break; }
    }
    if (ok) {
      const multi = Math.round(total / tokens.length) + 40;
      if (!best || multi > best.score) best = { score: multi, field: 'multi_token', clean: false };
    }
  }
  if (!best) return null;

  let penalty = 0;
  if (!best.clean) {
    if (idx.isOilFat && !normalized.endsWith('油') && !normalized.endsWith('脂')) penalty = 320;
    else if (best.field === 'name_zh' || best.field === 'alias_zh') {
      const list = best.field === 'name_zh' ? [...idx.nameZhBases, idx.nameZhLower] : [...idx.aliasZhBases, ...idx.aliasesZhLower];
      if (list.some((t) => { const s = matchedDerivativeSuffix(t, normalized, normalized); return s !== null && !(idx.isNaturalPowder && s === '粉'); })) penalty = 320;
    }
  }
  const finalScore = best.score - penalty + (idx.isFoundation ? 6 : 0) + (idx.isRaw ? 2 : 0) - idx.lenPenalty;
  return { score: Math.round(finalScore * 10) / 10, field: best.field };
}
