/**
 * Клієнт REST API (json-server), що реалізує інтерфейс ProductService.
 * Адреси будуються об'єктом URL: значення параметрів кодуються
 * автоматично, рядки адрес вручну не склеюються.
 */
import { normalize } from './collection.js';
import { HttpError, NetworkError, NotFoundError, ParseError, isAbortError } from './errors.js';
import { isProduct, isProductReview, parseList, parseOne } from './parse.js';
import type { ProductService } from './product-service.js';
import type { Category, Product } from './types/product.js';
import type { ProductReview } from './types/review.js';

/** Тип функції fetch: у перевірках її підміняють функцією з готовими відповідями. */
export type FetchFn = typeof fetch;

/** Адреса запиту: базова адреса + шлях + параметри запиту. */
export function buildUrl(baseUrl: string, path: string, params: Readonly<Record<string, string>> = {}): URL {
  const url = new URL(path, baseUrl);
  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, value);
  }
  return url;
}

/**
 * Серверний пошук за тими самими полями, що й пошук у ЛР 9 (назва,
 * короткий і повний опис): умова «або» в параметрі _where. Оператор
 * contains json-server не залежить від регістру. Порожній запит -
 * без параметрів.
 */
export function buildSearchParams(query: string): Record<string, string> {
  const needle = normalize(query);
  if (needle === '') {
    return {};
  }
  const where = {
    or: [
      { title: { contains: needle } },
      { summary: { contains: needle } },
      { description: { contains: needle } },
    ],
  };
  return { _where: JSON.stringify(where) };
}

/**
 * Відбір за рядковим полем. Значення зі звичайного параметра (?productId=1)
 * json-server перетворює на число й не знаходить рядок "1", тому умову
 * передаємо в _where: у JSON рядок лишається рядком.
 */
export function buildEqualsParams(field: string, value: string): Record<string, string> {
  return { _where: JSON.stringify({ [field]: { eq: value } }) };
}

/**
 * Запит і перевірка відповіді. fetch відхиляє проміс лише тоді, коли
 * відповіді немає зовсім, - це NetworkError (вихідна помилка в cause).
 * Відповідь 404 чи 500 - успішно отримана відповідь, код перевіряємо
 * самі. Скасування не загортаємо: сторінки розпізнають його isAbortError.
 */
export async function requestText(fetchFn: FetchFn, url: URL, signal?: AbortSignal): Promise<string> {
  let response: Response;
  try {
    response = await fetchFn(url, { headers: { Accept: 'application/json' }, signal });
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    throw new NetworkError({ cause: error });
  }
  if (!response.ok) {
    throw new HttpError(response.status, url.pathname);
  }
  return response.text();
}

/** Розбір тексту: SyntaxError з JSON.parse стає ParseError. */
function parseOrThrow<T>(parse: () => T): T {
  try {
    return parse();
  } catch (error) {
    throw new ParseError({ cause: error });
  }
}

/**
 * Клієнт API. Тіло читається text(), а не json(): у TypeScript json()
 * повертає any і пропускає будь-які дані без перевірки. fetch передається
 * параметром - у перевірках його підміняють.
 */
export function createHttpService(baseUrl: string, fetchFn: FetchFn = fetch): ProductService {
  async function getList<T>(
    path: string,
    params: Readonly<Record<string, string>>,
    isItem: (value: unknown) => value is T,
    signal?: AbortSignal,
  ): Promise<T[]> {
    const text = await requestText(fetchFn, buildUrl(baseUrl, path, params), signal);
    return parseOrThrow(() => parseList(text, isItem));
  }

  return {
    getProducts(signal?: AbortSignal): Promise<readonly Product[]> {
      return getList('products', {}, isProduct, signal);
    },

    async getProduct(id: string, signal?: AbortSignal): Promise<Product> {
      const url = buildUrl(baseUrl, `products/${encodeURIComponent(id)}`);
      let text: string;
      try {
        text = await requestText(fetchFn, url, signal);
      } catch (error) {
        // 404 для одного товару означає «товару не існує»
        if (error instanceof HttpError && error.status === 404) {
          throw new NotFoundError(id);
        }
        throw error;
      }
      const product = parseOrThrow(() => parseOne(text, isProduct));
      if (product === null) {
        throw new ParseError();
      }
      return product;
    },

    getProductsByCategory(category: Category, signal?: AbortSignal): Promise<readonly Product[]> {
      return getList('products', { category }, isProduct, signal);
    },

    searchProducts(query: string, signal?: AbortSignal): Promise<readonly Product[]> {
      return getList('products', buildSearchParams(query), isProduct, signal);
    },

    getReviews(productId: string, signal?: AbortSignal): Promise<readonly ProductReview[]> {
      return getList('reviews', buildEqualsParams('productId', productId), isProductReview, signal);
    },
  };
}
