/**
 * Завантаження каталогу з сервісу: стан loading, автоматичний повтор
 * тимчасових збоїв, потім success, empty або error. Модуль не знає,
 * звідки сервіс бере дані: REST API чи імітація.
 */
import { isAbortError } from './errors.js';
import { withTimeout } from './latest-request.js';
import { DEFAULT_RETRY, retry } from './retry.js';
import { REQUEST_TIMEOUT_MS } from './config.js';
import { describeError, toListState } from './load-state.js';
import { renderCatalogState } from './catalog-view.js';
import type { CatalogRenderOptions, CatalogView } from './catalog-view.js';
import type { ProductService } from './product-service.js';
import type { FilterState } from './types/filter-state.js';
import type { Product } from './types/product.js';

/**
 * Повертає отриманий список (щоб точка входу застосовувала категорію й
 * сортування без нового запиту) або null. Усі помилки обробляються тут.
 * signal - сигнал точки входу: новий запит скасовує попередній, і тоді
 * нічого не показуємо; тайм-аут спроби при нескасованому signal - збій.
 */
export async function loadCatalog(
  service: ProductService,
  view: CatalogView,
  filter: FilterState,
  options: CatalogRenderOptions,
  signal: AbortSignal,
): Promise<readonly Product[] | null> {
  renderCatalogState(view, { status: 'loading' }, filter, options);
  try {
    // Тимчасові збої повторюються автоматично; кожна спроба - з власним тайм-аутом
    const items = await retry(
      () => service.searchProducts(filter.query, withTimeout(signal, REQUEST_TIMEOUT_MS)),
      { ...DEFAULT_RETRY, signal },
    );
    renderCatalogState(view, toListState(items), filter, options);
    return items;
  } catch (error) {
    if (isAbortError(error) && signal.aborted) {
      return null; // скасовано новим запитом
    }
    console.error(error);
    renderCatalogState(view, { status: 'error', ...describeError(error) }, filter, options);
    return null;
  }
}
