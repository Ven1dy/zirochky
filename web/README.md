# Зірочки — веб-версія

Весела нескінченна гонка для малюків: герой-машинка (або звірятко) їде дорогою, збирає зірочки, об'їжджає перешкоди, змінюються біоми та пори року. Веб-версія працює в браузері, на ПК та планшетах, і її можна встановити як застосунок.

## 1. Керування

**Клавіатура**

| Клавіша | Дія |
|---|---|
| ← / → або A / D | У гонці — зміна смуги; у меню — вибір героя |
| ↑ / W | Газ (лише в гонці) |
| ↓ / S | Гальмо (лише в гонці) |
| Space / Enter | У гонці — голос героя («гудок»); у меню — старт |
| Esc | У гонці — назад до меню |
| M | Увімкнути / вимкнути музику |
| F | Перемикання ліміту FPS: 60 → 72 → 120 → 144 |
| L | Кількість смуг у меню: 3 ↔ 5 |

**Сенсор (планшет, телефон)**

- Кнопки **Газ** (вгорі) і **Гальмо** (внизу), утримуються пальцем.
- Кнопки **Ліворуч / Праворуч** на екрані або тап по дорозі ліворуч / праворуч від героя — зміна смуги.
- Тап по самому герою — голос героя.
- Кнопка **Додому** — повернення до меню.
- У меню: тап у лівій / правій третині екрана — попередній / наступний герой, у середині — старт; також працюють стрілки, кнопка «Грати» та список героїв.

## 2. Технології

- **Vite 8** — збірка та dev-сервер; **TypeScript 7** у strict-режимі.
- **PixiJS 8** — рендеринг на WebGL (опційно WebGPU); **pixi-filters** — bloom-світіння.
- **Web Audio API** — усі звуки й музика синтезуються в коді, аудіофайлів немає.
- **DOM + CSS** — інтерфейс без фреймворків.
- **PWA** (`vite-plugin-pwa`) — кешування для офлайн-гри, встановлення на планшет, альбомна орієнтація, повноекранний режим.
- Спрайти героїв — **WebP**, конвертуються з PNG-рендерів Blender.
- Шрифт — Nunito Variable (`@fontsource-variable/nunito`).

## 3. Запуск

Потрібен Node.js (LTS) і npm.

```bash
cd web
npm install          # встановити залежності
npm run dev          # dev-сервер; відкрийте адресу, яку покаже Vite (наприклад, http://localhost:5173)
npm run build        # перевірка типів (tsc --noEmit) + збірка в папку dist/
npm run preview      # локальний перегляд зібраної версії з dist/
npm run assets       # перегенерувати спрайти й іконки
npm run typecheck    # лише перевірка типів
```

- `base` у Vite — відносний (`'./'`), тому `dist/` можна класти в корінь або підпапку будь-якого статичного хостингу (GitHub Pages, itch.io, флешка).
- `npm run dev` та `npm run build` самі запускають `prepare-assets --if-missing`: якщо спрайти вже є, нічого не робиться. Після змін у Blender-рендерах запустіть `npm run assets` вручну.

**Що робить `scripts/prepare-assets.mjs`**

- `../assets/heroes/<id>/back_N.png` і `front_N.png` → `public/heroes/<id>/*.webp` (якість 88);
- `meta.json` кожного героя копіюється в `public/heroes/<id>/`;
- будує `public/heroes/index.json` (кількість кадрів для кожного героя);
- генерує іконку-зірочку: `public/icon.svg`, `public/favicon.svg`, `public/icons/*.png` (192, 512, maskable, apple-touch).

## 4. Архітектура

Точка входу — `src/main.ts`: шрифти → рендерер → гра → UI → цикл кадрів.

