# Taste Me v2.3

Самообучаемая система визуального вкуса и дизайн-контрактов для ИИ-агентов (Antigravity, Claude Code, Codex CLI, Cursor).

Переводит размытые пожелания вроде «сделай красиво» в проверяемый кодом контракт: `DESIGN.md`, двухслойные токены, исполняемый линтер без зависимостей и журнал уроков, который обновляется после каждой живой правки в браузере.

## Зачем это нужно

Без контракта любая модель рано или поздно скатывается в один и тот же шаблон: Inter и Roboto, фиолетовые градиенты, латинские шрифты со сломанной кириллицей, `transition: all`, залипающий `:hover` на телефонах, неблокируемые хоткеи под открытым `<dialog>` и падающий FPS в Three.js на Retina.

`taste-me` решает это системно:

- **Калибрует проект до написания кода** через режимы поверхности (`Read`, `Operate`, `Persuade`, `Experience`) и 2–3 контрастных концепта.
- **Ловит брак механически** через zero-dependency линтер `scripts/check-taste.mjs` с точными `file:line`.
- **Запоминает реальные уроки** в `learned/observations.jsonl` и переносит повторяющиеся правила в постоянные модули и линтер.

## Установка

### Antigravity / Codex / универсальный стандарт `~/.agents/skills`

```bash
git clone https://github.com/kriscokitchen/taste-me.git ~/.agents/skills/taste-me
```

### Claude Code

```bash
git clone https://github.com/kriscokitchen/taste-me.git ~/.claude/skills/taste-me
```

### Обновление

```bash
git -C ~/.agents/skills/taste-me pull --ff-only
```

Или просто напиши агенту `/taste-me update` — навык проверит единый реестр версий, покажет, что нового, и обновится по твоему подтверждению. Локальные уроки из `/taste-me learn` пишутся в `learned/local.jsonl` (в `.gitignore`), поэтому при обновлении не возникает git-конфликтов.

Отключить автоматическую 24-часовую проверку обновлений: `export KRISCO_NO_UPDATE_CHECK=1`.

## Как пользоваться

| Команда | Назначение |
|---|---|
| `/taste-me` | Новый дизайн-контракт: анализ референсов, 2–3 контрастных концепта, `DESIGN.md` и токены под стек |
| `/taste-me audit` | Аудит и точечный апгрейд живого проекта (скан, авто-линтер, правки, приёмка в браузере на десктопе и мобильном) |
| `/taste-me learn` | Извлечение правил из правок текущей сессии с записью в `learned/observations.jsonl`, `references/` и `check-taste.mjs` |
| `/taste-me bolder` | Усилить характер, иерархию и контраст в рамках `DESIGN.md` |
| `/taste-me quieter` | Успокоить перегруженный экран и убрать визуальный шум |
| `/taste-me distill` | Упростить структуру и убрать лишнюю сложность |
| `/taste-me polish` | Финишная оптическая полировка: радиусы, тени, фокусы, выравнивание |
| `/taste-me harden` | Укрепить адаптив, клавиатурную навигацию, `<dialog>`, `Escape` и крайние случаи |
| `/taste-me update` | Проверить выход новой версии по реестру и обновить навык |

## Авто-линтер вкуса (`check-taste.mjs`)

Запускается на любом проекте под Node 18+ без установки пакетов:

```bash
node ~/.agents/skills/taste-me/scripts/check-taste.mjs ./src
```

Для машинной обработки и CI поддерживается флаг `--json`:

```bash
node ~/.agents/skills/taste-me/scripts/check-taste.mjs ./src --json
```

Что проверяет автоматически:

