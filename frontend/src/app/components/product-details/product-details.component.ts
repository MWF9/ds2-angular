import { CurrencyPipe, DatePipe, NgClass, UpperCasePipe } from '@angular/common';
import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Product } from '../../model/product';
import { StockMovement } from '../../model/stock-movement';
import { Supplier } from '../../model/supplier';
import { NotificationService } from '../../service/notification.service';
import { ProductService } from '../../service/product.service';
import { StockMovementService } from '../../service/stock-movement.service';
import { SupplierService } from '../../service/supplier.service';
import { StockStatusPipe } from '../../pipes/stock-status.pipe';
import { ProductFormComponent } from '../product-form/product-form.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';

/** /products/:id — product info, its suppliers and its stock history. */
@Component({
  selector: 'app-product-details',
  imports: [RouterLink, NgClass, CurrencyPipe, DatePipe, UpperCasePipe, StockStatusPipe, ProductFormComponent, ConfirmDialogComponent],
  templateUrl: './product-details.component.html',
})
export class ProductDetailsComponent implements OnInit {
  @Input({ required: true }) id!: string;

  private productService = inject(ProductService);
  private supplierService = inject(SupplierService);
  private movementService = inject(StockMovementService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  product = signal<Product | null>(null);
  suppliers = signal<Supplier[]>([]);
  movements = signal<StockMovement[]>([]);
  loading = signal(false);
  editing = signal(false); // shows the ProductFormComponent modal
  confirming = signal(false);
  deleting = signal(false);

  ngOnInit(): void {
    this.load();
  }

  /** Called by the modal's (saved) output: close it and show the updated product. */
  onSaved(): void {
    this.editing.set(false);
    this.load();
  }

  load(): void {
    const productId = Number(this.id);
    this.loading.set(true);
    this.productService
      .getById(productId)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (product) => {
          this.product.set(product);
          // custom queries of the DS1 API
          this.supplierService.getByProduct(productId).subscribe({ next: (s) => this.suppliers.set(s), error: () => {} });
          this.movementService.getByProduct(productId).subscribe({ next: (m) => this.movements.set(m), error: () => {} });
        },
        // 404 → "Product with id X not found" + back to the list
        error: () => this.router.navigate(['/products']),
      });
  }

  delete(): void {
    this.deleting.set(true);
    this.productService
      .delete(Number(this.id))
      .pipe(finalize(() => {
        this.deleting.set(false);
        this.confirming.set(false);
      }))
      .subscribe({
        next: () => {
          this.notifications.success('Product deleted.');
          this.router.navigate(['/products']);
        },
        error: () => {},
      });
  }
}
