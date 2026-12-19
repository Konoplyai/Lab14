# Грядка — сайт каталогу товарів для саду й городу

**Клієнтські технології Web-програмування. Лабораторна робота №14.** Читання даних з REST API: fetch, стани завантаження, обробка помилок і повторна спроба.

Виконав: Конопля Іван, ІН-42/1.

## Сторінки

| Файл | Що на сторінці |
|---|---|
| `index.html` | каталог із 8 карток (з ЛР 2); назва товару — посилання на сторінку деталей |
| `details.html` | деталі товару + **форма відгуку** (email, tel з `pattern`, оцінка 1–5, `datalist`, згода): хлібні крихти, «На цій сторінці», `<picture>` (WebP + JPEG), `<dl>`, дві таблиці з `scope` |
| `admin.html` | навчальна імітація адмінки: таблиця товарів (`caption`, `scope`), форма додавання (2 `fieldset`, `pattern`, `min`/`max`/`step`, `file` з `accept`) |
| `admin-edit.html` | та сама форма, заповнена даними товару (`value`, `selected`, `checked`, вміст `textarea`), приховане `id` |
| `404.html` | сторінка «Сторінку не знайдено» (GitHub Pages показує її для неіснуючих адрес); на ній видно, що підвал притиснутий до низу вікна |
| `about.html` | мета проєкту, `<ol>` і `<ul>`, відео (WebM + MP4) із субтитрами, FAQ на `<details name="faq">`, `<address>` |

Спільні для всіх сторінок: посилання «Перейти до основного вмісту», шапка з меню (`aria-label="Основна навігація"`, `aria-current="page"`), підвал, піктограма сайту. Усі сторінки оформлено однією таблицею стилів [css/main.css](css/main.css): каскадні шари, дизайн-токени, BEM-класи, світла й темна тема (за налаштуванням системи).

Словник полів моделі — у файлі [docs/model.md](docs/model.md). Форми надсилаються методом GET. З ЛР 8 каталог і сторінку деталей будує JavaScript (ES-модулі в `js/`); відкривати сайт потрібно через локальний сервер, а не `file://`.

## Структура

```
Lab14/
├── api/db.json      (дані REST API для json-server)
├── package.json, package-lock.json, tsconfig.json
├── src/             (вихідний код TypeScript)
├── js/              (результат компіляції, не редагувати)
├── index.html
├── details.html
├── about.html
├── admin.html
├── admin-edit.html
├── docs/model.md
├── css/
│   └── main.css
├── favicon.ico
├── images/
│   ├── favicon.svg
│   └── products/        (по 2 розміри × 2 формати кожного зображення)
└── media/
    ├── sowing.webm, sowing.mp4   (відео 20 с, 640×360, без звуку)
    ├── sowing.uk.vtt             (субтитри українською)
    └── sowing-poster.jpg
```

## Джерела медіа

Ілюстрації товарів і відео створено для цього проєкту на основі емодзі зі шрифту Segoe UI Emoji (Microsoft, Windows); фото зі сторонніх сайтів не використовуються.

## REST API (ЛР 14)

