# Шаблон `DESIGN.md` и адаптеры под любую систему

Вкус живёт в нейтральном контракте (`DESIGN.md` + семантические токены) и не привязан к одному фреймворку. Один и тот же дизайн-контракт переносится в чистый CSS, Tailwind v4, React/Vite, WordPress и Laravel Filament без потери качества.

---

## 1. Стандартный шаблон `DESIGN.md` (в корень проекта)

> **Важно:** текстовый `DESIGN.md` сам по себе не гарантирует качество. Для каждого нового проекта (`Persuade` / `Experience`) в паре с `DESIGN.md` обязан жить файл **`styleguide.html`** (реальные шрифты, реальное фото, живые кнопки, 1 эталонный экран) и список 2–3 живых референсов.
> Палитра `#FEFCEF / #66001F` (бумага + бургунди) зарезервирована строго для личных редакционных продуктов KRISCO — не переносить её по умолчанию в клиентские проекты.

```markdown
# DESIGN.md — <Название проекта>

## 1. Направление, референсы и медиа-пакет
- **Surface Mode**: `Read` / `Operate` / `Persuade` / `Experience`
- **Dials**: `VARIANCE: X/10`, `MOTION: X/10`, `DENSITY: X/10`
- **Живые референсы (2–3 URL)**: Godly / Awwwards / Siteinspire — что именно берём (ритм, масштаб, свет).
- **Медиа-пакет**: список реальных или сгенерированных фото/видео в `public/media/` (единый световой ключ).
- **Мир и материал**: 2–3 предложения — на что это похоже физически, какое ощущение оставляет, чем отличается от типового шаблона категории.
- **Анти-референсы**: чего в этом проекте быть не должно.

## 2. Типографика (кириллица проверена)
- **Display**: `<Гарнитура>`, веса `...`, `line-height: ...`, `letter-spacing: ...`
- **Body**: `<Гарнитура>`, базовый размер `1rem`, мера `60–72ch`, `line-height: ...`
- **Mono**: `<Гарнитура>` (только таблицы/код/данные, `tabular-nums`)
- **Подключение**: локальные `.woff2` (или Google Fonts с `subset=cyrillic`)

## 3. Цвет (Primitives → Semantic Roles)
- **Нотация**: `oklch` (или `hex`, если проект уже на hex)
- **Поверхности**: `--bg-canvas`, `--bg-surface`, `--bg-elevated`
- **Текст**: `--text-primary`, `--text-secondary`, `--text-muted`
- **Границы**: `--border-subtle`, `--border-strong`
- **Акцент**: `--accent-solid`, `--accent-hover`, `--accent-ink`
- **Статусы** (только используемые): `--ok`, `--warn`, `--danger`

## 4. Геометрия, сетка и поверхности
- **Контейнеры и отступы**: максимальная ширина, вертикальный ритм глав
- **Радиусы**: базовый радиус + правило концентричности (`outer = inner + padding`)
- **Глубина**: тени vs бордеры (конкретные значения)

## 5. Движение
- **Кривые**: `--ease-out`, `--ease-drawer`
- **Бюджет**: что анимируется и за сколько ms; что остаётся статичным; обработка `prefers-reduced-motion`

## 6. Правила из правок пользователя (обновляется через `/taste-me learn`)
- <!-- YYYY-MM-DD: цитата пользователя --> **Правило.** Почему: ...
```

---

## 2. Адаптеры внедрения в 5 систем

### Адаптер A: Vanilla CSS / Static HTML / Vite (например, книга `diary/`)
Единый файл `tokens.css` (или блок `:root` в `app.css`) + опциональный `theme.json`, если есть редактор тем.
```css
:root {
  /* Primitives */
  --p-paper-100: oklch(0.94 0.025 82);
  --p-ink-900: oklch(0.22 0.015 65);
  --p-ruby-600: oklch(0.45 0.14 18);

  /* Semantics (компоненты читают ТОЛЬКО этот слой) */
  --bg-surface: var(--p-paper-100);
  --text-primary: var(--p-ink-900);
  --accent-solid: var(--p-ruby-600);
  --font-display: "Old Standard TT", Georgia, serif;
  --font-body: "Journal Serif", "PT Serif", Georgia, serif;
  --font-mono: "IBM Plex Mono", ui-monospace, monospace;
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
}
```
- Локальные `.woff2` в `public/fonts/`, `font-display: swap`.
- Никакого Tailwind не тащить, если проект уже чистый CSS.

### Адаптер B: Tailwind CSS v4 (React / Next.js / Vite / Astro)
Токены живут прямо в CSS через `@theme` — никакого раздутого `tailwind.config.js`:
```css
@import "tailwindcss";

@theme {
  --color-canvas: var(--bg-canvas);
  --color-surface: var(--bg-surface);
  --color-ink: var(--text-primary);
  --color-accent: var(--accent-solid);
  --font-display: "Manrope", system-ui, sans-serif;
  --font-body: "Golos Text", system-ui, sans-serif;
  --ease-ui: cubic-bezier(0.23, 1, 0.32, 1);
}
```
- `hover:` в Tailwind v4 уже компилируется с `@media (hover: hover)`.
- Компоненты собирать по `composition-patterns` (compound components + явные варианты, без boolean-prop спагетти).

### Адаптер C: React + GSAP / Three.js (премиальные лендинги и 3D-сайты)
- Слои разделены строго: DOM-вёрстка и типографика читают `tokens.css` / `@theme`; GSAP работает внутри `useGSAP()` с `ScrollTrigger`; R3F-сцена синхронизируется через `cameraTargetRef` + `lerp` в `useFrame`.
- Текстовые сплиты (`SplitText`) запускаются только после `document.fonts.ready`.
- Мобильная деградация обязательна: тяжёлый WebGL / сложные пины упрощаются или отключаются при `< 768px` и `prefers-reduced-motion: reduce`.

### Адаптер D: WordPress (блочная тема / клиентский сайт)
Токены `DESIGN.md` маппятся напрямую в `theme.json` (v3), чтобы клиент в редакторе Gutenberg **не мог сломать палитру и типографику**:
- `settings.color.custom: false`, `customGradients: false`, `palette` — строго семантические токены из `DESIGN.md`;
- `settings.typography.fontFamilies` — локальные `.woff2` с кириллицей, `fontSizes` — фиксированная шкала `clamp()`;
- `settings.spacing.spacingSizes` — ритм из `DESIGN.md`.

### Адаптер E: Laravel Filament (админки, ERP, CRM)
Режим всегда `Operate` (`VARIANCE 2–3`, `MOTION 2–3`, `DENSITY 6–8`):
- Кастомная тема Filament (`php artisan make:filament-theme`) переопределяет только CSS-переменные поверхности, акцента, радиусов и шрифтов (`Golos Text` / `Onest` + `JetBrains Mono` с `tabular-nums` в таблицах).
- Не перерисовывать нативные виджеты Filament без нужды — полировать отступы, контраст, пустые состояния, скелетоны и фокус.

---

## 3. Кросс-платформенный экспорт (W3C DTCG JSON)

Если проект идёт сразу в Web + iOS/Android или в несколько фронтов, храни источник правды в `tokens.json` формата W3C Design Tokens (`$value`, `$type`) и компилируй в CSS/Tailwind/Swift/Kotlin через Style Dictionary или Terrazzo — в `DESIGN.md` остаётся смысл, роли и запреты.
