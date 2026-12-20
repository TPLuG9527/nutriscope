import type { FoodItem, SearchMatchField } from './types.js';

export interface IndexedFood {
  food: FoodItem;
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
  tagsLower: string[];
  stateLabelZh: string;
  combinedCorpus: string;
}

const STATE_LABELS: Record<string, string> = {
  raw: '生 raw',
  cooked: '熟 cooked',
  dried: '干 dried',
};

const DERIVATIVE_SUFFIX_TERMS = ['面粉', '油', '粉', '酱', '渣', '糠', '奶', '饮'] as const;
const DERIVATIVE_CATEGORIES = new Set(['oils_fats']);
const STEM_KERNEL_CATEGORIES = new Set(['nuts_seeds', 'legumes']);

export function normalizeQuery(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[（()）,，、/]+/g, ' ')
    .replace(/\s+/g, ' ');
}

function extractBases(raw: string): string[] {
  const withoutParens = raw
    .toLowerCase()
    .replace(/[（(][^）)]*[）)]/g, ' ')
    .trim();
  const segments = withoutParens
    .split(/[/、，,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return segments.length > 0 ? Array.from(new Set(segments)) : [raw.toLowerCase().trim()];
}

function extractSearchPrefixes(bases: string[]): string[] {
  const prefixes: string[] = [];
  for (const base of bases) {
    if (base.length >= 3 && base.startsWith('鲜')) {
      prefixes.push(base.slice(1));
    }
  }
  return Array.from(new Set(prefixes));
}

function extractKernelStems(bases: string[], category: string): string[] {
  if (!STEM_KERNEL_CATEGORIES.has(category)) return [];
  const stems: string[] = [];
  for (const base of bases) {
    if (base.length >= 3 && base.endsWith('仁')) {
      stems.push(base.slice(0, -1));
    }
  }
  return Array.from(new Set(stems));
}

function getMatchedDerivativeSuffix(text: string, token: string, query: string): string | null {
  let idx = text.indexOf(token);
  while (idx !== -1) {
    const after = text.slice(idx + token.length);
    const hit = DERIVATIVE_SUFFIX_TERMS.find(
      (term) => after.startsWith(term) && !query.endsWith(term),
    );
    if (hit) return hit;
    idx = text.indexOf(token, idx + 1);
  }
  return null;
}

export function indexFood(food: FoodItem): IndexedFood {
  const nameZhLower = food.name_zh.toLowerCase();
  const nameZhBases = extractBases(food.name_zh);
  const nameZhPrefixes = extractSearchPrefixes(nameZhBases);
  const nameZhStems = extractKernelStems(nameZhBases, food.category);
  const baseNameLen = Math.min(...nameZhBases.map((b) => b.length));

  const aliasesZhLower = (food.aliases_zh ?? []).map((a) => a.toLowerCase());
  const aliasZhBases = Array.from(new Set((food.aliases_zh ?? []).flatMap(extractBases)));
  const aliasZhStems = extractKernelStems(aliasZhBases, food.category);

  const nameEnLower = food.name_en.toLowerCase();
  const nameEnTokens = nameEnLower.split(/[^a-z0-9]+/).filter(Boolean);
  const pinyinSpaced = (food.pinyin ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
  const pinyinCompact = pinyinSpaced.replace(/\s+/g, '');
  const initialsLower = (food.pinyin_initials ?? '').toLowerCase().trim();
  const tagsLower = (food.tags ?? []).map((t) => t.toLowerCase());
  const stateLabelZh = STATE_LABELS[food.state] ?? food.state;

  const combinedCorpus = [
    food.id.toLowerCase(),
    nameZhLower,
    aliasesZhLower.join(' '),
    nameEnLower,
    pinyinSpaced,
    pinyinCompact,
    initialsLower,
    food.category.toLowerCase(),
    food.origin.toLowerCase(),
    stateLabelZh,
    tagsLower.join(' '),
  ].join(' ');

  return {
    food,
    idLower: food.id.toLowerCase(),
    nameZhLower,
    nameZhBases,
    nameZhPrefixes,
    nameZhStems,
    baseNameLen,
    aliasesZhLower,
    aliasZhBases,
    aliasZhStems,
    nameEnLower,
    nameEnTokens,
    pinyinCompact,
    pinyinSpaced,
    initialsLower,
    tagsLower,
    stateLabelZh,
    combinedCorpus,
  };
}

function isSubsequence(needle: string, haystack: string): boolean {
  if (needle.length < 2 || haystack.length < needle.length) return false;
  let i = 0;
  for (let j = 0; j < haystack.length && i < needle.length; j += 1) {
    if (haystack[j] === needle[i]) i += 1;
  }
  return i === needle.length;
}

export function scoreSingleToken(
  idx: IndexedFood,
  token: string,
  compactToken: string,
): { score: number; field: SearchMatchField; cleanMatch?: boolean } | null {
  // Exact full-name / ID / canonical base-name matches
  if (idx.idLower === token) return { score: 1000, field: 'id', cleanMatch: true };
  if (idx.nameZhLower === token) return { score: 1000, field: 'name_zh', cleanMatch: true };
  if (idx.nameZhBases.includes(token)) return { score: 970, field: 'name_zh', cleanMatch: true };
  if (idx.aliasesZhLower.includes(token)) return { score: 950, field: 'alias_zh', cleanMatch: true };
  if (idx.aliasZhBases.includes(token)) return { score: 935, field: 'alias_zh', cleanMatch: true };
  if (idx.nameEnLower === token) return { score: 920, field: 'name_en', cleanMatch: true };
  if (idx.nameZhStems.includes(token)) return { score: 910, field: 'name_zh', cleanMatch: true };
  if (idx.aliasZhStems.includes(token)) return { score: 890, field: 'alias_zh', cleanMatch: true };
  if (compactToken && idx.pinyinCompact === compactToken) {
    return { score: 880, field: 'pinyin', cleanMatch: true };
  }
  if (compactToken && idx.initialsLower === compactToken) {
    return { score: 820, field: 'pinyin_initials', cleanMatch: true };
  }

  // Head-noun suffix matches on canonical bases (e.g. "原味酸奶" ends with "酸奶", "北豆腐" ends with "豆腐")
  if (token.length >= 2) {
    if (idx.nameZhBases.some((b) => b.endsWith(token))) {
      return { score: 810, field: 'name_zh', cleanMatch: true };
    }
    if (idx.aliasZhBases.some((b) => b.endsWith(token))) {
      return { score: 785, field: 'alias_zh', cleanMatch: true };
    }
  }

  // Prefix matches (including stripped leading "鲜", e.g. "鲜椰子肉" -> "椰子肉", "鲜虾仁" -> "虾仁")
  if (
    idx.nameZhBases.some((b) => b.startsWith(token)) ||
    idx.nameZhPrefixes.some((p) => p.startsWith(token)) ||
    idx.nameZhLower.startsWith(token)
  ) {
    return { score: 760, field: 'name_zh' };
  }
  if (idx.aliasZhBases.some((b) => b.startsWith(token)) || idx.aliasesZhLower.some((a) => a.startsWith(token))) {
    return { score: 720, field: 'alias_zh' };
  }
  if (idx.nameEnLower.startsWith(token)) return { score: 700, field: 'name_en' };
  if (
    compactToken &&
    (idx.pinyinSpaced.startsWith(token) || idx.pinyinCompact.startsWith(compactToken))
  ) {
    return { score: 660, field: 'pinyin' };
  }
  if (compactToken && idx.initialsLower.startsWith(compactToken)) {
    return { score: 620, field: 'pinyin_initials' };
  }

  // English word boundary match
  if (idx.nameEnTokens.some((w) => w === token)) return { score: 600, field: 'name_en' };
  if (idx.nameEnTokens.some((w) => w.startsWith(token))) return { score: 560, field: 'name_en' };

  // Contains matches
  if (idx.nameZhLower.includes(token)) return { score: 520, field: 'name_zh' };
  if (idx.aliasesZhLower.some((a) => a.includes(token))) return { score: 480, field: 'alias_zh' };
  if (idx.nameEnLower.includes(token)) return { score: 440, field: 'name_en' };
  if (
    compactToken &&
    (idx.pinyinSpaced.includes(token) || idx.pinyinCompact.includes(compactToken))
  ) {
    return { score: 400, field: 'pinyin' };
  }
  if (compactToken && idx.initialsLower.includes(compactToken)) {
    return { score: 360, field: 'pinyin_initials' };
  }

  // Subsequence fuzzy fallback (helps with slight skipped chars)
  if (isSubsequence(token, idx.nameZhLower)) {
    return {
      score: Math.max(150, 260 - (idx.nameZhLower.length - token.length) * 5),
      field: 'name_zh',
    };
  }
  if (idx.aliasesZhLower.some((a) => isSubsequence(token, a))) {
    return { score: 220, field: 'alias_zh' };
  }
  if (compactToken.length >= 3 && isSubsequence(compactToken, idx.pinyinCompact)) {
    return {
      score: Math.max(140, 210 - (idx.pinyinCompact.length - compactToken.length) * 3),
      field: 'pinyin',
    };
  }

  return null;
}

function getDerivativePenalty(
  idx: IndexedFood,
  normalizedQuery: string,
  match: { field: SearchMatchField; cleanMatch?: boolean },
): number {
  if (match.cleanMatch) return 0;

  if (
    DERIVATIVE_CATEGORIES.has(idx.food.category) &&
    !normalizedQuery.endsWith('油') &&
    !normalizedQuery.endsWith('脂')
  ) {
    return 320;
  }

  if (match.field === 'name_zh' || match.field === 'alias_zh') {
    const bases = match.field === 'name_zh' ? idx.nameZhBases : idx.aliasZhBases;
    const rawValues = match.field === 'name_zh' ? [idx.nameZhLower] : idx.aliasesZhLower;
    if (
      bases.some((b) => getMatchedDerivativeSuffix(b, normalizedQuery, normalizedQuery) !== null) ||
      rawValues.some((v) => getMatchedDerivativeSuffix(v, normalizedQuery, normalizedQuery) !== null)
    ) {
      return 320;
    }
  }

  return 0;
}

export function scoreFoodMatch(
  idx: IndexedFood,
  rawQuery: string,
): { score: number; field: SearchMatchField } | null {
  const normalized = normalizeQuery(rawQuery);
  if (!normalized) {
    return { score: idx.food.source === 'usda_foundation' ? 10 : 1, field: 'browse' };
  }

  const compact = normalized.replace(/\s+/g, '');
  const single = scoreSingleToken(idx, normalized, compact);

  let best: { score: number; field: SearchMatchField; cleanMatch?: boolean } | null = single;

  // Multi-token AND match (e.g. "鸡胸 熟" or "salmon raw")
  const tokens = normalized.split(' ').filter(Boolean);
  if (tokens.length > 1) {
    let totalScore = 0;
    let allMatched = true;
    for (const token of tokens) {
      const tokenCompact = token.replace(/\s+/g, '');
      const hit = scoreSingleToken(idx, token, tokenCompact);
      if (hit) {
        totalScore += hit.score;
      } else if (idx.combinedCorpus.includes(token)) {
        totalScore += 300;
      } else {
        allMatched = false;
        break;
      }
    }

    if (allMatched) {
      const multiScore = Math.round(totalScore / tokens.length) + 40;
      if (!best || multiScore > best.score) {
        best = { score: multiScore, field: 'multi_token', cleanMatch: false };
      }
    }
  }

  if (!best) return null;

  // Tie-break boosts & derivative demotion
  let finalScore = best.score;
  finalScore -= getDerivativePenalty(idx, normalized, best);
  if (idx.food.source === 'usda_foundation') finalScore += 6;
  if (idx.food.state === 'raw') finalScore += 2;
  const lenPenalty = Math.min(20, Math.max(0, idx.baseNameLen - 2) * 1.2);
  finalScore = Math.round((finalScore - lenPenalty) * 10) / 10;

  return { score: finalScore, field: best.field };
}
