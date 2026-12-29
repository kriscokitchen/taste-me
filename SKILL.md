---
name: taste-me
description: >-
  Самообучаемая система визуального вкуса и дизайн-контрактов KRISCO для любых веб-приложений, лендингов, интерактивных книг, 3D-сцен, CMS и интерфейсов. Применяй при вызове /taste-me (новый проект и дизайн-контракт), /taste-me audit (апгрейд живого проекта с авто-линтером и браузерной приёмкой), /taste-me learn (фиксация и промоушен правил вкуса) или команд-модификаторов (/taste-me bolder | quieter | distill | polish | harden). Гарантирует проверенную кириллицу, инженерную физику движения, анти-шаблонность, чистый React/a11y, процедурный 3D (img2threejs + R3F) и перенос токенов в любой стек.
metadata:
  version: "2.3.0"
---

# Taste Me v2.3 — самообучаемая система вкуса KRISCO

Переводит визуальный вкус в точный, проверяемый кодом и переносимый дизайн-контракт (`DESIGN.md` + токены + авто-линтер), который эволюционирует на каждой реальной правке пользователя.

**Приоритеты при конфликтах:**
`DESIGN.md` и утверждённый человеком эталон > `taste-me` > `impeccable` > инженерные скиллы библиотек.

**Главный принцип работы с живыми проектами (из `impeccable`):**
- **Refinement preserves**: точечный апгрейд сохраняет визуальный мир, тексты и поведение проекта.
- **Redesign replaces**: редизайн меняет мир целиком и перезаписывает `DESIGN.md`, а не красит старый шаблон.

## Режимы и команды-модификаторы

| Вызов | Что делает |
|---|---|
| `/taste-me` | Новый дизайн-контракт: референсы → Design Read → 2–3 контрастных концепта → `DESIGN.md` + токены |
| `/taste-me audit` | Апгрейд живого проекта (`Scan → Auto-lint → Diagnose → Browser Verify → Fix → Lock`) без сноса |
| `/taste-me learn` | Извлечение правил вкуса из правок сессии → `DESIGN.md` / `learned/observations.jsonl` / `references/` / `check-taste.mjs` |
| `/taste-me bolder` / `quieter` | Усилить характер и контраст или успокоить перегруженный экран в рамках `DESIGN.md` |
| `/taste-me distill` / `polish` / `harden` | Убрать лишнюю сложность / сделать финишную оптическую полировку / укрепить a11y, адаптив, крайние случаи и клавиатуру |
| `/taste-me update` | Принудительно проверить наличие новой версии (`scripts/check-update.mjs --force`) и обновить навык |

## Модули (Progressive Disclosure — читай только нужные)

