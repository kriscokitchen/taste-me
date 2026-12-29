#!/usr/bin/env node
/**
 * check-taste.mjs — исполняемый линтер визуального вкуса KRISCO (/taste-me v2).
 * Zero-dependency Node ESM.
 *
 * Использование:
 *   node ~/.agents/skills/taste-me/scripts/check-taste.mjs [targetDir] [--json]
 */

import fs from 'node:fs';
import path from 'node:path';
import { maybeNotifyUpdate } from './check-update.mjs';

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const targetArg = args.find((a) => !a.startsWith('--')) || '.';
const rootDir = path.resolve(targetArg);

const IGNORE_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  '.nuxt',
  '.svelte-kit',
  '.editor-history',
  '.build',
  '.build3',
  '.build4',
  'coverage',
]);

const UI_EXT = new Set(['.tsx', '.jsx', '.ts', '.js', '.html', '.vue', '.svelte', '.astro']);
const CSS_EXT = new Set(['.css', '.scss', '.pcss']);

const LATIN_TRAP_FONTS = [
  'Satoshi',
  'Cabinet Grotesk',
  'Clash Display',
  'Switzer',
  'General Sans',
  'Gambarino',
  'PP Editorial New',
  'Fraunces',
  'Instrument Serif',
  'Syne',
  'Bricolage Grotesque',
  'Newsreader',
];

const findings = [];

function addFinding(severity, rule, filePath, line, message) {
  findings.push({
    severity,
    rule,
    file: path.relative(rootDir, filePath) || path.basename(filePath),
    line,
    message,
  });
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (IGNORE_DIRS.has(entry.name)) continue;
      walk(path.join(dir, entry.name), out);
    } else if (entry.isFile()) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

function hasCyrillicInProject(files) {
  for (const file of files) {
    const ext = path.extname(file);
    if (!UI_EXT.has(ext) && ext !== '.json') continue;
    const text = fs.readFileSync(file, 'utf8');
    if (/[А-Яа-яЁё]/.test(text)) return true;
  }
  return false;
}

