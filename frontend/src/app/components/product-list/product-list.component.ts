import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, Subject, catchError, debounceTime, finalize, of, switchMap, takeUntil } from 'rxjs';
import { Category } from '../../model/category';
import { Product } from '../../model/product';
import { CategoryService } from '../../service/category.service';
import { NotificationService } from '../../service/notification.service';
import { ProductService } from '../../service/product.service';
import { ProductCardComponent } from '../product-card/product-card.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';

type ProductView = 'all' | 'search' | 'filter' | 'low-stock';

/** Parent of ProductCardComponent: passes each product with [product], listens to (selected)/(edited)/(deleted). */
@Component({
  selector: 'app-product-list',
  imports: [FormsModule, RouterLink, ProductCardComponent, ConfirmDialogComponent],
  templateUrl: './product-list.component.html',
})
export class ProductListComponent implements OnInit, OnDestroy {
  private productService = inject(ProductService);
  private categoryService = inject(CategoryService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  products = signal<Product[]>([]);
  categories = signal<Category[]>([]);
  loading = signal(false);
  view = signal<ProductView>('all');
  toDelete = signal<Product | null>(null);
  deleting = signal(false);

  // Two-way binding [(ngModel)] targets (plain fields, updated by the inputs)
  searchTerm = '';
  categoryId: number | null = null;
  minPrice: number | null = null;
  maxPrice: number | null = null;

  /** Every key stroke in the search box is pushed here, then debounced. */
  private searchTerms = new Subject<string>();
  /** Emits once in ngOnDestroy to stop the search subscription. */
  private destroy$ = new Subject<void>();

  /** ngOnInit: load products + categories and start listening to the search box. */
  ngOnInit(): void {
    this.loadAll();
    this.categoryService.getAll().subscribe({ next: (data) => this.categories.set(data), error: () => {} });

    this.searchTerms
      .pipe(
        debounceTime(350), // wait until the user stops typing
        switchMap((term) => {
          this.loading.set(true);
          const request: Observable<Product[]> = term.trim()
            ? this.productService.search(term.trim())
            : this.productService.getAll();
          this.view.set(term.trim() ? 'search' : 'all');
          return request.pipe(
            catchError(() => of([] as Product[])), // keep the stream alive after an error
            finalize(() => this.loading.set(false)),
          );
        }),
        takeUntil(this.destroy$),
      )
      .subscribe((products) => this.products.set(products));
  }

  /**
   * ngOnDestroy: the searchTerms subscription would otherwise live forever after leaving
   * the page (memory leak + requests for a destroyed component). destroy$ completes it.
   */
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSearchChange(term: string): void {
    this.searchTerms.next(term);
  }

  loadAll(): void {
    this.run(this.productService.getAll(), 'all');
  }

  showLowStock(): void {
    this.run(this.productService.getLowStock(), 'low-stock');
  }

  /** GET /api/products/filter — the backend requires a category; prices are optional. */
  applyFilter(): void {
    if (this.categoryId === null) {
      this.notifications.info('Choose a category to filter by price.');
      return;
    }
    this.run(this.productService.filter(this.categoryId, this.minPrice, this.maxPrice), 'filter');
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.categoryId = null;
    this.minPrice = null;
    this.maxPrice = null;
    this.loadAll();
  }

  private run(request: Observable<Product[]>, view: ProductView): void {
    this.loading.set(true);
    this.view.set(view);
    request.pipe(finalize(() => this.loading.set(false))).subscribe({
      next: (data) => this.products.set(data),
      error: () => {},
    });
  }

  // ----- events coming from the child ProductCardComponent (@Output) -----
  onSelected(product: Product): void {
    this.router.navigate(['/products', product.id]);
  }

  onEdited(product: Product): void {
    this.router.navigate(['/products', product.id, 'edit']);
  }

  onDeleted(product: Product): void {
    this.toDelete.set(product); // opens the confirm dialog
  }

  confirmDelete(): void {
    const product = this.toDelete();
    if (!product?.id) return;
    this.deleting.set(true);
    this.productService
      .delete(product.id)
      .pipe(finalize(() => {
        this.deleting.set(false);
        this.toDelete.set(null);
      }))
      .subscribe({
        next: () => {
          this.products.update((list) => list.filter((p) => p.id !== product.id));
          this.notifications.success(`Product "${product.name}" deleted.`);
        },
        error: () => {}, // 409 if the product is used in orders or stock movements → toast, list unchanged
      });
  }
}