- [references/surface-modes.md](references/surface-modes.md) — режимы поверхности (`Read / Operate / Persuade / Experience`), шкалы `VARIANCE / MOTION / DENSITY`, правила `100svh` vs `100dvh`.
- [references/typography-cyrillic.md](references/typography-cyrillic.md) — кириллический реестр, чёрный список латинских ловушек, `fonts.mjs`, `better-typography`.
- [references/motion-budget.md](references/motion-budget.md) — физика движения (Emil Kowalski + GSAP + View Transitions), прерываемость, запрет `preserve-3d + opacity` flattening.
- [references/anti-slop-krisco.md](references/anti-slop-krisco.md) — запреты KRISCO (с точными границами исключений), оптика, цвет, контекстный `:focus-visible`.
- [references/react-craft.md](references/react-craft.md) — архитектура компонентов (`composition-patterns`), 100-пунктовый чек `web-design-guidelines`, гигиена `<dialog>`/`<details>`/`Escape`.
- [references/3d-and-spatial.md](references/3d-and-spatial.md) — процедурные 3D-модели из 2D-референсов через `img2threejs` (`https://github.com/img2threejs/img2threejs.git`) + R3F 9.8 + GSAP camera bridge + производительность.
- [references/scroll-parallax-25d.md](references/scroll-parallax-25d.md) — многослойный 2.5D scroll-parallax (`4K` WebP, `z-scene`/`z-mid`/`z-near`, Z-сэндвич обложка, односторонние переходы, `Lenis` + `GSAP ScrollTrigger` без `GEMINI_API_KEY` под встроенный `image-generator`) + [рецепты промптов](references/scroll-parallax-recipes.md) + локальные скрипты `scripts/parallax/` (`sharp` RGBA-чистка и Playwright WCAG pixel-contrast QA).
- [references/video-motion.md](references/video-motion.md) — глобальный видео-стандарт KRISCO (Burgundy × Cream `#66001F` / `#FEFCEF`, кириллическая editorial-типографика, `0px` сплит-геометрия, редакционная физика Remotion/FFmpeg).
- [references/social-visuals.md](references/social-visuals.md) — визуальный контракт KRISCO для статики Threads/Telegram (`generate_image`): запрет ИИ-реализма/макбуков, 3 утверждённых стиля, палитры и правила без повторных перегенераций.
- [references/system-adapters.md](references/system-adapters.md) — шаблон `DESIGN.md` и адаптеры (Vanilla CSS, Tailwind v4, React/GSAP/3D, WordPress `theme.json`, Laravel Filament).
- **Исполняемый линтер**: `node ~/.agents/skills/taste-me/scripts/check-taste.mjs <dir>` — прогоняет измеримые правила вкуса за секунду и выдаёт `file:line` (плюс тихо проверяет обновления по 24ч кэшу).
- **Проверка обновлений**: `node ~/.agents/skills/taste-me/scripts/check-update.mjs [--force] [--json]` — сверяет версию с единым публичным реестром KRISCO (таймаут 1.5 сек, общий кэш 24ч, без телеметрии, отключается `KRISCO_NO_UPDATE_CHECK=1`).
- **Память самообучения**: `learned/observations.jsonl` (база релизов KRISCO) + `learned/local.jsonl` (локальные уроки пользователя в `.gitignore` — не затираются и не конфликтуют при `git pull`).

## Актуализация навыка (24ч кэш, офлайн-безопасно)

- В начале новой сессии `/taste-me` (или автоматически при запуске `check-taste.mjs`) выполни `node ~/.agents/skills/taste-me/scripts/check-update.mjs --quiet`.
- Если в выводе появился блок `[update]` — **один раз** покажи его пользователю (новая версия, 2–3 ключевых изменения и команда `git -C <путь> pull --ff-only` либо ссылка) и предложи обновить по его подтверждению. **Никогда не блокируй основную задачу** и **не проси обход sandbox** ради фоновой проверки.
- При явном вызове `/taste-me update` запусти `node ~/.agents/skills/taste-me/scripts/check-update.mjs --force` и при согласии пользователя выполни `git -C <путь-к-скиллу> pull --ff-only` (локальные уроки в `learned/local.jsonl` сохранятся).

---

## Режим 1: Новый дизайн-контракт (`/taste-me`)

1. **Сбор сигналов и референсов**: изучи референсы (URL, скрины, видео, бренд-ассеты, `PRODUCT.md`). Если клиент/пользователь не дал референсы или просит подобрать живые варианты (ориентиры на Godly/Awwwards/Siteinspire, нешаблонные шрифты, стыки секций) — запускай скилл `deep-research` (2 параллельных `research`-субагента на `Model: "flash"`), чтобы принести 2–3 живых ориентира и 1 анти-референс без расхода основной модели. Если не хватает критичного — задай не больше **3 вопросов** (`ask_question`): поверхность/аудитория, референсы, целевой стек.
2. **Design Read и калибровка** (1 абзац до концептов): `Surface Mode` + `VARIANCE / MOTION / DENSITY` + стек.
3. **Media Gate (обязательно для `Persuade` и `Experience`)**: запрещено начинать вёрстку коммерческого сайта без реального или сгенерированного медиа-пакета (минимум 4–6 кадров/текстур в едином световом ключе). Пустой сайт из текста, иконок и карточек = автоматический брак.
4. **2–3 контрастных концепта + живой `styleguide.html`**: не «светлая vs тёмная версия одного и того же», и никогда не предлагать выбирать цвета или шрифты только по текстовым названиям. Перед сборкой всех секций зафиксируй в проекте `DESIGN.md` + живой `styleguide.html` (с реальными шрифтами, реальным фото, кнопками и 1 эталонным экраном Hero). Остановись до выбора человека, если направление ещё не утверждено.
5. **Фиксация контракта и Visual Critique Gate**: проверь кириллицу, запиши `DESIGN.md`, добавь в `AGENTS.md` / `CLAUDE.md` проекта строку: `Before building or changing UI, read DESIGN.md.` **Важно:** `check-taste: CLEAN` — это лишь санитарный минимум, а не оценка красоты. После сборки обязательна визуальная приёмка скриншотов на `1440×900` и `390×844` (глазами или через `krisco-design-director`) по критерию «отличимо ли это от шаблона Tailwind?».

