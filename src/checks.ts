/**
 * Тимчасовий модуль перевірок клієнта REST API (ЛР 14). fetch підміняється
 * функцією з підготовленими відповідями - мережа й сервер не потрібні.
 * Запуск: npm run checks.
 */
import { buildSearchParams, buildUrl, createHttpService } from './http-service.js';
import type { FetchFn } from './http-service.js';
import { HttpError, NetworkError, NotFoundError, ParseError } from './errors.js';
import { backoffDelay, isRetryable, retry } from './retry.js';
import { describeError, toListState } from './load-state.js';
import { readDataSource } from './config.js';
import { products } from './data.js';

const BASE = 'http://localhost:3000/';
const FAST_RETRY = { attempts: 3, baseDelayMs: 1, random: () => 0 };
let passed = 0;

function check(condition: boolean, name: string): void {
  console.assert(condition, name);
  if (condition) {
    passed += 1;
  }
}

async function captureError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
    return null;
  } catch (error) {
    return error;
  }
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

/** fetch, що повертає відповіді по черзі (остання повторюється) і рахує виклики. */
function fakeFetch(responses: readonly (() => Response)[]): { fetchFn: FetchFn; calls: () => number } {
  let count = 0;
  const fetchFn: FetchFn = async () => {
    const next = responses[Math.min(count, responses.length - 1)];
    count += 1;
    if (next === undefined) {
      throw new Error('Немає підготовленої відповіді');
    }
    return next();
  };
  return { fetchFn, calls: () => count };
}

async function checkClient(): Promise<void> {
  const list = createHttpService(BASE, fakeFetch([() => jsonResponse(products)]).fetchFn);
  check((await list.getProducts()).length === products.length, 'список товарів');

  const missing = await captureError(createHttpService(BASE, fakeFetch([() => jsonResponse({ error: 'Not Found' }, 404)]).fetchFn).getProduct('x9'));
  check(missing instanceof NotFoundError && missing.id === 'x9', '404 - NotFoundError з правильним id');

  const offline: FetchFn = async () => {
    throw new TypeError('Failed to fetch');
  };
  const network = await captureError(createHttpService(BASE, offline).getProducts());
  check(network instanceof NetworkError && network.cause instanceof TypeError, 'NetworkError з TypeError у cause');

  const broken = await captureError(createHttpService(BASE, fakeFetch([() => new Response('<html>не JSON</html>')]).fetchFn).getProducts());
  check(broken instanceof ParseError, 'ParseError для тіла, що не є JSON');

  const server = await captureError(createHttpService(BASE, fakeFetch([() => jsonResponse({}, 500)]).fetchFn).getProducts());
  check(server instanceof HttpError && server.status === 500, 'HttpError зі статусом 500');
}

async function checkRetry(): Promise<void> {
  const flaky = fakeFetch([() => jsonResponse({}, 503), () => jsonResponse(products)]);
  const flakyService = createHttpService(BASE, flaky.fetchFn);
  const items = await retry(() => flakyService.getProducts(), FAST_RETRY);
  check(items.length === products.length && flaky.calls() === 2, 'повтор після 503: два виклики');

  const notFound = fakeFetch([() => jsonResponse({}, 404)]);
  const notFoundService = createHttpService(BASE, notFound.fetchFn);
  await captureError(retry(() => notFoundService.getProduct('x9'), FAST_RETRY));
  check(notFound.calls() === 1, '404 не повторюється: один виклик');

  const down = fakeFetch([() => jsonResponse({}, 500)]);
  const downService = createHttpService(BASE, down.fetchFn);
  await captureError(retry(() => downService.getProducts(), FAST_RETRY));
  check(down.calls() === 3, 'постійна 500: три виклики');

  check(backoffDelay(1, 500, () => 0) === 250 && backoffDelay(1, 500, () => 1) === 500, 'backoffDelay, 1-ша спроба: 250-500 мс');
  check(backoffDelay(2, 500, () => 0) === 500 && backoffDelay(2, 500, () => 1) === 1000, 'backoffDelay, 2-га спроба: 500-1000 мс');
  check(!isRetryable(new HttpError(400, '/products')) && isRetryable(new HttpError(429, '/products')), 'isRetryable: 400 - ні, 429 - так');
  const cancelled = new AbortController();
  cancelled.abort();
  check(!isRetryable(new NetworkError(), cancelled.signal), 'скасований запит не повторюється');
}

async function checkHelpers(): Promise<void> {
  check(buildUrl(BASE, `products/${encodeURIComponent('a b')}`).href === 'http://localhost:3000/products/a%20b', 'buildUrl з пробілом в id');
  check(Object.keys(buildSearchParams('   ')).length === 0, 'buildSearchParams: порожній рядок без параметрів');
  check(buildSearchParams('  ТОМАТ  ')._where?.includes('"contains":"томат"') === true, 'buildSearchParams: обрізання й нижній регістр');
  check(toListState([]).status === 'empty', 'toListState([]) - empty');
  check(!describeError(new NotFoundError('x9')).canRetry && describeError(new NetworkError()).canRetry, 'describeError: NotFound без повтору, Network з повтором');
  check(readDataSource(new URL('http://127.0.0.1:5500/index.html')) === 'api', 'readDataSource: локальний хост - api');
  check(readDataSource(new URL('https://konoplyai.github.io/Lab14/')) === 'mock', 'readDataSource: GitHub Pages - mock');
  check(readDataSource(new URL('http://localhost:5500/?source=mock')) === 'mock', 'readDataSource: параметр source має пріоритет');
  await Promise.resolve();
}

await checkClient();
await checkRetry();
await checkHelpers();
console.log(`Перевірок пройдено: ${passed}`);
