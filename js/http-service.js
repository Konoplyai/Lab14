/**
 * Клієнт REST API (json-server), що реалізує інтерфейс ProductService.
 * Адреси будуються об'єктом URL: значення параметрів кодуються
 * автоматично, рядки адрес вручну не склеюються.
 */
import { normalize } from './collection.js';
import { HttpError, NetworkError, NotFoundError, ParseError, isAbortError } from './errors.js';
import { isProduct, isProductReview, parseList, parseOne } from './parse.js';
/** Адреса запиту: базова адреса + шлях + параметри запиту. */
export function buildUrl(baseUrl, path, params = {}) {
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
export function buildSearchParams(query) {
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
export function buildEqualsParams(field, value) {
    return { _where: JSON.stringify({ [field]: { eq: value } }) };
}
/**
 * Запит і перевірка відповіді. fetch відхиляє проміс лише тоді, коли
 * відповіді немає зовсім, - це NetworkError (вихідна помилка в cause).
 * Відповідь 404 чи 500 - успішно отримана відповідь, код перевіряємо
 * самі. Скасування не загортаємо: сторінки розпізнають його isAbortError.
 */
export async function requestText(fetchFn, url, signal) {
    let response;
    try {
        response = await fetchFn(url, { headers: { Accept: 'application/json' }, signal });
    }
    catch (error) {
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
function parseOrThrow(parse) {
    try {
        return parse();
    }
    catch (error) {
        throw new ParseError({ cause: error });
    }
}
/**
 * Клієнт API. Тіло читається text(), а не json(): у TypeScript json()
 * повертає any і пропускає будь-які дані без перевірки. fetch передається
 * параметром - у перевірках його підміняють.
 */
export function createHttpService(baseUrl, fetchFn = fetch) {
    async function getList(path, params, isItem, signal) {
        const text = await requestText(fetchFn, buildUrl(baseUrl, path, params), signal);
        return parseOrThrow(() => parseList(text, isItem));
    }
    return {
        getProducts(signal) {
            return getList('products', {}, isProduct, signal);
        },
        async getProduct(id, signal) {
            const url = buildUrl(baseUrl, `products/${encodeURIComponent(id)}`);
            let text;
            try {
                text = await requestText(fetchFn, url, signal);
            }
            catch (error) {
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
        getProductsByCategory(category, signal) {
            return getList('products', { category }, isProduct, signal);
        },
        searchProducts(query, signal) {
            return getList('products', buildSearchParams(query), isProduct, signal);
        },
        getReviews(productId, signal) {
            return getList('reviews', buildEqualsParams('productId', productId), isProductReview, signal);
        },
    };
}
//# sourceMappingURL=http-service.js.map