import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { FOOD_CATEGORIES } from '@wholefood/core';

const clientRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcRoot = path.join(clientRoot, 'src');

function walk(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, exts));
    else if (exts.some((ext) => e.name.endsWith(ext))) out.push(p);
  }
  return out;
}

function loadFormatModule() {
  const source = fs.readFileSync(path.join(srcRoot, 'utils', 'format.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);
}

// Deterministic mulberry32 PRNG for reproducible property tests
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('Bug #2 Property: formatNutrientValue preserves null vs 0 & Swiss tabular precision (500+ randomized trials)', async () => {
  const { formatNutrientValue, formatNum } = await loadFormatModule();
  const units = ['g', 'mg', 'μg', 'kcal', 'kJ'];
  const rand = prng(20261221);

  for (const u of units) {
    assert.equal(formatNutrientValue(null, u), '—');
    assert.equal(formatNutrientValue(undefined, u), '—');
    assert.equal(formatNutrientValue(Number.NaN, u), '—');
    assert.equal(formatNutrientValue(0, u), u === 'kcal' || u === 'kJ' ? `0 ${u}` : `0.0 ${u}`);
  }

  for (let i = 0; i < 500; i += 1) {
    const unit = units[Math.floor(rand() * units.length)];
    const bucket = i % 5;
    const val =
      bucket === 0 ? 0
        : bucket === 1 ? rand() * 0.0099 + 0.0001
          : bucket === 2 ? rand() * 0.98 + 0.01
            : bucket === 3 ? rand() * 98.9 + 1
              : rand() * 1500 + 100;
    const signed = i % 17 === 0 ? -val : val;
    const out = formatNutrientValue(signed, unit);
    assert.ok(out.endsWith(` ${unit}`), `Expected unit suffix on "${out}"`);
    assert.ok(!/NaN|undefined|Infinity/.test(out), `Invalid output "${out}" for ${signed} ${unit}`);
    const numPart = out.slice(0, out.length - unit.length - 1);
    const abs = Math.abs(signed);
    if (unit === 'kcal' || unit === 'kJ' || abs >= 100) {
      assert.match(numPart, /^-?\d+$/, `Expected integer for ${signed} ${unit}, got ${numPart}`);
    } else if (signed === 0 || abs >= 1) {
      assert.match(numPart, /^-?\d+\.\d$/, `Expected 1 decimal for ${signed} ${unit}, got ${numPart}`);
    } else if (abs >= 0.01) {
      assert.match(numPart, /^-?\d+\.\d{2}$/, `Expected 2 decimals for ${signed} ${unit}, got ${numPart}`);
    } else {
      assert.match(numPart, /^-?\d+\.\d{3}$/, `Expected 3 decimals for ${signed} ${unit}, got ${numPart}`);
    }
    assert.ok(!/NaN|undefined|Infinity/.test(formatNum(signed, 1)));
  }
});

test('Bug #2 Static Copy Guard: zero internal/stale strings in apps/client/src', () => {
  const forbidden = ['OPTION B', '查原素', /\bTBD\b/];
  const files = walk(srcRoot, ['.ts', '.tsx', '.scss']);
  const hits = [];
  for (const f of files) {
    if (f.includes(`${path.sep}data${path.sep}`)) continue;
    const text = fs.readFileSync(f, 'utf8');
    for (const pat of forbidden) {
      const matched = typeof pat === 'string' ? text.includes(pat) : pat.test(text);
      if (matched) hits.push(`${path.relative(clientRoot, f)} matched ${pat}`);
    }
  }
  assert.deepEqual(hits, [], `Found forbidden copy:\n${hits.join('\n')}`);
});

test('Bug #3 Dev-Server Guard: React Refresh devDependencies exist', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(clientRoot, 'package.json'), 'utf8'));
  assert.ok(pkg.devDependencies?.['@pmmmwh/react-refresh-webpack-plugin'], 'Missing @pmmmwh/react-refresh-webpack-plugin');
  assert.ok(pkg.devDependencies?.['react-refresh'], 'Missing react-refresh');
});