Локально сайт читає дані з REST API на основі [json-server](https://github.com/typicode/json-server) 1.0.0-beta.15 (версію зафіксовано в `package.json`). Дані - у файлі `api/db.json`: колекції `products` (14 товарів) і `reviews` (6 відгуків для 3 товарів), назви полів - зі словника моделі. Ідентифікатори - рядки: json-server 1.x зберігає й видає `id` лише рядками.

```
npm install
npm run api        # REST API на http://localhost:3000/
npm run watch      # компілятор у режимі стеження
                   # + Live Server або python -m http.server для сторінок
```

| Метод сервісу | Запит |
|---|---|
| `getProducts` | `GET /products` |
| `getProduct(id)` | `GET /products/5`, для неіснуючого - 404 |
| `getProductsByCategory(category)` | `GET /products?category=seeds` |
| `searchProducts(query)` | `GET /products?_where={"or":[{"title":{"contains":"…"}},{"summary":…},{"description":…}]}` |
| `getReviews(productId)` | `GET /reviews?_where={"productId":{"eq":"1"}}` |

Для відгуків використано `_where`, а не `?productId=1`: значення звичайного параметра json-server перетворює на число й не знаходить рядок `"1"`.

| Модуль | Що в ньому |
|---|---|
| `src/config.ts` | `API_BASE_URL` (зі скісною рискою в кінці), `REQUEST_TIMEOUT_MS`, `DataSource`, `readDataSource` |
| `src/errors.ts` | додано `HttpError` (поле `status`), `NetworkError` (причина в `cause`), `ParseError`, `isTimeoutError` |
| `src/http-service.ts` | `FetchFn`, `buildUrl`, `buildSearchParams`, `buildEqualsParams`, `requestText`, `createHttpService` |
| `src/retry.ts` | `RetryOptions`, `isRetryable`, `backoffDelay`, `retry` - до 3 спроб, база 500 мс, випадкова складова |
| `src/load-state.ts` | `LoadState<T>`, `ErrorInfo`, `describeError`, `toListState` |
| `src/catalog-view.ts` | `CatalogView`, `renderCatalogState`: 6 скелетних карток, порожній стан, помилка з кнопкою повтору |
| `src/details-view.ts` | `DetailsState`, `renderDetailsState`: завантаження, товар, «не знайдено» без повтору, помилка з повтором |
| `src/create-service.ts` | `createService` - єдине місце вибору API чи імітації |

Тіло відповіді читається `text()` і розбирається `parseList`/`parseOne` з ЛР 13, а не `json()`: у TypeScript `json()` повертає `any`. Автоматично повторюються лише `NetworkError`, `HttpError` 5xx і 429 та тайм-аут; 404, інші 4xx, `ParseError` і скасування - ні. Кожна спроба має власний тайм-аут 5 с.

Джерело даних: на `localhost` і `127.0.0.1` - API, на інших адресах (GitHub Pages) - імітація з ЛР 13; параметр `?source=api` або `?source=mock` має пріоритет.

**Перевірки.** Тимчасовий модуль `src/checks.ts` (20 перевірок з підміненою функцією `fetch`: список, 404, `NetworkError` з `TypeError` у `cause`, `ParseError`, 500, повтор після 503 - два виклики, 404 - один, постійна 500 - три, `backoffDelay`, `isRetryable`, `buildUrl`, `buildSearchParams`, `toListState`, `describeError`, `readDataSource`) виконувався `npm run checks` без `Assertion failed` і видалений перед фінальним комітом.

**Експерименти** (подробиці - у звіті): запит пошуку з закодованим `_where` і `Access-Control-Allow-Origin: *`; скелетні картки за повільної мережі (висота скелета 689 px, картки 691 px - сторінка не стрибає); заблокований `/products` - три спроби з паузами ≈ 290 і ≈ 670 мс, потім «Немає з'єднання» і кнопка; зупинений сервер - те саме повідомлення; затримка 6 с - три спроби по 5 с і «Сервер не відповідає»; `details.html?id=x9` - один запит 404 і «Позицію не знайдено» без кнопки; `json()` замість розбору пропускає ціну-рядок і ламає середню ціну; `?source=mock` і GitHub Pages працюють без сервера.

## Асинхронний сервіс даних (ЛР 13)

Сторінки каталогу й деталей більше не імпортують `data.ts`: дані повертає сервіс `ProductService` із затримкою, у вигляді тексту JSON і з можливими збоями. Модуль даних імпортують лише точки створення сервісу (`main.ts`, `details-page.ts`). У ЛР 14 імітацію замінить клієнт REST API: зміниться один рядок, де створюється сервіс.

| Модуль | Що в ньому |
|---|---|
| `src/types/review.ts` | `ProductReview` - опублікований відгук (без пошти й телефону) |
| `src/errors.ts` | `ServiceError`, `NotFoundError` (з полем `id`), `isAbortError` |
| `src/delay.ts` | `delay(ms, signal)` - затримка на промісі зі скасуванням до запуску й під час очікування |
| `src/parse.ts` | `isRecord`, `isProduct` (усі поля, зокрема вкладені `specs`, `packages`, `seasons`), `isProductReview`, узагальнені `parseList`, `parseOne` |
| `src/product-service.ts` | інтерфейс `ProductService`: `getProducts`, `getProduct`, `getProductsByCategory`, `searchProducts`, `getReviews`; кожен метод приймає `AbortSignal` |
| `src/mock-service.ts` | `MockOptions`, `DEFAULT_MOCK_OPTIONS` (300-1200 мс, без збоїв), `createMockService`, `readMockOptions` |
| `src/reviews-data.ts` | 6 відгуків для 3 товарів |
| `src/latest-request.ts` | `createLatestRequest` (новий запит скасовує попередній), `withTimeout` |
| `src/catalog-loader.ts` | `loadCatalog`: `role="status"` з «Завантаження…», `aria-busy`, тайм-аут 5 с, повідомлення про збій і тайм-аут |
| `src/details-loader.ts` | `DetailsData`, `loadDetails`, `pickRelated` |

**Каталог.** Пошук виконує сервіс (`searchProducts`), категорія, наявність і сортування застосовуються до отриманого списку чистими функціями з ЛР 9 без нового запиту. Введення відкладається `debounce` (250 мс), кожен новий запит скасовує попередній, запит обмежено 5 секундами. Скасування нічого не показує; збій і тайм-аут показують різні повідомлення, подробиці - у консолі.

**Сторінка деталей** (варіант 6, адаптований до каталогу): товар і відгуки запитуються паралельно через `Promise.allSettled`, схожі товари - після отримання товару: та сама категорія з ціною в межах ±30 %, до трьох карток без поточного.

```
getProduct  ───────┐
getReviews  ───────┴► getProductsByCategory ─► ≈ 2 затримки замість 3
```

Якщо відгуки не завантажилися, сторінка показує товар із написом «Відгуки тимчасово недоступні»; порожній масив - «Відгуків поки немає». `NotFoundError` показує «Позицію не знайдено». Час завантаження сторінки виводиться в консоль.

**Режим налагодження** - параметри адреси: `?delay=500` (фіксована затримка, мс), `?failureRate=0.5` (імовірність збою 0-1). Некоректні значення ігноруються. Приклади: [index.html?failureRate=1](https://konoplyai.github.io/Lab13/index.html?failureRate=1), [index.html?delay=8000](https://konoplyai.github.io/Lab13/index.html?delay=8000) (тайм-аут), [details.html?id=1&delay=500](https://konoplyai.github.io/Lab13/details.html?id=1&delay=500), [details.html?id=999](https://konoplyai.github.io/Lab13/details.html?id=999).

**Перевірки.** Тимчасовий модуль `src/checks.ts` (19 перевірок: `delay`, сервіс, розбір JSON, `loadDetails`, `createLatestRequest`, `readMockOptions`) виконувався командою `npm run checks` без `Assertion failed` і видалений перед фінальним комітом. Три запити по 100 мс: послідовно ≈ 325 мс, паралельно ≈ 110 мс.

**Експерименти** (результати - у звіті):

| № | Що змінено | Результат |
|---|---|---|
| 1 | фрагменти про цикл подій у консолі | `1 5 3 4 2` і `A B C D E F`; власний фрагмент з двома `await` - як передбачено |
| 2 | без скасування попереднього запиту, затримки 100-3000 мс | у полі «том», а каталог показує 14 товарів для «т» - стан гонитви |
| 3 | `?failureRate=1`, `?delay=8000` | різні повідомлення: збій сервісу й «Сервер не відповідає понад 5 секунд» |
| 4 | три послідовні `await` у `loadDetails`, `?delay=500` | ≈ 1530 мс замість ≈ 1020 мс |
| 5 | `Promise.all` замість `Promise.allSettled`, `?failureRate=0.5` | будь-який збій, навіть відгуків, - уся сторінка показує помилку |
| 6 | без `try/catch` у `loadCatalog`, `?failureRate=1` | `Uncaught (in promise) ServiceError`, каталог назавжди «Завантаження…» |

## TypeScript (ЛР 11)

Вихідний код - у `src/`, каталог `js/`, який підключають сторінки, створює компілятор TypeScript 7 (`npx tsc`). Файли в `js/` не редагуються вручну. До ЛР 19, де з'явиться збирання, `js/` зберігається в репозиторії, бо GitHub Pages публікує сайт з гілки `main` без кроку збирання; перед кожним комітом виконується `npm run build`.

З ЛР 12 у `src/` немає жодного файлу `.js`: увесь код типізовано, у `tsconfig.json` немає `allowJs` і `checkJs`, увімкнено `noEmitOnError` (з помилкою типів `js/` не оновлюється).

```
npm install          # TypeScript як залежність розробки
npm run build        # src/ -> js/ (+ карти коду .js.map)
npm run watch        # те саме в режимі стеження
npm run typecheck    # лише перевірка типів (tsc --noEmit)
```

| Модуль | Що в ньому |
|---|---|
| `src/types/product.ts` | `CATEGORIES`, `Category`, `SEASONS`, `Season`, `ProductSpec`, `ProductPackage`, `Product`, `NewProduct = Omit<Product, 'id'>` |
| `src/types/filter-state.ts` | `SORT_KEYS`, `SortKey`, `FilterState`, `DEFAULT_STATE` |
| `src/types/review.ts` | `RATINGS`, `Rating`, `Review`, `ProductReview` (ЛР 13) |
| `src/types/validation.ts` | `FieldValue`, `ValidationContext`, `Validator` |
| `src/data.ts` | `products: readonly Product[]` |
| `src/format.ts` | `pluralize` зі звуженням `LDMLPluralRule`, `formatCategory` з вичерпною перевіркою `never` |
| `src/collection.ts` | функції обробки з параметрами `readonly Product[]`, `COMPARATORS satisfies Record<SortKey, Comparator<Product>>`, `countByCategory(): Record<Category, number>`, `findById<T>`, `lookupItem(): LookupResult` |
| `src/debounce.ts` | узагальнена `debounce<Args extends unknown[]>` |
| `src/validators.ts` | правила типу `Validator`, `PRODUCT_RULES satisfies Partial<Record<keyof NewProduct, readonly Validator[]>>` |

Типи для кожного поля моделі - у стовпці «Тип TypeScript» словника [docs/model.md](docs/model.md).

### Робота з DOM і подіями (ЛР 12)

| Модуль | Що в ньому |
|---|---|
| `src/guards.ts` | функції-перевірки `isCategory`, `isCategoryFilter`, `isSortKey`, `isSeason`, `isRating` за масивами `as const` |
| `src/form-values.ts` | `readText`, `readAllText`, `parseOptionalNumber` - явна обробка `string \| File \| null` |
| `src/dom.ts` | `requireElement(selector, HTMLFormElement, root)` - перевірка `instanceof`, результат точного типу |
| `src/card.ts`, `src/catalog.ts`, `src/stats.ts`, `src/highlight.ts` | картка з шаблону через `document.importNode`, рендер каталогу й статистики |
| `src/actions.ts` | `CARD_ACTIONS`, `CardAction`, `isCardAction`, `handleCatalogClick` зі звуженням `event.target`, вичерпний `switch` |
| `src/filters.ts` | `readFilterState(data: FormData)` - невідомі значення замінюються `DEFAULT_STATE` |
| `src/details.ts` | рендер сторінки деталей за `LookupResult` |
| `src/form-fields.ts` | `FormField`, `isFormField`, `getFields` |
| `src/messages.ts`, `src/form-validation.ts` | повідомлення за `ValidityState`, правила через `Map`, показ помилок |
| `src/form-data.ts`, `src/preview.ts` | `ParseResult`, `formDataToItem`, `fillForm`, попередній перегляд |
| `src/main.ts`, `src/details-page.ts`, `src/admin-page.ts`, `src/admin-edit-page.ts`, `src/feedback.ts` | точки входу: знаходять елементи, реєструють обробники, викликають функції модулів |

## Валідація форм (ЛР 10)

Форми додавання й редагування товару (`admin.html`, `admin-edit.html?id=…`) і форма відгуку на сторінці деталей перевіряються скриптом поверх вбудованих обмежень HTML. Без JavaScript працює вбудована валідація браузера (атрибута `novalidate` у розмітці немає, `form.noValidate = true` встановлює скрипт).

| Модуль | Що робить |
|---|---|
| `js/validators.js` | власні правила - чисті функції `(value, context)`: унікальність назви, дата не в майбутньому (дата в контексті), довжина після `trim`, залежності «наявність - кількість» і «ціна до знижки - ціна», хоча б один сезон |
| `js/messages.js` | повідомлення для властивостей `validity`, межі беруться з атрибутів поля |
| `js/form-validation.js` | `validateField`, `showFieldError`, `clearFieldError`, `validateForm`, `renderErrorSummary`, `connectLiveValidation` («пізно повідомити, швидко зняти» на подіях `input`, `focusout`, `change`) |
| `js/form-data.js` | `readFormValues`, `formDataToItem` (нормалізація, числа, `null` для порожніх необов'язкових), `fillForm` |
| `js/preview.js` | попередній перегляд: картка з шаблону ЛР 8 і об'єкт JSON |
| `js/admin-page.js`, `js/admin-edit-page.js`, `js/feedback.js` | точки входу форм |

Правила для кожного поля описано в [docs/model.md](docs/model.md).

## Пошук, фільтри, сортування й статистика (ЛР 9)

Сторінка каталогу живе за формулою `відображення = render(applyFilters(дані, стан))`. Стан - один об'єкт `{ query, category, inStock, sort }`, ключі збігаються з атрибутами `name` полів форми фільтрів; він синхронізується з адресою (`index.html?query=…&category=…&sort=…`), тож відфільтрований каталог можна відкрити за посиланням.

| Модуль | Що робить |
|---|---|
| `js/collection.js` | чисті функції: `normalize`, `filterByQuery`, `filterByCategory`, `filterByAvailability`, функції порівняння (`Intl.Collator('uk-UA')` для назв), `getComparator`, `applyFilters` (через `toSorted`, без зміни даних), `calculateStats` і `countByCategory` на `reduce` |
| `js/filters.js` | `DEFAULT_STATE`, `readFilterState` (FormData), `parseFilterState` і `buildFilterUrl` (адреса), `writeFilterState`, `describeEmptyResult` |
| `js/debounce.js` | відкладений виклик для поля пошуку (250 мс) |
| `js/highlight.js` | `createHighlightedText` - виділення збігу елементом `<mark>` без `innerHTML` |
| `js/stats.js` | `renderStats` - панель статистики `<dl>` |

Даних - 14 товарів; категорія «Теплиці та укриття» поки без товарів (перевірка порожнього стану).

## JavaScript (ЛР 8)

Каталог і сторінка деталей будуються з масиву `js/data.js` за шаблонами `<template>`. Дані виводяться лише через `textContent`, властивості й атрибути, `innerHTML` не використовується.

| Модуль | Що робить | Експортує |
|---|---|---|
| `js/data.js` | масив товарів (поля - зі словника моделі) | `products` |
| `js/dom.js` | обов'язкові елементи сторінки | `requireElement` |
| `js/format.js` | чисті функції форматування (Intl) | `formatPrice`, `formatQuantity`, `formatDate`, `pluralize`, `formatFavoritesCount`, `formatCategory`, `formatAvailability`, `buildDetailsUrl`, `buildImagePath`, `PRODUCT_FORMS` |
| `js/card.js` | картка з шаблону | `createCard` |
| `js/catalog.js` | рендер списку й порожній стан | `renderCatalog`, `createEmptyState` |
| `js/actions.js` | дії «У вибране» й «Показати опис», один делегований обробник | `createCatalogClickHandler`, `toggleFavorite`, `toggleDescription`, `countFavorites` |
| `js/details.js` | сторінка деталей за `?id=` і стан «Позицію не знайдено» | `findProduct`, `buildPageTitle`, `createProductView`, `renderProduct`, `updateBreadcrumbs` |
| `js/main.js` | точка входу каталогу | - |
| `js/details-page.js` | точка входу сторінки деталей | - |

Запуск локально: `python -m http.server` у папці проєкту, далі http://localhost:8000/.

## Компонування Grid (ЛР 7)

Правила - в окремому блоці шару `components` після блоку Flexbox у [css/main.css](css/main.css). Медіазапитів для ширини немає.

| Компонент | Сітка |
|---|---|
| каркас `body.page` | області `header`, `main`, `aside`, `footer`; рядки `auto 1fr auto auto`, стовпець `minmax(0, 1fr)`, `min-block-size: 100dvh` |
| каталог `.catalog__list` | `repeat(auto-fill, minmax(min(100%, 17rem), 1fr))`; порожній стан `.catalog__empty` - `grid-column: 1 / -1` |
| картка | підсітка на двох рівнях (`li` і `article`), `grid-row: span 4`: назва, зображення, опис, нижня частина |
| деталі `.product` | `repeat(auto-fit, ...)`, не більше двох стовпців; усе, крім зображення й характеристик, `grid-column: 1 / -1` |
| характеристики `.product__details` | `fit-content(45%) minmax(0, 1fr)`, пари `div` - підсітка за стовпцями, `::before` на всю ширину |
| форми `.form`, `.form__group` | `repeat(auto-fill, minmax(min(100%, 15rem), 1fr))`; `textarea`, прапорці, групи перемикачів і кнопки - на всю ширину |

На Flexbox лишилися шапка, меню, хлібні крихти, панель фільтрів і чипи, нижня частина картки, групи кнопок і дії в таблиці. Таблиці лишаються таблицями.

## Компонування Flexbox (ЛР 6)

Правила компонування зібрано в окремому блоці шару `components` наприкінці [css/main.css](css/main.css). Відступи між елементами - лише через `gap`, `order` і зворотні напрямки не використовуються.

| Компонент | Напрямок | Перенесення | Вирівнювання |
|---|---|---|---|
| шапка `.site-header` | рядок | так | `align-items: center`, пошук притиснутий `margin-inline-start: auto` |
| меню `.site-nav__list` | рядок | так | `gap` |
| хлібні крихти `.breadcrumbs__list` | рядок | так | роздільник усередині пункту, тому не відривається |
| підвал `.site-footer` | рядок | так | `justify-content: space-between`, копірайт `flex-basis: 100%` |
| панель фільтрів `.filters__form` | рядок | так | `align-items: flex-end`, кнопки `margin-inline-start: auto` |
| чипи категорій `.chips` | рядок | так | перемикачі `name="category"` приховані візуально, стан через `:has()` |
| перелік карток `.catalog__list` | рядок | так | `flex: 1 1 17rem` (у ЛР 7 буде Grid) |
| картка `.product-card` | стовпчик | ні | нижня частина `margin-block-start: auto` |
| деталі `.product__overview` | рядок | так | зображення `flex: 3 1 22rem`, характеристики `flex: 2 1 20rem` |
| пара в `.product__detail` | рядок | так | назви `flex: 0 0 9rem`, `align-items: baseline` |
| оцінка `.form__options`, кнопки `.form__actions` | рядок | так | `gap` |
| дії в таблиці `.row-actions` | рядок | ні | `gap`, таблиця лишається таблицею |

На ширині 320 px жодна сторінка не має горизонтальної прокрутки: широкі таблиці прокручуються у власному блоці `.table-scroll`.

## Сайт

https://konoplyai.github.io/Lab14/ (на GitHub Pages сайт працює з імітацією сервісу)
