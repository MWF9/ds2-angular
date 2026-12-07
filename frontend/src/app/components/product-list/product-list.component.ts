import { AsyncPipe, NgClass, NgIf } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, Subject, catchError, debounceTime, finalize, of, switchMap, takeUntil } from 'rxjs';
import { Category } from '../../model/category';
import { Product } from '../../model/product';
import { CategoryService } from '../../service/category.service';
import { NotificationService } from '../../service/notification.service';
import { ProductService } from '../../service/product.service';
import { ProductCardComponent } from '../product-card/product-card.component';
import { ProductFormComponent } from '../product-form/product-form.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';

type ProductView = 'all' | 'search' | 'filter' | 'low-stock';

/**
 * Parent of two children:
 *  - ProductCardComponent: [product] in, (selected)/(edited)/(deleted) out.
 *  - ProductFormComponent (modal): [id] in, (saved)/(closed) out.
 */
@Component({
  selector: 'app-product-list',
  imports: [AsyncPipe, NgClass, NgIf, FormsModule, ProductCardComponent, ProductFormComponent, ConfirmDialogComponent],
  templateUrl: './product-list.component.html',
})
export class ProductListComponent implements OnInit, OnChanges, OnDestroy {
  @Input() id?: string; // /products/:id/edit
  @Input() formMode?: 'new' | 'edit';

  private productService = inject(ProductService);
  private categoryService = inject(CategoryService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  products$ = this.productService.products$; // full list (view 'all')
  categories$ = this.categoryService.categories$;
  results = signal<Product[] | null>(null); // search / filter / low-stock results (null = full list)
  searching = signal(false);
  view = signal<ProductView>('all');

  showModal = false;
  selectedId: number | null = null;
  toDelete = signal<Product | null>(null);
  deleting = signal(false);

  // Two-way binding [(ngModel)] targets
  searchTerm = '';
  categoryId: number | null = null;
  minPrice: number | null = null;
  maxPrice: number | null = null;

  /** Every key stroke in the search box is pushed here, then debounced. */
  private searchTerms = new Subject<string>();
  /** Emits once in ngOnDestroy to stop the search subscription. */
  private destroy$ = new Subject<void>();
  /** Last search/filter request, re-run after a save or a delete. */
  private lastQuery: (() => Observable<Product[]>) | null = null;

  /** ngOnInit: load products + categories and start listening to the search box. */
  ngOnInit(): void {
    this.productService.loadAll();
    this.categoryService.loadAll();

    this.searchTerms
      .pipe(
        debounceTime(350), // wait until the user stops typing
        switchMap((term) => {
          const name = term.trim();
          if (!name) {
            this.showAll();
            return of(null);
          }
          this.searching.set(true);
          this.view.set('search');
          this.lastQuery = () => this.productService.search(name);
          return this.lastQuery().pipe(
            catchError(() => of([] as Product[])), // keep the stream alive after an error
            finalize(() => this.searching.set(false)),
          );
        }),
        takeUntil(this.destroy$),
      )
      .subscribe((products) => {
        if (products) this.results.set(products);
      });
  }

  /** ngOnChanges: /products/new or /products/:id/edit opens the form modal over the list. */
  ngOnChanges(): void {
    if (this.formMode === 'new') this.openModal(null);
    if (this.formMode === 'edit' && this.id) this.openModal(Number(this.id));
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

  showAll(): void {
    this.lastQuery = null;
    this.results.set(null);
    this.view.set('all');
  }

  showLowStock(): void {
    this.run(() => this.productService.getLowStock(), 'low-stock');
  }

  /** GET /api/products/filter — the backend requires a category; prices are optional. */
  applyFilter(): void {
    if (this.categoryId === null) {
      this.notifications.info('Choose a category to filter by price.');
      return;
    }
    const [categoryId, min, max] = [this.categoryId, this.minPrice, this.maxPrice];
    this.run(() => this.productService.filter(categoryId, min, max), 'filter');
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.categoryId = null;
    this.minPrice = null;
    this.maxPrice = null;
    this.showAll();
  }

  private run(query: () => Observable<Product[]>, view: ProductView): void {
    this.lastQuery = query;
    this.view.set(view);
    this.searching.set(true);
    query()
      .pipe(finalize(() => this.searching.set(false)))
      .subscribe({ next: (data) => this.results.set(data), error: () => {} });
  }

  /** After a save/delete the service reloads products$; also refresh the current search/filter. */
  private refreshResults(): void {
    if (this.lastQuery) this.run(this.lastQuery, this.view());
  }

  // ----- modal (ProductFormComponent) -----
  openModal(id: number | null): void {
    this.selectedId = id;
    this.showModal = true;
  }

  closeModal(saved = false): void {
    this.showModal = false;
    if (saved) this.refreshResults();
    if (this.formMode) this.router.navigate(['/products']);
  }

  // ----- events coming from the child ProductCardComponent (@Output) -----
  onSelected(product: Product): void {
    this.router.navigate(['/products', product.id]);
  }

  onEdited(product: Product): void {
    this.openModal(product.id!);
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
          this.notifications.success(`Product "${product.name}" deleted.`);
          this.refreshResults();
        },
        error: () => {}, // 409 if the product is used in orders or stock movements → toast, list unchanged
      });
  }
}
