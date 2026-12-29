#!/usr/bin/env node
/**
 * check-update.mjs — тихая проверка актуальности навыка по единому реестру KRISCO.
 * Zero-dependency Node ESM (Node 18+).
 *
 * Совместим по формату кэша с update_check.py (все навыки KRISCO делят один кэш
 * ~/.cache/krisco-skills/update-cache.json — максимум 1 GET-запрос в 24 часа).
 *
 * Использование:
 *   node scripts/check-update.mjs [--force] [--json] [--quiet] [--skill <name>]
 *
 * Переменные окружения:
 *   KRISCO_NO_UPDATE_CHECK=1               полностью отключить проверку
 *   KRISCO_SKILLS_REGISTRY_URL=<url>       свой URL реестра (вкл. file:// для тестов)
 *   KRISCO_UPDATE_CACHE_PATH=<path>        свой путь кэша
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_SKILL_DIR = path.resolve(__dirname, '..');
const DEFAULT_SKILL_NAME = 'taste-me';

const DEFAULT_URLS = [
  'https://raw.githubusercontent.com/kriscokitchen/skills-registry/main/skills.json',
  'https://culture-of-ai.vercel.app/skills.json',
];

const CACHE_TTL_OK_SEC = 24 * 60 * 60;      // 24 часа для успешного ответа
const CACHE_TTL_OFFLINE_SEC = 60 * 60;      // 1 час паузы при офлайне / sandbox
const HTTP_TIMEOUT_MS = 3000;
const HTTP_TIMEOUT_FORCE_MS = 5000;

export function parseSemver(version) {
  if (!version || typeof version !== 'string') return null;
  const m = version.match(/^\s*v?(\d+)\.(\d+)\.(\d+)/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

export function isNewerSemver(remote, local) {
  const r = parseSemver(remote);
  const l = parseSemver(local);
  if (!r || !l) return false;
  for (let i = 0; i < 3; i += 1) {
    if (r[i] > l[i]) return true;
    if (r[i] < l[i]) return false;
  }
  return false;
}

export function readLocalVersion(skillDir = DEFAULT_SKILL_DIR) {
  const versionFile = path.join(skillDir, 'scripts', 'VERSION');
  if (fs.existsSync(versionFile)) {
    const raw = fs.readFileSync(versionFile, 'utf8').trim();
    if (parseSemver(raw)) return raw.replace(/^v/i, '');
  }
  const skillMd = path.join(skillDir, 'SKILL.md');
  if (fs.existsSync(skillMd)) {
    const head = fs.readFileSync(skillMd, 'utf8').slice(0, 1200);
    const m = head.match(/^\s*version:\s*["']?v?(\d+\.\d+\.\d+)["']?/m);
    if (m) return m[1];
  }
  return '0.0.0';
}

function cacheCandidates() {
  const override = process.env.KRISCO_UPDATE_CACHE_PATH?.trim();
  if (override) return [override];
  return [
    path.join(os.homedir(), '.cache', 'krisco-skills', 'update-cache.json'),
    path.join(os.tmpdir(), 'krisco-skills-update-cache.json'),
  ];
}

function readCache() {
  for (const p of cacheCandidates()) {
    try {
      if (fs.existsSync(p)) {
        const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore corrupted or inaccessible cache
    }
  }
  return null;
}

function writeCache(payload) {
  const raw = JSON.stringify(payload, null, 2);
  for (const p of cacheCandidates()) {
    try {
      fs.mkdirSync(path.dirname(p), { recursive: true });
      const tmp = path.join(path.dirname(p), `.${path.basename(p)}.${process.pid}.tmp`);
      fs.writeFileSync(tmp, raw, 'utf8');
      fs.renameSync(tmp, p);
      return;
    } catch {
      // try next fallback path
    }
  }
}

function registryUrls() {
  const override = process.env.KRISCO_SKILLS_REGISTRY_URL?.trim();
  return override ? [override] : DEFAULT_URLS;
}

async function fetchJsonWithTimeout(url, timeoutMs = HTTP_TIMEOUT_MS) {
  if (url.startsWith('file://')) {
    const filePath = fileURLToPath(url);
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  }
  if (!/^https?:\/\//i.test(url) && fs.existsSync(url)) {
    return JSON.parse(fs.readFileSync(url, 'utf8'));
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': `krisco-skill/${DEFAULT_SKILL_NAME}`,
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchRegistry(skillName, timeoutMs = HTTP_TIMEOUT_MS) {
  for (const url of registryUrls()) {
    try {
      const data = await fetchJsonWithTimeout(url, timeoutMs);
      if (data && typeof data === 'object' && data.skills && typeof data.skills === 'object') {
        return { registry: data, source: url };
      }
    } catch {
      // silent fallback to next URL
    }
  }
  return { registry: null, source: null, skill: skillName };
}

function buildAction(entry, skillDir, hubUrl) {
  const hasGit = Boolean(skillDir && fs.existsSync(path.join(skillDir, '.git')));
  const access = String(entry.access || 'club');
  const rawCmd = entry.update_cmd;
  const url = entry.url || hubUrl || 'https://t.me/kriscochefe';

  if (hasGit && rawCmd && access === 'public') {
    return {
      kind: 'git',
      command: String(rawCmd).replaceAll('{skill_dir}', skillDir),
      url,
      has_git: true,
    };
  }
  if (hasGit && rawCmd) {
    return {
      kind: 'git_or_club',
      command: String(rawCmd).replaceAll('{skill_dir}', skillDir),
      url,
      has_git: true,
    };
  }
  return { kind: 'url', command: null, url, has_git: hasGit };
}

export async function checkUpdate({
  skillName = DEFAULT_SKILL_NAME,
  skillDir = DEFAULT_SKILL_DIR,
  force = false,
} = {}) {
  const localVersion = readLocalVersion(skillDir);

  if (process.env.KRISCO_NO_UPDATE_CHECK === '1' || process.env.DO_NOT_TRACK === '1') {
    return {
      status: 'disabled',
      skill: skillName,
      local_version: localVersion,
      update_available: false,
    };
  }

  const nowSec = Date.now() / 1000;
  let registry = null;
  let source = null;
  let fromCache = false;

  if (!force) {
    const cached = readCache();
    if (cached) {
      const age = nowSec - Number(cached.checked_at || 0);
      if (cached.ok && age < CACHE_TTL_OK_SEC && cached.registry && typeof cached.registry === 'object') {
        registry = cached.registry;
        source = cached.source || null;
        fromCache = true;
      } else if (!cached.ok && age < CACHE_TTL_OFFLINE_SEC) {
        return {
          status: 'offline',
          skill: skillName,
          local_version: localVersion,
          update_available: false,
          from_cache: true,
        };
      }
    }
  }

  if (!registry) {
    const timeoutMs = force ? HTTP_TIMEOUT_FORCE_MS : HTTP_TIMEOUT_MS;
    const fetched = await fetchRegistry(skillName, timeoutMs);
    registry = fetched.registry;
    source = fetched.source;
    if (!registry) {
      writeCache({ checked_at: nowSec, ok: false, source: null, registry: null });
      return {
        status: 'offline',
        skill: skillName,
        local_version: localVersion,
        update_available: false,
        from_cache: false,
      };
    }
    writeCache({ checked_at: nowSec, ok: true, source, registry });
  }

  const entry = registry.skills?.[skillName];
  if (!entry || typeof entry !== 'object') {
    return {
      status: 'not_found',
      skill: skillName,
      local_version: localVersion,
      update_available: false,
      from_cache: fromCache,
      source,
    };
  }

  const remoteVersion = String(entry.version || '').replace(/^v/i, '');
  const available = isNewerSemver(remoteVersion, localVersion);
  const highlights = Array.isArray(entry.highlights)
    ? entry.highlights.map((h) => String(h).trim()).filter(Boolean).slice(0, 4)
    : [];
  const action = buildAction(entry, skillDir, registry.hub_url);

  return {
    status: available ? 'update_available' : 'up_to_date',
    skill: skillName,
    local_version: localVersion,
    remote_version: remoteVersion,
    released: entry.released || null,
    access: entry.access || 'club',
    breaking: Boolean(entry.breaking),
    highlights,
    action,
    update_available: available,
    from_cache: fromCache,
    source,
  };
}

export function formatNotice(res) {
  if (!res?.update_available) return null;
  const tag = res.breaking ? ' [breaking]' : '';
  const lines = [`[update] Доступна новая версия ${res.skill} v${res.remote_version}${tag} (установлена ${res.local_version}):`];
  for (const item of res.highlights || []) {
    lines.push(`  - ${item}`);
  }
  const action = res.action || {};
  if (action.kind === 'git' && action.command) {
    lines.push(`  Обновить: ${action.command} (или скажи «обнови скилл»)`);
  } else if (action.kind === 'git_or_club' && action.command) {
    lines.push(`  Обновить: ${action.command} | Релиз: ${action.url}`);
  } else if (action.url) {
    lines.push(`  Забрать обновление (Culture Of AI): ${action.url}`);
  }
  return lines.join('\n');
}

export async function maybeNotifyUpdate(opts = {}) {
  try {
    const res = await checkUpdate({ ...opts, force: false });
    return formatNotice(res);
  } catch {
    return null;
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const argv = process.argv.slice(2);
  const force = argv.includes('--force');
  const asJson = argv.includes('--json');
  const quiet = argv.includes('--quiet');
  const skillIdx = argv.indexOf('--skill');
  const skillName = skillIdx !== -1 && argv[skillIdx + 1] ? argv[skillIdx + 1] : DEFAULT_SKILL_NAME;

  const res = await checkUpdate({ skillName, force });

  if (asJson) {
    console.log(JSON.stringify(res, null, 2));
    process.exit(0);
  }

  const notice = formatNotice(res);
  if (notice) {
    console.log(notice);
    process.exit(0);
  }

  if (quiet) process.exit(0);

  if (res.status === 'up_to_date') {
    console.log(`${res.skill}: установлена актуальная версия v${res.local_version}`);
  } else if (res.status === 'disabled') {
    console.log(`${res.skill}: проверка обновлений отключена (KRISCO_NO_UPDATE_CHECK=1)`);
  } else if (res.status === 'offline') {
    console.log(`${res.skill} v${res.local_version}: реестр недоступен (офлайн или sandbox)`);
  } else {
    console.log(`${res.skill} v${res.local_version}: запись не найдена в реестре`);
  }
}
