/**
 * Клієнт REST API (json-server), що реалізує інтерфейс ProductService.
 * Адреси будуються об'єктом URL: значення параметрів кодуються
 * автоматично, рядки адрес вручну не склеюються.
 */
import { normalize } from './collection.js';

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
