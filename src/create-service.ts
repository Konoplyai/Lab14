/**
 * Єдине місце, де обирається реалізація ProductService. Сторінки не
 * знають, з чим працюють: з REST API чи з імітацією.
 */
import { API_BASE_URL } from './config.js';
import type { DataSource } from './config.js';
import { createHttpService } from './http-service.js';
import { createMockService, DEFAULT_MOCK_OPTIONS } from './mock-service.js';
import type { MockOptions } from './mock-service.js';
import { products } from './data.js';
import { reviews } from './reviews-data.js';
import type { ProductService } from './product-service.js';

export function createService(source: DataSource, mockOptions: MockOptions = DEFAULT_MOCK_OPTIONS): ProductService {
  switch (source) {
    case 'api':
      return createHttpService(API_BASE_URL);
    case 'mock':
      return createMockService(products, reviews, mockOptions);
    default: {
      const unreachable: never = source;
      throw new Error(`Невідоме джерело даних ${String(unreachable)}`);
    }
  }
}