function checkUiFile(file, text) {
  const lines = text.split('\n');
  lines.forEach((raw, idx) => {
    const lineNo = idx + 1;
    const trimmed = raw.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) return;

    // 1. Миддоты в UI-тексте
    if (raw.includes('·') && !trimmed.startsWith('import ')) {
      addFinding('error', 'no-middots', file, lineNo, 'Найден миддот «·» в UI — замени на запятую, пробел или разнеси элементы');
    }

    // 2. transition-all в Tailwind/классах
    if (/\btransition-all\b/.test(raw)) {
      addFinding('error', 'no-transition-all', file, lineNo, 'Запрещён transition-all — перечисляй конкретные свойства (transition-transform / transition-opacity)');
    }

    // 3. Блокирующий busyRef на навигации (урок из книги «Доступ»)
    if (/if\s*\(\s*busyRef\.current\s*\)\s*return/.test(raw)) {
      addFinding('warn', 'interruptible-motion', file, lineNo, 'Обнаружен блокирующий busyRef — интерактивные переходы должны быть прерываемыми');
    }

    // 4. Double-pass transmission в Three.js без ограничения разрешения (урок 3D-досье)
    if (/\btransmission\s*:\s*0?\.[1-9]|\btransmission\s*:\s*1\b/.test(raw) && !text.includes('transmissionResolutionScale')) {
      addFinding('warn', 'no-unscaled-transmission', file, lineNo, 'MeshPhysicalMaterial.transmission > 0 рендерит сцену дважды и роняет FPS на скролле — используй single-pass материал или transmissionResolutionScale <= 0.25');
    }

    // 5. Заглушки демо-текста (ломают ощущение живого продукта)
    if (/в демо-витрине|в боевой версии|демо-заявка сформирована/i.test(raw)) {
      addFinding('warn', 'no-demo-placeholders', file, lineNo, 'Обнаружен служебный «демо-текст» — убери его, прототип должен ощущаться как живой продукт');
    }
  });

  // 6. Синдром SaaS-коробок в одном компоненте
  const boxCardMatches = (text.match(/rounded-2xl[^"'`]*border|border[^"'`]*rounded-2xl/g) || []).length;
  if (boxCardMatches >= 5) {
    addFinding('warn', 'no-saas-box-syndrome', file, 1, `Найдено ${boxCardMatches} однотипных рамок rounded-2xl + border в одном файле — проверь, не выглядит ли секция как шаблонный SaaS`);
  }

  // 7. 3D Quality Gate: «домик из кубиков»
  const rawBoxGeoMatches = (text.match(/<boxGeometry\b/g) || []).length;
  if (rawBoxGeoMatches >= 6 && !/useTexture|MeshPhysicalMaterial|ShaderMaterial|shaderMaterial/.test(text)) {
    addFinding('warn', '3d-no-raw-boxes', file, 1, `Найдено ${rawBoxGeoMatches} голых <boxGeometry> без текстур/шейдеров — проверь 3D Quality Gate (3d-and-spatial.md)`);
  }

  // 8. Three.js ShaderMaterial + SRGBColorSpace без возврата sRGB (темнит UI-текстуры)
  if (/ShaderMaterial\b/.test(text) && /SRGBColorSpace\b/.test(text) && !/colorspace_fragment|1\.0\s*\/\s*2\.2|linearToSRGB/i.test(text)) {
    addFinding('warn', '3d-shader-srgb', file, 1, 'ShaderMaterial читает SRGBColorSpace-текстуру без sRGB-кодирования — добавь #include <colorspace_fragment> или pow(c, 1.0 / 2.2)');
  }
}

function checkCssFile(file, text, projectHasCyrillic) {
  const lines = text.split('\n');
  let hoverMediaDepth = 0;
  let braceDepth = 0;
  let hoverMediaStartDepth = -1;
  let hasMotion = false;
  let hasReducedMotion = text.includes('prefers-reduced-motion');

  lines.forEach((raw, idx) => {
    const lineNo = idx + 1;
    const line = raw.replace(/\/\*.*?\*\//g, '');
    const trimmed = line.trim();

    if (/@media\s*\([^)]*hover\s*:\s*hover[^)]*\)/.test(line)) {
      hoverMediaDepth++;
      hoverMediaStartDepth = braceDepth;
    }

    if (/\b(transition|animation)\s*:/.test(line) || trimmed.startsWith('@keyframes')) {
      hasMotion = true;
    }

    // 1. transition: all
    if (/transition\s*:\s*all\b/i.test(line) || /transition-property\s*:\s*all\b/i.test(line)) {
      addFinding('error', 'no-transition-all', file, lineNo, 'Запрещён transition: all — укажи конкретные композиторные свойства');
    }

    // 2. ALL-CAPS eyebrows
    if (/text-transform\s*:\s*uppercase\b/i.test(line)) {
      addFinding('error', 'no-uppercase-eyebrow', file, lineNo, 'Найден text-transform: uppercase — проверь запрет KRISCO на ALL-CAPS eyebrow-подписи');
    }

    // 3. :hover вне @media (hover: hover)
    if (/:hover\b/.test(line) && hoverMediaDepth === 0) {
      addFinding('warn', 'hover-media-guard', file, lineNo, 'Селектор :hover вне @media (hover: hover) — на тач-устройствах состояние залипнет');
    }

    // 4. Латинские ловушки в кириллическом проекте
    if (projectHasCyrillic) {
      for (const font of LATIN_TRAP_FONTS) {
        if (line.includes(font)) {
          addFinding('error', 'cyrillic-font-trap', file, lineNo, `Шрифт «${font}» не поддерживает кириллицу — выбери пару из typography-cyrillic.md`);
        }
      }
    }

    const opens = (line.match(/\{/g) || []).length;
    const closes = (line.match(/\}/g) || []).length;
    braceDepth += opens - closes;
    if (hoverMediaDepth > 0 && braceDepth <= hoverMediaStartDepth) {
      hoverMediaDepth = 0;
      hoverMediaStartDepth = -1;
    }
  });

  // 5. preserve-3d + opacity transition в одном CSS-блоке (урок из книги «Доступ»)
  const blocks = text.match(/[^{}]+\{[^{}]+\}/g) || [];
  for (const block of blocks) {
    if (/transform-style\s*:\s*preserve-3d/i.test(block) && /transition\s*:[^;]*\bopacity\b/i.test(block)) {
      const idx = text.indexOf(block);
      const lineNo = text.slice(0, idx).split('\n').length;
      addFinding('error', 'no-preserve3d-opacity', file, lineNo, 'Не анимируй opacity на контейнере с preserve-3d — Chromium уплощает 3D и просвечивает обратную грань');
    }
  }

  // 6. Нет prefers-reduced-motion при наличии анимаций
  if (hasMotion && !hasReducedMotion) {
    addFinding('warn', 'prefers-reduced-motion', file, 1, 'В файле есть transition/animation, но отсутствует @media (prefers-reduced-motion: reduce)');
  }
}

function luminance(hex) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  const n = Number.parseInt(full, 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a, b) {
  const l1 = luminance(a);
  const l2 = luminance(b);
  if (l1 === null || l2 === null) return null;
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function checkThemeJson(file, text) {
  try {
    const data = JSON.parse(text);
    const c = data?.colors;
    if (!c || typeof c !== 'object') return;
    const pairs = [
      ['ink', 'paper', 4.5],
      ['ink2', 'paper', 4.5],
      ['ink3', 'paper', 4.5],
      ['ruby', 'paper', 4.5],
      ['cream', 'desk', 4.5],
      ['cream2', 'desk', 4.5],
      ['cream', 'olive', 4.5],
      ['cream2', 'olive', 4.5],
    ];
    for (const [fg, bg, min] of pairs) {
      if (typeof c[fg] === 'string' && typeof c[bg] === 'string') {
        const cr = contrastRatio(c[fg], c[bg]);
        if (cr !== null && cr < min) {
          addFinding('error', 'wcag-contrast', file, 1, `Низкий контраст ${fg} (${c[fg]}) на ${bg} (${c[bg]}): ${cr.toFixed(2)}:1 < ${min}:1`);
        }
      }
    }
  } catch {
    /* ignore non-standard theme.json */
  }
}

const files = walk(rootDir);
const cyrillic = hasCyrillicInProject(files);
let sectionCount = 0;
let mediaCount = 0;

for (const file of files) {
  const ext = path.extname(file);
  const base = path.basename(file);
  if (UI_EXT.has(ext)) {
    const content = fs.readFileSync(file, 'utf8');
    sectionCount += (content.match(/<section\b/g) || []).length;
    mediaCount += (content.match(/<img\b|<video\b|<picture\b|\/media\/|backgroundImage/g) || []).length;
    checkUiFile(file, content);
  } else if (CSS_EXT.has(ext)) {
    checkCssFile(file, fs.readFileSync(file, 'utf8'), cyrillic);
  } else if (base === 'theme.json') {
    checkThemeJson(file, fs.readFileSync(file, 'utf8'));
  }
}

// 8. Media Gate: промо-проект из нескольких секций без единого фото/видео
if (sectionCount >= 3 && mediaCount === 0) {
  addFinding('warn', 'media-gate', rootDir, 1, `В проекте ${sectionCount} секций, но 0 изображений/видео — проверь Media Gate (anti-slop-krisco.md)`);
}

const errors = findings.filter((f) => f.severity === 'error');
const warns = findings.filter((f) => f.severity === 'warn');

if (asJson) {
  console.log(JSON.stringify({ rootDir, cyrillic, errors: errors.length, warns: warns.length, findings }, null, 2));
} else {
  if (findings.length === 0) {
    console.log(`check-taste: CLEAN (${files.length} файлов проверено, кириллица: ${cyrillic ? 'да' : 'нет'})`);
  } else {
    console.log(`check-taste: найдено ${errors.length} error, ${warns.length} warn (${files.length} файлов):`);
    for (const f of findings) {
      console.log(`  [${f.severity.toUpperCase()}] ${f.file}:${f.line} (${f.rule}) — ${f.message}`);
    }
  }
  const updateNotice = await maybeNotifyUpdate();
  if (updateNotice) {
    console.log(`\n${updateNotice}`);
  }
}

process.exit(errors.length > 0 ? 1 : 0);
