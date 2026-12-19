/**
 * Стан даних, що завантажуються з мережі. Розрізнюване об'єднання
 * замість набору прапорців: data існує лише в стані success, а
 * повідомлення - лише в стані error.
 */
import { HttpError, NetworkError, NotFoundError, ParseError, isTimeoutError } from './errors.js';

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'empty' }
  | { status: 'error'; message: string; canRetry: boolean };

export interface ErrorInfo {
  message: string;
  canRetry: boolean; // чи показувати кнопку «Спробувати ще раз»
}

/**
 * Повідомлення для людини. Технічний текст («Сервер відповів 503 на
 * запит /products») користувачеві нічого не скаже - він лише в консолі.
 */
export function describeError(error: unknown): ErrorInfo {
  if (error instanceof NotFoundError) {
    return { message: 'Позицію не знайдено.', canRetry: false };
  }
  if (error instanceof NetworkError) {
    return { message: 'Немає з\'єднання із сервером. Перевірте мережу.', canRetry: true };
  }
  if (isTimeoutError(error)) {
    return { message: 'Сервер не відповідає. Спробуйте ще раз трохи пізніше.', canRetry: true };
  }
  if (error instanceof HttpError && error.status >= 500) {
    return { message: 'Сервер тимчасово недоступний.', canRetry: true };
  }
  if (error instanceof ParseError) {
    return { message: 'Сервер повернув некоректні дані.', canRetry: false };
  }
  return { message: 'Не вдалося завантажити дані.', canRetry: true };
}

/** Список від сервера - success або empty. */
export function toListState<T>(items: readonly T[]): LoadState<readonly T[]> {
  return items.length === 0 ? { status: 'empty' } : { status: 'success', data: items };
}
