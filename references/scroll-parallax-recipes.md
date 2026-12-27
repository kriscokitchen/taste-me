# Рецепты промптов, Style Anchors и отладка 2.5D Scroll-Parallax

Дополнение к [scroll-parallax-25d.md](scroll-parallax-25d.md) для работы со
встроенным субагентом `image-generator` (без `GEMINI_API_KEY`).

---

## 1. Style Anchor (1 предложение на весь проект)

Сформулируй **один** Style Anchor из референсов пользователя (медиа, фактура,
палитра, направление света) и держи его одинаковым во всех сценах. Примеры как
ориентир, не готовый список:

- **Светлый предметный студийный:** `crisp natural-daylight commercial photograph on pale limestone and linen, vivid citrus and cobalt accents, clean sunlit highlights, subtle shadow depth`
- **Документальный 35mm:** `35mm documentary photograph in soft morning light, weathered oak, warm stoneware, cool slate sky, gentle film grain`
- **Трафарет / гуашь:** `mid-century screenprint and gouache poster illustration with crisp flat color blocks, burnt vermilion, teal, ochre, and subtle textured paper tooth`
- **Модернистская архитектура:** `medium-format architectural photograph in crisp overcast light, board-formed concrete, brushed aluminum, rain-slick paving, cool silver sky`
- **Ночное кино:** `cinematic night photograph with warm tungsten pools, rain-wet asphalt, deep indigo shadow, and glowing amber interior windows`
- **Тактильная диорама:** `hand-painted watercolor and layered cut-paper diorama lit by warm side raking light, soft paper edges, deep storybook shadows`

---

## 2. Шаблоны промптов под `image-generator`

### Базовая сцена (`z-scene` / `z-far`, непрозрачный `16:9`)

> `Full-frame edge-to-edge 16:9 [Style Anchor] of [complete far-to-midground world, placing the primary focal landmark or subject in its planned open region]. Keep [planned copy pocket, e.g. upper-left 50% height / open sky / clean wall] generously tall, calm, and free of dark treelines, high horizons, or busy detail so typography reads cleanly down to its last line, and keep [planned foreground anchor corner/margin] softly understated so a separate foreground parallax element can frame the view cleanly. Zero text or logos.`

### Ближнее обрамление краёв (`z-near`)

> `Matching the exact lighting, color temperature, and atmospheric haze of the reference scene: close-up foreground [native near-lens element] anchored strictly along the [confirmed outer corner/margin] and bleeding completely off those outer edges of the 16:9 frame, leaving the remaining 72-78% of the frame completely empty and flat solid white (#FFFFFF) (or transparent RGBA when supported) so the background sightline stays wide open. Crisp natural silhouette, dark ambient shadows, zero white rim light, zero text.`

### Заземлённый средний план (`z-mid`)

> `Matching the exact camera elevation angle, real-world physical scale, directional light, and palette of the reference scene: a close-up foreground [native grounded subject] resting believably off the bottom edge in the [confirmed open foreground zone] of the 16:9 frame, keeping its top silhouette strictly below the lower 35% height so the upper 65% stays completely empty and flat solid white (#FFFFFF) (or transparent RGBA when supported). Realistic perspective and contact shadows, zero white rim light, zero text.`

### Силуэт обложки поверх крупного заголовка (`z-near` / `z-mid`)

> `Matching the exact directional light, haze, and color temperature of the reference scene: a bold foreground [native architectural frame / archway / ridge / product monolith / foliage silhouette] anchored off the bottom or outer frame edges of the 16:9 canvas, rising cleanly into the lower-center or framing margins so a giant display title sandwiched behind it remains clearly readable while partially tucked behind the crisp foreground silhouette. Dark ambient shadows, zero white rim light, zero text, flat solid white (#FFFFFF) background for cutout.`

### Рама-апертура / окно (`z-near` над `z-far`)

> `Matching the palette and lighting of the reference scene: a full-frame 16:9 view of [interior room / greenhouse frame / doorway] bleeding off the outer frame edges, with the [window panes / central opening] rendered completely empty solid white (#FFFFFF) (or transparent) so a separate distant world shows cleanly through the aperture. Crisp edges, dark interior shadows, zero white rim light, zero text.`

### Односторонние перегородки (`z-wipe`)
- **Вертикальная (проезд влево/вправо):** полновысотная `[column / trunk / bulkhead / stone pier]` от самого верха до самого низа в центральных `30%` ширины; по `35%` слева и справа — пустой фон.
- **Горизонтальная (тилт вверх/вниз):** полноширинная `[ledge / counter slab / crossbeam / parapet]` в средних `30%` высоты без вертикальных столбов по бокам; сверху и снизу пустой фон.
- **Парные двери/ставни:** строго в левых `25%` и правых `25%`, уходят за край, центр `50%` пустой (после вырезания прогнать `clean-rgba --split-left ... --split-right ...`).

---

## 3. Быстрый разбор типовых поломок

| Симптом | Что делать |
|---|---|
| Последняя строка текста задевает горизонт / ветку на `1366×768` | Поджать размер через `min(vw, dvh)`, увести `z-mid`/`z-near` дальше к краю или перегенерировать `z-scene` с более низким горизонтом. Проверить через `check-contrast`. |
| Приглушённый акцентный текст проваливает контраст | Переключиться на глубокие тёмные или чистые светлые чернила (менять `L` в `oklch`), либо добавить мягкий `::before` `radial-gradient(closest-side, ...)` без заметной рамки. |
| Передний слой выглядит как «наклеенный стикер» | Несовпадающий ракурс камеры, масштаб или тень. Перегенерировать с явным указанием camera elevation, контакта с поверхностью и света базовой сцены. |
| Вырезка закрывает лицо или главный объект | Увести слой ещё на `12–30%` за край привязки, чуть сдвинуть `z-scene` в пределах overscan, отзеркалить `--flip-x` (если свет совпадает) или перенести в пустой противоположный угол. |
| Белая кайма по контуру вырезанного PNG | Повторно прогнать `clean-rgba --bleed R,G,B`, указав средний цвет тёмной кромки сцены вместо дефолта. |
| Вспышка следующей сцены за миг до wipe | Активировать входящую сцену строго внутри окна `clip-path` без pre-activation padding; проверить кадры `start - 0.001` и `start`. |
| Двойная экспозиция во время проезда | Обе сцены должны иметь `opacity: 1`, а `incoming.style.clipPath` — идти строго внутри непрозрачного тела перегородки (сверять по `inspect-alpha`). |
| Playwright QA падает по таймауту `#screenshot-ready` | В `?screenshot=1` прелоадер сразу скрывается (`display: none`), готовность ждёт только Beat-0 `img.complete && img.naturalWidth > 0` + `document.fonts.ready` и ставит `document.body.id = "screenshot-ready"`. |
