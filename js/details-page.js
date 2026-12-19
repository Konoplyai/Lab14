/**
 * Точка входу сторінки деталей: створює сервіс, читає id з адреси,
 * завантажує дані через loadDetails (з автоматичним повтором) і показує
 * стан: завантаження, товар, «не знайдено» або помилку з кнопкою повтору.
 */
import { readMockOptions } from './mock-service.js';
import { createService } from './create-service.js';
import { readDataSource } from './config.js';
import { loadDetails } from './details-loader.js';
import { NotFoundError } from './errors.js';
import { requireElement } from './dom.js';
import { parseId } from './collection.js';
import { handleCatalogClick } from './actions.js';
import { setUpReviewForm } from './feedback.js';
import { readItemId } from './details.js';
import { renderDetailsState } from './details-view.js';
import { describeError } from './load-state.js';
import { DEFAULT_RETRY, retry } from './retry.js';
import { REQUEST_TIMEOUT_MS } from './config.js';
// Джерело даних: API на localhost, імітація на GitHub Pages; ?source= має пріоритет.
// Для імітації діє режим налагодження ?delay=мс і ?failureRate=0..1.
const service = createService(readDataSource(new URL(window.location.href)), readMockOptions(window.location.search));
const view = {
    root: requireElement('#product-root', HTMLDivElement),
    productTemplate: requireElement('#product-template', HTMLTemplateElement),
    notFoundTemplate: requireElement('#not-found-template', HTMLTemplateElement),
    errorTemplate: requireElement('#error-template', HTMLTemplateElement),
    cardTemplate: requireElement('#product-card-template', HTMLTemplateElement),
    breadcrumbs: requireElement('.breadcrumbs__list', HTMLOListElement),
    baseHref: window.location.href,
};
const rawId = readItemId(window.location.search);
/**
 * Вміст з'являється після завантаження, коли браузер уже не шукає якір
 * з адреси (#reviews, #related) - прокручуємо до нього самі.
 */
function scrollToHash() {
    const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    target?.scrollIntoView();
}
/** Показує стан і підключає обробники до того, що з'явилося на сторінці. */
function show(state) {
    const { article, retryButton } = renderDetailsState(view, state);
    retryButton?.addEventListener('click', () => {
        void showPage();
    });
    if (article !== null && state.status === 'success') {
        const related = requireElement('.product__related-list', HTMLUListElement, article);
        related.addEventListener('click', (event) => handleCatalogClick(event, related, () => undefined));
        setUpReviewForm(requireElement('#review-form', HTMLFormElement, article), state.data.product);
        scrollToHash();
    }
}
async function showPage() {
    const id = rawId === null ? null : parseId(rawId);
    if (id === null) {
        show({ status: 'not-found', id: rawId }); // некоректний id - запит не потрібен
        return;
    }
    show({ status: 'loading' });
    const started = performance.now();
    try {
        // Кожна спроба - з власним тайм-аутом; 404 (NotFoundError) не повторюється
        const data = await retry(() => loadDetails(service, id, AbortSignal.timeout(REQUEST_TIMEOUT_MS)), DEFAULT_RETRY);
        show({ status: 'success', data });
    }
    catch (error) {
        if (error instanceof NotFoundError) {
            show({ status: 'not-found', id: rawId });
        }
        else {
            console.error(error);
            show({ status: 'error', ...describeError(error) });
        }
    }
    finally {
        console.log(`Сторінку деталей завантажено за ${Math.round(performance.now() - started)} мс`);
    }
}
void showPage();
//# sourceMappingURL=details-page.js.map