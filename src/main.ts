/**
 * Точка входу сторінки каталогу: створює сервіс, знаходить елементи,
 * зберігає стан, реєструє обробники й викликає функції інших модулів.
 * Дані більше не імпортуються сторінкою: їх повертає сервіс із затримкою.
 */
import { readMockOptions } from './mock-service.js';
import { createService } from './create-service.js';
import { readDataSource } from './config.js';
import { loadCatalog } from './catalog-loader.js';
import { renderCatalogState } from './catalog-view.js';
import { toListState } from './load-state.js';
import { createLatestRequest } from './latest-request.js';
import type { CatalogRenderOptions, CatalogView } from './catalog-view.js';
import { requireElement } from './dom.js';
import { handleCatalogClick } from './actions.js';
import { formatFavoritesCount } from './format.js';
import { debounce } from './debounce.js';
import { DEFAULT_STATE } from './types/filter-state.js';
import type { FilterState } from './types/filter-state.js';
import type { Product } from './types/product.js';
import {
  buildFilterUrl,
  getFilterControls,
  parseFilterState,
  readFilterState,
  writeFilterState,
} from './filters.js';

const SEARCH_DELAY_MS = 250;

// Джерело даних: API на localhost, імітація на GitHub Pages; ?source= має пріоритет.
// Для імітації діє режим налагодження ?delay=мс і ?failureRate=0..1.
const service = createService(readDataSource(new URL(window.location.href)), readMockOptions(window.location.search));
// Кожен новий запит каталогу скасовує попередній
const nextSignal = createLatestRequest();

const form = requireElement('#filters-form', HTMLFormElement);
const favoritesCounter = requireElement('#favorites-counter', HTMLParagraphElement);
const controls = getFilterControls(form);
const view: CatalogView = {
  list: requireElement('#catalog-list', HTMLUListElement),
  template: requireElement('#product-card-template', HTMLTemplateElement),
  skeletonTemplate: requireElement('#skeleton-card-template', HTMLTemplateElement),
  status: requireElement('#catalog-count', HTMLParagraphElement),
  statsList: requireElement('#stats-list', HTMLDListElement),
  errorBox: requireElement('#catalog-error', HTMLDivElement),
  errorText: requireElement('#catalog-error-text', HTMLParagraphElement),
  retryButton: requireElement('#catalog-retry', HTMLButtonElement),
  emptyBox: requireElement('#catalog-empty', HTMLDivElement),
  emptyText: requireElement('#catalog-empty-text', HTMLParagraphElement),
  baseHref: window.location.href,
};

// Стан інтерфейсу - один об'єкт; початкове значення - з адреси (або DEFAULT_STATE)
let state: FilterState = parseFilterState(window.location.search);
// Останній отриманий від сервісу список (результат пошуку)
let loaded: readonly Product[] = [];
const favorites = new Set<string>();
const renderOptions: CatalogRenderOptions = { favorites };
writeFilterState(controls, state);

function saveUrl(): void {
  window.history.replaceState(null, '', buildFilterUrl(state, window.location.href));
}

/** Новий запит до сервісу: змінився пошуковий запит або скинуто фільтри. */
async function reload(): Promise<void> {
  saveUrl();
  const items = await loadCatalog(service, view, state, renderOptions, nextSignal());
  if (items !== null) {
    loaded = items;
  }
}

/** Категорія, наявність, сортування - без запиту, з уже отриманого списку. */
function rerender(): void {
  saveUrl();
  if (view.list.getAttribute('aria-busy') === 'true' || !view.errorBox.hidden) {
    // Відповіді ще немає або була помилка: новий запит з новим станом
    void reload();
    return;
  }
  renderCatalogState(view, toListState(loaded), state, renderOptions);
}

function applyForm(): void {
  const next = readFilterState(new FormData(form));
  const queryChanged = next.query !== state.query;
  state = next;
  if (queryChanged) {
    void reload();
  } else {
    rerender();
  }
}

function handleFavoriteToggle(id: string, pressed: boolean): void {
  if (pressed) {
    favorites.add(id);
  } else {
    favorites.delete(id);
  }
  favoritesCounter.textContent = formatFavoritesCount(favorites.size);
}

// Пошук - з відкладенням, щоб не надсилати запит на кожен символ
const applySearchLater = debounce(applyForm, SEARCH_DELAY_MS);

form.addEventListener('input', (event) => {
  if (event.target === controls.query) {
    applySearchLater();
  }
});

// Категорія, «Лише в наявності» й сортування - одразу після вибору
form.addEventListener('change', (event) => {
  if (event.target !== controls.query) {
    applyForm();
  }
});

// Enter у полі пошуку надсилає форму: скасовуємо перезавантаження сторінки
form.addEventListener('submit', (event) => {
  event.preventDefault();
  applyForm();
});

// Під час події reset поля ще мають старі значення, тому стан - з константи
form.addEventListener('reset', () => {
  const resetFromEmptyState = view.emptyBox.contains(document.activeElement);
  state = { ...DEFAULT_STATE };
  void reload();
  // Кнопка скидання в порожньому стані зникне разом зі старим рендером:
  // повертаємо фокус у поле пошуку, а не губимо його на <body>
  if (resetFromEmptyState) {
    controls.query.focus();
  }
});

view.list.addEventListener('click', (event) => handleCatalogClick(event, view.list, handleFavoriteToggle));

// Ручний повтор - з поточним станом фільтрів
view.retryButton.addEventListener('click', () => {
  void reload();
});

void reload();
