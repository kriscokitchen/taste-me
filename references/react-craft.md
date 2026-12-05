# Инженерный UI-крафт: React, доступность и интерактивная гигиена

Синтез лучших практик из `vercel-composition-patterns`, `web-design-guidelines` и `emil-design-eng`, очищенный от воды и адаптированный под стек KRISCO.

---

## 1. Архитектура React-компонентов (из `composition-patterns`)

1. **Никакого boolean-prop спагетти**: не плоди `isLarge`, `isCompact`, `hasBorder`, `isPrimary`, `withHeader` в одном компоненте. Создавай **явные варианты** (`<PrimaryAction>`, `<SheetDialog>`) или **compound components** (`<Card><Card.Header /><Card.Body /></Card>`).
2. **`children` вместо `renderX`-пропов**: композиция через слоты читается и рефакторится проще, чем `renderHeader={() => ...}`.
3. **React 19+ без лишнего `forwardRef`**: передавай `ref` как обычный проп, используй `use()` вместо `useContext()` там, где нужен условный доступ к контексту.
4. **Поднимай разделяемое состояние в провайдер**: сам провайдер владеет логикой, дочерние компоненты читают компактный контракт `{ state, actions, meta }`.

---

## 2. Интерактивная гигиена (`<dialog>`, `<details>`, клавиатура)

1. **Глобальные хоткеи уважают открытые модалы**: любой `document.addEventListener('keydown', ...)` с обработкой `Escape`, `ArrowLeft`/`ArrowRight`, `Home`/`End` обязан **первой строкой** проверять, не открыт ли диалог, меню или поле ввода (`if (modalOpen) return;`), иначе `Escape` закроет страницу под диалогом.
2. **Нативные `<details>`-меню закрываются как поповеры**: любое выпадающее меню на `<details>` должно закрываться по `Escape` и по `pointerdown` вне себя, а также при открытии соседнего оверлея.
3. **Разрушительные или отправляющие действия**: либо подтверждение в два клика («→ Новый чат» → «Точно перенести?»), либо окно отмены (undo), никогда необратимый клик без страховки.
4. **Прессуемый отклик и повторные тултипы (из `emil-design-eng`)**:
   - интерактивные кнопки получают `:active:not(:disabled) { transform: scale(0.97); }` за `130ms var(--ease-out)`;
   - поповеры и меню масштабируются от своего триггера (`transform-origin`), модалки — от `center`;
   - второй и следующие тултипы подряд открываются без задержки.

---

## 3. Обязательный чеклист `web-design-guidelines` (проверяй на шаге `Diagnose`)

Для полного 100-пунктового аудита читай `~/.agents/skills/web-design-guidelines/references/command.md`. Базовый минимум, который нельзя нарушать никогда:

- **Семантика и a11y**: `<button>` для действий, `<a>`/`<Link>` для навигации (никаких `<div onClick>`); у icon-only кнопок есть `aria-label`; декоративные иконки с `aria-hidden="true"`; асинхронные статусы в `aria-live="polite"`; у `<img>` явные `width` и `height` (без CLS), ниже сгиба `loading="lazy"`.
- **Формы**: видимые `<label>` (или `htmlFor`), верные `type`/`inputmode`/`autocomplete`, `spellCheck={false}` на кодах/почте/URL, никогда не блокировать `onPaste`, предупреждать `beforeunload` при несохранённых правках.
- **Контент и переполнение**: flex-дети с обрезкой текста имеют `min-width: 0`; длинные URL/коды — `overflow-wrap: break-word` или `anywhere`; пустые состояния обработаны явно.
- **Касания и скролл**: `touch-action: manipulation`, `-webkit-tap-highlight-color: transparent`, `overscroll-behavior: contain` на модалках/панелях, `env(safe-area-inset-*)` на full-bleed макетах.
- **Формат выдачи ревью (из `emil-design-eng`)**: всегда таблица `| Файл:строка | Before | After | Why |` — без разрозненных списков.
