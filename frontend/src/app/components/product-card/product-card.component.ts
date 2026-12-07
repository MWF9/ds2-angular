import { CurrencyPipe, NgClass, UpperCasePipe } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { Product } from '../../model/product';
import { StockStatusPipe } from '../../pipes/stock-status.pipe';

/**
 * Child component used by ProductListComponent (parent).
 *  - @Input product: the parent passes the product to display.
 *  - @Output selected / deleted (EventEmitter): the card tells the parent which action
 *    the user chose; the parent does the navigation or the DELETE request.
 */
@Component({
  selector: 'app-product-card',
  imports: [NgClass, CurrencyPipe, UpperCasePipe, StockStatusPipe],
  templateUrl: './product-card.component.html',
})
export class ProductCardComponent implements OnChanges {
  @Input({ required: true }) product!: Product;
  @Output() selected = new EventEmitter<Product>();
  @Output() edited = new EventEmitter<Product>();
  @Output() deleted = new EventEmitter<Product>();

  stockPercent = 0;
  isLow = false;

  /**
   * ngOnChanges: runs each time the parent gives a new product (after a search,
   * a filter or a reload). We recompute the stock gauge here once, not in the template.
   */
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['product']) {
      const { stockQuantity, reorderLevel } = this.product;
      this.isLow = stockQuantity <= reorderLevel;
      const reference = Math.max(reorderLevel * 3, stockQuantity, 1);
      this.stockPercent = Math.round((stockQuantity / reference) * 100);
    }
  }
}
