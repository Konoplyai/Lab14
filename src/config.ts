/**
 * Налаштування доступу до REST API. Базова адреса закінчується скісною
 * рискою: тоді new URL('products', base) дає http://localhost:3000/products,
 * а без риски відносний шлях замінив би останній сегмент адреси.
 */
export const API_BASE_URL = 'http://localhost:3000/';

/** Тайм-аут однієї спроби запиту, мс. */
export const REQUEST_TIMEOUT_MS = 5000;

/** Джерело даних: REST API (json-server на комп'ютері розробника) або імітація з ЛР 13. */
export type DataSource = 'api' | 'mock';

const LOCAL_HOSTS: readonly string[] = ['localhost', '127.0.0.1'];

/**
 * Опублікована на GitHub Pages сторінка не може звернутися до
 * localhost:3000 відвідувача, тому там працює імітація. Параметр
 * ?source=api або ?source=mock має пріоритет.
 */
export function readDataSource(url: URL): DataSource {
  const requested = url.searchParams.get('source');
  if (requested === 'api' || requested === 'mock') {
    return requested;
  }
  return LOCAL_HOSTS.includes(url.hostname) ? 'api' : 'mock';
}
