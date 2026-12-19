/**
 * Стани сторінки деталей (ЛР 14). «Не знайдено» - окремий стан без
 * кнопки повтору (повтор нічого не змінить), з посиланням на каталог.
 */
import { requireElement } from './dom.js';
import {
  buildPageTitle,
  renderProduct,
  renderRelated,
  renderReviews,
  updateBreadcrumbs,
} from './details.js';
import type { DetailsData } from './details-loader.js';

export type DetailsState =
  | { status: 'loading' }
  | { status: 'success'; data: DetailsData }
  | { status: 'not-found'; id: string | null }
  | { status: 'error'; message: string; canRetry: boolean };

export interface DetailsView {
  root: HTMLElement;
  productTemplate: HTMLTemplateElement;
  notFoundTemplate: HTMLTemplateElement;
  errorTemplate: HTMLTemplateElement;
  cardTemplate: HTMLTemplateElement;
  breadcrumbs: HTMLOListElement;
  baseHref: string;
}

/** Результат рендеру: для успіху - article товару, щоб сторінка підключила форму й обробники. */
export interface DetailsRendered {
  article: HTMLElement | null;
  retryButton: HTMLButtonElement | null;
}

function createLoading(): HTMLParagraphElement {
  const text = document.createElement('p');
  text.className = 'product-page__loading';
  text.setAttribute('role', 'status');
  text.textContent = 'Завантаження товару…';
  return text;
}

export function renderDetailsState(view: DetailsView, state: DetailsState): DetailsRendered {
  view.root.setAttribute('aria-busy', String(state.status === 'loading'));
  switch (state.status) {
    case 'loading':
      view.root.replaceChildren(createLoading());
      return { article: null, retryButton: null };
    case 'success': {
      const found = { status: 'found', item: state.data.product } as const;
      renderProduct(found, view.root, view.productTemplate, view.notFoundTemplate);
      const article = requireElement('.product', HTMLElement, view.root);
      renderReviews(article, state.data.reviews);
      renderRelated(article, state.data.related, view.cardTemplate, view.baseHref);
      updateBreadcrumbs(view.breadcrumbs, found, view.baseHref);
      document.title = buildPageTitle(state.data.product.title);
      return { article, retryButton: null };
    }
    case 'not-found': {
      const result = { status: 'not-found', id: state.id } as const;
      renderProduct(result, view.root, view.productTemplate, view.notFoundTemplate);
      updateBreadcrumbs(view.breadcrumbs, result, view.baseHref);
      document.title = buildPageTitle(null);
      return { article: null, retryButton: null };
    }
    case 'error': {
      const fragment = document.importNode(view.errorTemplate.content, true);
      requireElement('.product-page__error', HTMLParagraphElement, fragment).textContent = state.message;
      const retryButton = requireElement('[data-action="retry"]', HTMLButtonElement, fragment);
      retryButton.hidden = !state.canRetry;
      view.root.replaceChildren(fragment);
      document.title = buildPageTitle('Помилка завантаження');
      return { article: null, retryButton };
    }
    default: {
      const unreachable: never = state;
      throw new Error(`Невідомий стан ${String(unreachable)}`);
    }
  }
}
