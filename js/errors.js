/**
 * Власні класи помилок сервісу даних. Код, що обробляє помилку, має
 * розуміти, що сталося: сервіс недоступний (можна спробувати ще раз),
 * товару не існує (повтор нічого не дасть) чи операцію скасовано
 * (показувати нічого не потрібно).
 *
 * Поля оголошено окремо від конструктора: скорочений запис
 * constructor(readonly id: ...) генерує код і заборонений erasableSyntaxOnly.
 */
export class ServiceError extends Error {
    constructor(message, options) {
        super(message, options);
        this.name = 'ServiceError';
    }
}
export class NotFoundError extends ServiceError {
    id;
    constructor(id) {
        super(`Товар «${id}» не знайдено`);
        this.name = 'NotFoundError';
        this.id = id;
    }
}
/**
 * Скасування або тайм-аут: DOMException з ім'ям AbortError (abort() без
 * причини) або TimeoutError (AbortSignal.timeout). Це не збій сервісу.
 */
export function isAbortError(error) {
    return error instanceof DOMException
        && (error.name === 'AbortError' || error.name === 'TimeoutError');
}
/** Відповідь отримано, але з кодом поза 200-299 (4xx - помилка запиту, 5xx - збій сервера). */
export class HttpError extends ServiceError {
    status;
    constructor(status, url) {
        super(`Сервер відповів ${status} на запит ${url}`);
        this.name = 'HttpError';
        this.status = status;
    }
}
/** Відповіді немає зовсім: сервер вимкнено, немає мережі. Причина fetch - у cause. */
export class NetworkError extends ServiceError {
    constructor(options) {
        super('Немає з\'єднання із сервером', options);
        this.name = 'NetworkError';
    }
}
/** Код 200, але тіло не є JSON потрібної форми. */
export class ParseError extends ServiceError {
    constructor(options) {
        super('Сервер повернув некоректні дані', options);
        this.name = 'ParseError';
    }
}
/** Тайм-аут AbortSignal.timeout: DOMException з ім'ям TimeoutError. */
export function isTimeoutError(error) {
    return error instanceof DOMException && error.name === 'TimeoutError';
}
//# sourceMappingURL=errors.js.map