import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(clientRoot, '../..');
const dataRoot = path.join(repoRoot, 'data');
const outDir = path.join(clientRoot, 'src', 'data');

fs.mkdirSync(outDir, { recursive: true });

// 1. Sync brand.config.json cleanly so a 1-file edit updates the entire UI
const brandSrc = path.join(repoRoot, 'brand.config.json');
const brandFallback = {
  slug: 'nutriscope',
  name_zh: '透食镜',
  name_en: 'NutriScope',
  slogan_zh: '不打码、不锁表，做天然食物的微量元素「透食镜」',
  slogan_en: 'Full-scope micronutrient clarity for natural whole foods.',
  tagline_zh: '免费透视原型食物宏量与 37 项微量营养素',
  tagline_en: '100% free, open-source whole-food micronutrient database and MCP server.',
  license: 'MIT',
  data_license: 'CC0-1.0',
};
let brand = brandFallback;
if (fs.existsSync(brandSrc)) {
  const raw = JSON.parse(fs.readFileSync(brandSrc, 'utf8'));
  brand = {
    ...brandFallback,
    ...raw,
    name_zh: raw.name_zh && raw.name_zh !== 'TBD' ? raw.name_zh : brandFallback.name_zh,
    name_en: raw.name_en && raw.name_en !== 'TBD' ? raw.name_en : brandFallback.name_en,
  };
}
fs.writeFileSync(path.join(outDir, 'brand.json'), JSON.stringify(brand, null, 2));

// 2. Sync DRIs China 2023
const driSrc = path.join(dataRoot, 'dri-china-2023.json');
if (!fs.existsSync(driSrc)) {
  throw new Error(`Missing required file: ${driSrc}`);
}
fs.copyFileSync(driSrc, path.join(outDir, 'dri-china-2023.json'));

// 3. Sync foods dataset (prefer compact foods.min.json for offline Mini Program & PWA bundling)
const foodsMinSrc = path.join(dataRoot, 'foods.min.json');
const foodsFullSrc = path.join(dataRoot, 'foods.json');
let foodsSourcePath = '';
if (fs.existsSync(foodsMinSrc)) {
  foodsSourcePath = foodsMinSrc;
  fs.copyFileSync(foodsMinSrc, path.join(outDir, 'foods.min.json'));
} else if (fs.existsSync(foodsFullSrc)) {
  foodsSourcePath = foodsFullSrc;
  const parsed = JSON.parse(fs.readFileSync(foodsFullSrc, 'utf8'));
  fs.writeFileSync(path.join(outDir, 'foods.min.json'), JSON.stringify(parsed));
} else {
  throw new Error(`Missing foods dataset under ${dataRoot}`);
}

// 4. Sync evidence charter + index + topic details into one compact JSON module (zero fs calls in Taro runtime)
const evidenceDir = path.join(dataRoot, 'evidence');
const evidenceCharterPath = path.join(evidenceDir, 'charter.json');
const evidenceIndexPath = path.join(evidenceDir, 'index.json');
const evidenceTopicsDir = path.join(evidenceDir, 'topics');
const evidenceCharter = fs.existsSync(evidenceCharterPath)
  ? JSON.parse(fs.readFileSync(evidenceCharterPath, 'utf8'))
  : null;
const evidenceIndex = JSON.parse(fs.readFileSync(evidenceIndexPath, 'utf8'));
const evidenceTopicsMap = {};

if (fs.existsSync(evidenceTopicsDir)) {
  for (const file of fs.readdirSync(evidenceTopicsDir).sort()) {
    if (!file.endsWith('.json')) continue;
    const topic = JSON.parse(fs.readFileSync(path.join(evidenceTopicsDir, file), 'utf8'));
    evidenceTopicsMap[topic.slug] = topic;
  }
}

fs.writeFileSync(
  path.join(outDir, 'evidence-bundle.json'),
  JSON.stringify({ charter: evidenceCharter, index: evidenceIndex, topics: evidenceTopicsMap }),
);

// 5. Generate compact PWA manifest synced with brand.config.json
const publicDir = path.join(clientRoot, 'public');
fs.mkdirSync(publicDir, { recursive: true });
const manifest = {
  name: `${brand.name_zh} · ${brand.name_en}`,
  short_name: brand.name_zh,
  description: brand.slogan_zh || brand.tagline_zh,
  start_url: './',
  display: 'standalone',
  background_color: '#F7F6F2',
  theme_color: '#1E563B',
  icons: [
    {
      src: './icon.svg',
      sizes: 'any',
      type: 'image/svg+xml',
      purpose: 'any maskable',
    },
  ],
};
fs.writeFileSync(path.join(publicDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

const foodsMeta = JSON.parse(fs.readFileSync(path.join(outDir, 'foods.min.json'), 'utf8'));
const foodsBytes = fs.statSync(path.join(outDir, 'foods.min.json')).size;
const evBytes = fs.statSync(path.join(outDir, 'evidence-bundle.json')).size;

console.log(
  `[sync-data] Brand: ${brand.name_zh} (${brand.name_en}) | Foods: ${foodsMeta.count} from ${path.basename(foodsSourcePath)} (${(foodsBytes / 1024).toFixed(1)} KB) | Evidence topics: ${Object.keys(evidenceTopicsMap).length} (${(evBytes / 1024).toFixed(1)} KB)`,
);
