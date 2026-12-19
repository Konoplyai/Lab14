/**
 * Налаштування доступу до REST API. Базова адреса закінчується скісною
 * рискою: тоді new URL('products', base) дає http://localhost:3000/products,
 * а без риски відносний шлях замінив би останній сегмент адреси.
 */
export const API_BASE_URL = 'http://localhost:3000/';
/** Тайм-аут однієї спроби запиту, мс. */
export const REQUEST_TIMEOUT_MS = 5000;
//# sourceMappingURL=config.js.map