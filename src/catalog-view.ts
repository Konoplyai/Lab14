/**
 * Відображення станів каталогу. Блоки помилки й порожнього стану є в
 * розмітці від початку й лише перемикаються атрибутом hidden.
 */
import { renderCatalog } from './catalog.js';
import { applyFilters, calculateStats, countByCategory } from './collection.js';
import { describeEmptyResult } from './filters.js';
import { formatFoundCount } from './format.js';
import { renderStats } from './stats.js';
import { requireElement } from './dom.js';
import type { LoadState } from './load-state.js';
import type { FilterState } from './types/filter-state.js';
import type { Product } from './types/product.js';

export const LOADING_TEXT = 'Завантаження…';
export const SKELETON_COUNT = 6;

export interface CatalogView {
  list: HTMLUListElement;
  template: HTMLTemplateElement;
  skeletonTemplate: HTMLTemplateElement;
  status: HTMLElement; // role="status"
  statsList: HTMLDListElement;
  errorBox: HTMLElement; // role="alert"
  errorText: HTMLElement;
  retryButton: HTMLButtonElement;
  emptyBox: HTMLElement;
  emptyText: HTMLElement;
  baseHref: string;
}

export interface CatalogRenderOptions {
  favorites: ReadonlySet<string>;
}

/** Скелетні картки: розміри картки, aria-hidden (про завантаження каже статус). */
function createSkeletons(template: HTMLTemplateElement): HTMLLIElement[] {
  return Array.from({ length: SKELETON_COUNT }, () => {
    const fragment = document.importNode(template.content, true);
    return requireElement('.catalog__item', HTMLLIElement, fragment);
  });
}

function showEmpty(view: CatalogView, filter: FilterState): void {
  view.list.replaceChildren();
  view.emptyText.textContent = describeEmptyResult(filter);
  view.emptyBox.hidden = false;
  view.status.textContent = formatFoundCount(0);
  renderStats(view.statsList, calculateStats([]), countByCategory([]));
}

/**
 * Показує стан каталогу. Пошук уже виконав сервер, тому категорія,
 * наявність і сортування застосовуються до отриманого списку, а query
 * лише виділяє збіг у назвах. Вичерпний switch за status.
 */
export function renderCatalogState(
  view: CatalogView,
  state: LoadState<readonly Product[]>,
  filter: FilterState,
  options: CatalogRenderOptions,
): void {
  view.errorBox.hidden = true;
  view.emptyBox.hidden = true;
  view.list.setAttribute('aria-busy', String(state.status === 'loading'));
  switch (state.status) {
    case 'loading':
      view.list.replaceChildren(...createSkeletons(view.skeletonTemplate));
      view.status.textContent = LOADING_TEXT;
      break;
    case 'success': {
      const visible = applyFilters(state.data, { ...filter, query: '' });
      if (visible.length === 0) {
        showEmpty(view, filter);
        break;
      }
      renderCatalog(visible, view.list, view.template, view.baseHref, { favorites: options.favorites, query: filter.query });
      renderStats(view.statsList, calculateStats(visible), countByCategory(visible));
      view.status.textContent = formatFoundCount(visible.length);
      break;
    }
    case 'empty':
      showEmpty(view, filter);
      break;
    case 'error':
      view.list.replaceChildren();
      view.errorText.textContent = state.message;
      view.retryButton.hidden = !state.canRetry;
      view.errorBox.hidden = false;
      view.status.textContent = 'Каталог не завантажено';
      renderStats(view.statsList, calculateStats([]), countByCategory([]));
      break;
    default: {
      const unreachable: never = state;
      throw new Error(`Невідомий стан ${String(unreachable)}`);
    }
  }
}