test('Bug #6 Category Completeness, Pure Taro TSX & Legal WXSS Guard', async () => {
  const { CATEGORY_LABELS_ZH } = await loadFormatModule();
  for (const cat of FOOD_CATEGORIES) {
    assert.ok(typeof CATEGORY_LABELS_ZH[cat] === 'string' && CATEGORY_LABELS_ZH[cat].length > 0, `Missing label for ${cat}`);
  }

  const tsxFiles = walk(srcRoot, ['.tsx']);
  const htmlTagRe = /<(div|span|button|img|a|table|p)(\s|>|\/)/;
  const htmlHits = [];
  for (const f of tsxFiles) {
    const text = fs.readFileSync(f, 'utf8');
    if (htmlTagRe.test(text)) htmlHits.push(path.relative(clientRoot, f));
  }
  assert.deepEqual(htmlHits, [], `Raw HTML tags forbidden in Taro TSX: ${htmlHits.join(', ')}`);

  const scssFiles = walk(srcRoot, ['.scss']);
  const starHits = [];
  for (const f of scssFiles) {
    const text = fs.readFileSync(f, 'utf8');
    // Strip block & line comments before checking universal selector
    const clean = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
    if (/(^|[,{}\s])\*\s*[{,]/m.test(clean)) starHits.push(path.relative(clientRoot, f));
  }
  assert.deepEqual(starHits, [], `Illegal WXSS universal selector '*' in: ${starHits.join(', ')}`);
});

test('Packaging Guard: WeApp strictly < 2.00 MB with zero real-foods; H5 has 520 verified JPEGs', () => {
  const weappDir = path.join(clientRoot, 'dist', 'weapp');
  const h5PhotosDir = path.join(clientRoot, 'dist', 'h5', 'real-foods');
  assert.ok(fs.existsSync(weappDir), 'dist/weapp missing — run npm run build:weapp first');
  assert.equal(fs.existsSync(path.join(weappDir, 'real-foods')), false, 'dist/weapp must NOT bundle real-foods/');

  let weappBytes = 0;
  for (const f of walk(weappDir, [''])) {
    weappBytes += fs.statSync(f).size;
  }
  assert.ok(weappBytes < 2 * 1024 * 1024, `dist/weapp exceeded 2 MB: ${weappBytes} bytes`);

  assert.ok(fs.existsSync(h5PhotosDir), 'dist/h5/real-foods missing — run npm run build:h5 first');
  const entries = fs.readdirSync(h5PhotosDir);
  const jpgs = entries.filter((n) => n.endsWith('.jpg'));
  const others = entries.filter((n) => !n.endsWith('.jpg'));
  assert.equal(others.length, 0, `Unexpected non-JPEG files in dist/h5/real-foods: ${others.join(', ')}`);
  assert.ok(jpgs.length >= 520, `Expected >= 520 JPEGs in dist/h5/real-foods, got ${jpgs.length}`);

  // Bug #9 WeApp ES-compat guard: WeChat DevTools uploader (es6:false) rejects ES2020 ?. / ?? / parameterless catch
  const weappJsFiles = walk(weappDir, ['.js']);
  const es2020Re = /\?\.(?!\d)|\?\?|catch\s*\{/;
  const esHits = [];
  for (const f of weappJsFiles) {
    const text = fs.readFileSync(f, 'utf8');
    const m = text.match(es2020Re);
    if (m) esHits.push(`${path.relative(weappDir, f)} matched "${m[0]}"`);
  }
  assert.deepEqual(esHits, [], `Un-transpiled ES2020 syntax in dist/weapp (breaks WeChat upload):\n${esHits.join('\n')}`);
});

test('Security & Sanitization Guard: touristappid placeholder only, zero real AppID/AppSecret/CloudBase envId in source', () => {
  const projCfgPath = path.join(clientRoot, 'project.config.json');
  const projCfg = JSON.parse(fs.readFileSync(projCfgPath, 'utf8'));
  assert.equal(projCfg.appid, 'touristappid', `apps/client/project.config.json must stay sanitized as "touristappid", got "${projCfg.appid}"`);
  // Bug #10 Guard: WeChat uploader double-minification & unused-file stripping silently break Taro bundles on real devices
  assert.equal(projCfg.setting?.minified, false, 'project.config.json setting.minified must stay false (Taro Webpack already minifies)');
  assert.equal(projCfg.setting?.ignoreUploadUnusedFiles, false, 'project.config.json setting.ignoreUploadUnusedFiles must stay false (prevents stripping Taro chunks/assets)');
  assert.equal(projCfg.setting?.ignoreDevUnusedFiles, false, 'project.config.json setting.ignoreDevUnusedFiles must stay false');

  const repoRoot = path.resolve(clientRoot, '../..');
  const scanFiles = [
    projCfgPath,
    ...walk(path.join(clientRoot, 'src'), ['.ts', '.tsx', '.js', '.mjs']),
    ...walk(path.join(clientRoot, 'config'), ['.ts', '.js']),
    ...walk(path.join(repoRoot, 'packages', 'core', 'src'), ['.ts']),
    ...walk(path.join(repoRoot, 'packages', 'mcp-server', 'src'), ['.ts']),
    ...walk(path.join(repoRoot, 'site'), ['.html', '.css', '.js']),
  ];
  const secretRe = /\bwx[0-9a-f]{16}\b|AppSecret|app_secret|wx\.cloud|cloud1-[a-z0-9-]+|BEGIN\s+(RSA\s+)?PRIVATE\s+KEY/i;
  const hits = [];
  for (const f of scanFiles) {
    if (f.includes(`${path.sep}data${path.sep}`)) continue;
    const m = fs.readFileSync(f, 'utf8').match(secretRe);
    if (m) hits.push(`${path.relative(repoRoot, f)} matched "${m[0]}"`);
  }
  assert.deepEqual(hits, [], `Potential WeChat secret / real AppID / CloudBase leak detected:\n${hits.join('\n')}`);
});
