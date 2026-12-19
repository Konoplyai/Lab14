/**
 * Автоматичний повтор тимчасових збоїв з експоненційною затримкою.
 * Повторюємо лише те, що може вдатися з другого разу: немає мережі,
 * збій сервера (5xx), «забагато запитів» (429), тайм-аут. 404, інші 4xx
 * і некоректні дані повтор не виправить, а скасований запит повторювати
 * не можна взагалі.
 */
import { delay } from './delay.js';
import { HttpError, NetworkError, isTimeoutError } from './errors.js';
export const DEFAULT_RETRY = { attempts: 3, baseDelayMs: 500 };
export function isRetryable(error, signal) {
    if (signal?.aborted === true) {
        return false;
    }
    if (error instanceof NetworkError) {
        return true;
    }
    if (error instanceof HttpError) {
        return error.status >= 500 || error.status === 429;
    }
    return isTimeoutError(error);
}
/**
 * Пауза перед наступною спробою: експонента base * 2^(attempt-1), з якої
 * половина фіксована, а половина випадкова (jitter), щоб клієнти, які
 * отримали збій одночасно, не повторювали запити теж одночасно.
 * base 500: після 1-ї невдачі 250-500 мс, після 2-ї - 500-1000 мс.
 */
export function backoffDelay(attempt, baseDelayMs, random = Math.random) {
    const exponential = baseDelayMs * 2 ** (attempt - 1);
    return Math.round(exponential / 2 + random() * (exponential / 2));
}
/**
 * Виконує operation, доки не вдасться, не скінчаться спроби або помилка
 * не виявиться постійною. Пауза переривається тим самим сигналом.
 * Цикл без умови завершується лише через return або throw.
 */
export async function retry(operation, options) {
    for (let attempt = 1;; attempt += 1) {
        try {
            return await operation(attempt);
        }
        catch (error) {
            if (attempt >= options.attempts || !isRetryable(error, options.signal)) {
                throw error;
            }
            await delay(backoffDelay(attempt, options.baseDelayMs, options.random), options.signal);
        }
    }
}
//# sourceMappingURL=retry.js.map