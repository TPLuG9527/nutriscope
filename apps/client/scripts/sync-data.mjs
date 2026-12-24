import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const clientRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(clientRoot, '../..');
const dataRoot = path.join(repoRoot, 'data');
const outDir = path.join(clientRoot, 'src', 'data');
fs.mkdirSync(outDir, { recursive: true });

// 1. Sync brand.config.json (single-file brand switch)
const brandFallback = {
  slug: 'nutriscope', name_zh: '透食镜', name_en: 'NutriScope',
  slogan_zh: '不打码、不锁表，做天然食物的微量元素「透食镜」',
  slogan_en: 'Full-scope micronutrient clarity for natural whole foods.',
  tagline_zh: '免费透视原型食物宏量与 37 项微量营养素',
  tagline_en: '100% free, open-source whole-food micronutrient database and MCP server.',
  license: 'LicenseRef-MITNC-1.0', data_license: 'CC0-1.0',
};
const brandPath = path.join(repoRoot, 'brand.config.json');
const rawBrand = fs.existsSync(brandPath) ? JSON.parse(fs.readFileSync(brandPath, 'utf8')) : {};
const brand = {
  ...brandFallback, ...rawBrand,
  name_zh: rawBrand.name_zh && rawBrand.name_zh !== 'TBD' ? rawBrand.name_zh : brandFallback.name_zh,
  name_en: rawBrand.name_en && rawBrand.name_en !== 'TBD' ? rawBrand.name_en : brandFallback.name_en,
};
fs.writeFileSync(path.join(outDir, 'brand.json'), JSON.stringify(brand, null, 2));

// 2. Sync DRIs China 2023 + positional foods.compact.json (<2 MB WeApp)
const driSrc = path.join(dataRoot, 'dri-china-2023.json');
const foodsCompactSrc = path.join(dataRoot, 'foods.compact.json');
if (!fs.existsSync(driSrc) || !fs.existsSync(foodsCompactSrc)) {
  throw new Error(`Missing required dataset under ${dataRoot}`);
}
fs.copyFileSync(driSrc, path.join(outDir, 'dri-china-2023.json'));
const oldMin = path.join(outDir, 'foods.min.json');
if (fs.existsSync(oldMin)) fs.unlinkSync(oldMin);
const compactOut = path.join(outDir, 'foods.compact.json');
fs.copyFileSync(foodsCompactSrc, compactOut);
const foodsCount = JSON.parse(fs.readFileSync(compactOut, 'utf8')).count;

// 3. Bundle evidence charter + index + topics (zero fs calls in Taro runtime)
const evDir = path.join(dataRoot, 'evidence');
const charterPath = path.join(evDir, 'charter.json');
const charter = fs.existsSync(charterPath) ? JSON.parse(fs.readFileSync(charterPath, 'utf8')) : null;
const index = JSON.parse(fs.readFileSync(path.join(evDir, 'index.json'), 'utf8'));
const topicsDir = path.join(evDir, 'topics');
const topics = {};
if (fs.existsSync(topicsDir)) {
  for (const f of fs.readdirSync(topicsDir).sort()) {
    if (!f.endsWith('.json')) continue;
    const t = JSON.parse(fs.readFileSync(path.join(topicsDir, f), 'utf8'));
    topics[t.slug] = t;
  }
}
const evOut = path.join(outDir, 'evidence-bundle.json');
fs.writeFileSync(evOut, JSON.stringify({ charter, index, topics }));

// 4. Sync PWA manifest
const pubDir = path.join(clientRoot, 'public');
fs.mkdirSync(pubDir, { recursive: true });
fs.writeFileSync(path.join(pubDir, 'manifest.json'), JSON.stringify({
  name: `${brand.name_zh} · ${brand.name_en}`, short_name: brand.name_zh,
  description: brand.slogan_zh || brand.tagline_zh, start_url: './',
  display: 'standalone', background_color: '#F7F6F2', theme_color: '#1E563B',
  icons: [{ src: './icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
}, null, 2));

console.log(`[sync-data] Brand: ${brand.name_zh} (${brand.name_en}) | Foods: ${foodsCount} → foods.compact.json (${(fs.statSync(compactOut).size / 1024).toFixed(1)} KB) | Evidence topics: ${Object.keys(topics).length} (${(fs.statSync(evOut).size / 1024).toFixed(1)} KB)`);