```
web/
├── public/              згенеровані файли: heroes/ (спрайти), icons/, favicon.svg
├── scripts/             prepare-assets.mjs — підготовка спрайтів та іконок
└── src/
    ├── main.ts          точка входу, обробка URL-параметрів налагодження
    ├── style.css        стилі сторінки; ui/styles.css — стилі інтерфейсу
    ├── core/            Game (стан гри, керування), Input (клавіатура), Storage (збереження), math, color
    ├── config/          constants (швидкості, розміри), biomes (біоми, перешкоди), themes (пори року), heroes (герої)
    ├── world/           WorldState (біоми, день/ніч, пори року), Decor (декор уздовж дороги),
    │                    rhythm (стовпи, паркан), View (камера, смуги), types
    ├── gameplay/        Race (їзда героя, смуги, зірочки), Obstacles (реакції на перешкоди), Effects (частинки)
    ├── render/          Renderer (PixiJS, bloom, віньєтка), TextureBank (запікання малюнків у текстури),
    │                    FrameCtx, softTextures (м'які текстури: коло, світіння, іскри)
    │   ├── layers/      шари сцени: SkyLayer, BackdropLayer, GroundLayer, FenceLayer,
    │   │                ObjectsLayer, HeroLayer, FxLayer
    │   └── art/         «наліпки» — малюнки, що запікаються один раз:
    │       ├── Pen.ts, types.ts   API пера (Pen) і контракт ArtEntry/ArtCtx
    │       ├── registry.ts        збирає DECOR_ART і ITEM_ART
    │       ├── decor/             nature.ts (дерева, квіти, тварини), structures.ts (будинки, маяки, техніка)
    │       ├── obstacles/         partA.ts, partB.ts — перешкоди на дорозі
    │       └── sky.ts             небо, зірки
    ├── audio/           AudioEngine — синтез звуків і музики в Web Audio API
    └── ui/              DOM-інтерфейс: Ui.ts (збірка) + components/ (Hud, Pedals, Menu, Roster, Speedometer, Cheer, Badge)
```

**Як додати новий декор (наприклад, `mushroom_big`)**

1. Напишіть малюнок у `src/render/art/decor/nature.ts` (або `structures.ts`): функція `(p: Pen, c: ArtCtx) => void`. Початок координат (0, 0) — точка на землі, вісь Y іде вниз. Використовуйте методи `Pen` (`p.ell`, `p.rrect`, `p.poly`, `p.cap`…); кольори пори року беріть з `c.leaf` і `c.theme`.
2. Додайте запис у `NATURE_ART` або `STRUCTURE_ART`: `mushroom_big: { draw, shadow: 12, tints: 2 }` (опційно `frames`, `fps`, `seasonal`, `night`, `anim`, `parts`, `ink`).
3. Вставте ключ у сцену декору: у `src/world/Decor.ts` (функція `scene()` — `this.put('mushroom_big', w, side, off)`) або в ваги біомів у `src/config/biomes.ts` (`NEAR_SCENES`, `FAR_SCENES`). Для обмеження кількості на ділянку — `LANDMARKS`.
4. Перевірте: `npm run dev`, відкрийте `/?demo&biome=1` (ліс) або інший біом. У dev-режимі в консолі з'явиться попередження, якщо ключ дублюється в реєстрах.
5. Перевірте `npm run build` (типи).

## 5. Параметри налагодження (URL)

Параметри читаються в `src/main.ts`. Їх можна комбінувати через `&`.

| Параметр | Що робить | Приклад |
|---|---|---|
| `race` | Одразу починає гонку, минаючи меню | `/?race` |
| `demo` | Демо: герой їде сам (випадкові повороти), гонка стартує | `/?demo` |
| `day` | Час доби в секундах циклу (0–199; цикл `DAY_LEN` = 200 с). 150 — ніч | `/?day=150` |
| `biome` | Фіксований біом 0–6 на всій дорозі (див. нижче) | `/?biome=6` |
| `season` | Пора року 0–3 без переходу (див. нижче) | `/?season=2` |
| `dist` | Стартова відстань на дорозі (у «дорожніх одиницях») | `/?dist=20000` |
| `hero` | Герой за `id` з `src/config/heroes.ts`; невідомий `id` дає першого героя (`car`) | `/?hero=fox` |
| `lowfx` | Вимикає bloom і віньєтку; вмикається й автоматично на пристроях з ≤ 4 ядрами | `/?lowfx` |
| `renderer=webgpu` | Просить рендерер WebGPU (за замовчуванням WebGL) | `/?renderer=webgpu` |

**Значення параметрів**

- `biome`: 0 Луг, 1 Ліс, 2 Гори, 3 Озеро, 4 Село, 5 Ферма, 6 Місто.
- `season`: 0 Літо, 1 Осінь, 2 Зима, 3 Весна.
- `hero` (id): car, race, taxi, bus, tractor, fire, police, bike, girl_bike, boy_bmx, girl_trike, boy_mtb, truck, kid, dog, cat, bunny, duck, dino, bear, frog, fox, panda, penguin.

**Приклад:** `/?demo&biome=6&day=150` — демо-гонка в місті вночі.

**Налагодження в консолі.** У режимі `npm run dev` доступний об'єкт `window.__game` (у production-збірці його немає). Наприклад: `__game.world.dayForce = 150` (ніч), `__game.world.biomeForce = 3` (озеро).