---

## Режим 2: Аудит и апгрейд живого проекта (`/taste-me audit`)

1. **Scan + Auto-lint**: прочитай CSS/токены, шрифты, компоненты, `DESIGN.md` (если есть) и запусти `node ~/.agents/skills/taste-me/scripts/check-taste.mjs <dir>`.
2. **Diagnose**: проверь проект по 6 слоям: кириллица и типографика → анти-клише KRISCO → оптика и контекстный фокус → движение и прерываемость → React/a11y (`references/react-craft.md` + `web-design-guidelines/references/command.md`) → 3D/GPU (если есть WebGL).
3. **Report (формат из `emil-design-eng`)**: выдай компактную таблицу `| Файл:строка | Before | After | Why |` без воды.
4. **Fix + Browser Verify (батчевая приёмка)**: примени точечные правки, прогони билд + `check-taste.mjs`, проверь живой UI в браузере на десктопе (`1440×900`) и мобильном (`390×844`): переходы, `Escape` в диалогах/меню, отсутствие горизонтального скролла, `0` ошибок консоли. Зафиксируй/обнови `DESIGN.md`.

---

## Режим 3: Цикл самообучения (авто-триггер + `/taste-me learn`)

**Автоматический триггер в конце любой UI-сессии:** если в ходе работы пользователь поправлял интерфейс, выбирал между вариантами, откатил решение или поймал баг вкуса/взаимодействия глазами — **в конце задачи сам предложи 1–5 кандидатов на обучение таблицей** (не дожидаясь ручного вызова `/taste-me learn`, но **никогда не записывая правила втихую без подтверждения**).

### Протокол извлечения и промоушена
1. **Только реальные сигналы**: правка пользователя, осознанный выбор A vs B, найденный живой дефект на приёмке. Никаких выдуманных правил от себя.
2. **Фильтр переносимости**: оставляй только то, на чём свежий агент ошибётся на *другом* компоненте или проекте.
3. **Обобщение до класса** + явное `Why` (словами пользователя или с пометкой *гипотеза*).
4. **Трёхуровневый промоушен памяти** (после прямого «запиши»):
   - **Уровень 1 (Локально)**: запись в `<project>/DESIGN.md` → секция «Правила из правок пользователя».
   - **Уровень 2 (Журнал)**: добавление строки в `~/.agents/skills/taste-me/learned/local.jsonl` (в `.gitignore`, безопасно переживает `git pull`; автор релизов переносит проверенные правила в общий `learned/observations.jsonl`). Формат строки: `id`, `date`, `project`, `scope`, `category`, `rule`, `why`, `count`, `promoted`, `checkable`.
   - **Уровень 3 (Глобально + код)**: когда правило подтверждено на **2+ проектах** (`count >= 2`) или пользователь явно сказал «навсегда / в глобальный вкус» — запиши его в профильный файл `~/.agents/skills/taste-me/references/*.md`, а если оно измеримо (regex, CSS-паттерн, контраст, AST) — **сразу добавь проверку в `scripts/check-taste.mjs`**, чтобы на всех будущих проектах скилл ловил нарушение автоматически.
