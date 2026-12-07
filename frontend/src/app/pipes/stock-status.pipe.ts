import { Pipe, PipeTransform } from '@angular/core';
import { Product } from '../model/product';

export type StockStatus = 'Out of stock' | 'Low stock' | 'In stock';

/**
 * Custom pure pipe: {{ product | stockStatus }}.
 * Same rule as the backend's /products/low-stock query: low when stockQuantity <= reorderLevel.
 * "pure: true" → Angular only re-runs it when the product reference changes.
 */
@Pipe({ name: 'stockStatus', pure: true })
export class StockStatusPipe implements PipeTransform {
  transform(product: Pick<Product, 'stockQuantity' | 'reorderLevel'> | null | undefined): StockStatus {
    if (!product || product.stockQuantity <= 0) return 'Out of stock';
    if (product.stockQuantity <= product.reorderLevel) return 'Low stock';
    return 'In stock';
  }
}