- латинские шрифты-ловушки (`Satoshi`, `Cabinet Grotesk`, `Clash Display`, `Fraunces`, `Instrument Serif`, `Syne` и др.) в кириллических проектах;
- `transition: all` и `transition-all`;
- `:hover` вне `@media (hover: hover)`;
- отсутствие `@media (prefers-reduced-motion: reduce)` при наличии анимаций;
- `transform-style: preserve-3d` с анимацией `opacity` на том же контейнере (уплощение 3D в Chromium);
- `text-transform: uppercase` на eyebrow-подписях и миддоты в UI-тексте;
- блокирующие флаги на навигации (`busyRef`) и тяжёлый double-pass `transmission` в Three.js без `transmissionResolutionScale`;
- **Media Gate** (промо-проект из 3+ секций без единого изображения или видео);
- **3D Quality Gate** (6+ голых `<boxGeometry>` без текстур или шейдеров) и `ShaderMaterial` + `SRGBColorSpace` без возврата sRGB (`3d-shader-srgb`);
- синдром SaaS-коробок (перебор однотипных `rounded-2xl border` в одном компоненте) и служебные демо-заглушки в тексте;
- контраст WCAG AA (`>= 4.5:1`) в `theme.json`.

## Структура репозитория

```text
taste-me/
├── SKILL.md                          # Основной протокол и режимы работы агента
├── scripts/
│   ├── check-taste.mjs               # Исполняемый zero-dependency линтер
│   ├── check-update.mjs              # Тихая проверка обновлений (24ч кэш, без телеметрии)
│   └── parallax/                     # Локальный 2.5D пайплайн без GEMINI_API_KEY (sharp + Playwright)
│       ├── layer_pipeline.mjs        # export-base, clean-rgba, inspect-alpha, check-contrast (WCAG 2.1)
│       ├── qa_capture.mjs            # Multi-viewport QA (1440x900, 1366x768, 390x844, reducedMotion)
│       ├── package.json              # Только sharp и playwright (без @google/genai)
│       └── LICENSE                   # Apache-2.0 (адаптация из google-gemini/demolab)
├── learned/
│   └── observations.jsonl            # Журнал подтверждённых уроков самообучения
└── references/                       # Модули progressive disclosure (читаются по теме)
    ├── surface-modes.md              # Режимы поверхности, VARIANCE / MOTION / DENSITY, 100svh vs 100dvh
    ├── typography-cyrillic.md        # Кириллический реестр шрифтов и чёрный список ловушек
    ├── motion-budget.md              # Физика движения (Emil Kowalski, GSAP, View Transitions)
    ├── anti-slop-krisco.md           # Запреты на шаблоны, оптика поверхностей, цвет и :focus-visible
    ├── react-craft.md                # Композиция React, a11y-чеклист, гигиена <dialog>/<details>/Escape
    ├── 3d-and-spatial.md             # 3D Quality Gate, процедурный 3D (img2threejs, Three.js / R3F), портал 3D -> DOM
    ├── scroll-parallax-25d.md        # Многослойный 2.5D scroll-parallax (4K WebP, Lenis + GSAP, без GEMINI_API_KEY)
    ├── scroll-parallax-recipes.md    # Style Anchors, шаблоны промптов под встроенный image-generator и troubleshooting
    ├── video-motion.md               # Редакционный видео-стандарт (Remotion / FFmpeg)
    ├── social-visuals.md             # Визуальный контракт статики для соцсетей
    └── system-adapters.md            # Шаблон DESIGN.md + styleguide.html и перенос токенов (CSS, Tailwind v4, React, WP, Filament)
```

Модули в `references/` устроены по принципу progressive disclosure: агент не грузит все файлы сразу, а открывает только те, что нужны текущей задаче (например, `3d-and-spatial.md` только при работе с WebGL).

## Живой пример

Проверено и обкатано в бою на интерактивной веб-книге с процедурным 3D-досье и бесшовным скролл-переходом в DOM: [setupforai.netlify.app](https://setupforai.netlify.app).

## Автор и лицензия

Собрал **KRISCO** в рамках проекта **Culture Of AI**.

Лицензия: [MIT](./LICENSE).
