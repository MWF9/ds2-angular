import { NgFor } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Product, ProductRequest } from '../../model/product';
import { CategoryService } from '../../service/category.service';
import { NotificationService } from '../../service/notification.service';
import { ProductService } from '../../service/product.service';
import { SupplierService } from '../../service/supplier.service';
import { applyServerErrors } from '../../utils/server-errors';
import { showError, validationMessage } from '../../utils/validation-messages';

/**
 * Modal form (child of ProductListComponent / ProductDetailsComponent).
 * Unlike the instructor's user form, it does NOT send the entity with nested objects:
 * our backend expects a ProductRequest with categoryId + supplierIds.
 */
@Component({
  selector: 'app-product-form',
  imports: [ReactiveFormsModule, NgFor],
  templateUrl: './product-form.component.html',
})
export class ProductFormComponent implements OnInit, OnChanges {
  @Input() id: number | null = null;
  @Output() saved = new EventEmitter<Product>();
  @Output() closed = new EventEmitter<void>();

  private productService = inject(ProductService);
  private categoryService = inject(CategoryService);
  private supplierService = inject(SupplierService);
  private notifications = inject(NotificationService);

  // Options of the selects, kept up to date by the services' BehaviorSubjects
  categories = toSignal(this.categoryService.categories$, { initialValue: [] });
  suppliers = toSignal(this.supplierService.suppliers$, { initialValue: [] });

  // Mirrors dto.ProductRequest: name/sku @NotBlank, price @Positive, stock/reorder @Min(0), categoryId @NotNull
  private defaults = { name: '', sku: '', price: null, stockQuantity: 0, reorderLevel: 5, categoryId: null, supplierIds: [] };
  form = inject(FormBuilder).group({
    name: ['', [Validators.required]],
    sku: ['', [Validators.required, Validators.maxLength(50)]], // column length = 50
    price: [null as number | null, [Validators.required, Validators.min(0.01)]],
    stockQuantity: [0 as number | null, [Validators.required, Validators.min(0)]],
    reorderLevel: [5 as number | null, [Validators.required, Validators.min(0)]],
    categoryId: [null as number | null, [Validators.required]],
    supplierIds: [[] as number[]],
  });

  loading = signal(false);
  saving = signal(false);
  serverError = signal<string | null>(null);

  showError = (field: string) => showError(this.form.get(field));
  message = (field: string, label: string) => validationMessage(this.form.get(field), label);

  /** ngOnInit: load the select options once. */
  ngOnInit(): void {
    this.categoryService.loadAll();
    this.supplierService.loadAll();
  }

  /** ngOnChanges: the same form instance must react when the parent passes a different item. */
  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['id']) return;
    this.serverError.set(null);
    if (this.id === null) {
      this.form.reset(this.defaults);
      return;
    }
    this.loading.set(true);
    this.productService
      .getById(this.id)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        // the entity has nested objects → convert them back to the ids the form uses
        next: (p) =>
          this.form.patchValue({
            name: p.name,
            sku: p.sku,
            price: p.price,
            stockQuantity: p.stockQuantity,
            reorderLevel: p.reorderLevel,
            categoryId: p.category.id ?? null,
            supplierIds: p.suppliers.flatMap((s) => (s.id !== undefined ? [s.id] : [])),
          }),
        error: () => this.closed.emit(),
      });
  }

  isSupplierChecked(supplierId: number): boolean {
    return (this.form.controls.supplierIds.value ?? []).includes(supplierId);
  }

  /** Event binding on each checkbox: add or remove the id from the supplierIds control. */
  toggleSupplier(supplierId: number, checked: boolean): void {
    const current = this.form.controls.supplierIds.value ?? [];
    this.form.controls.supplierIds.setValue(checked ? [...current, supplierId] : current.filter((id) => id !== supplierId));
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.serverError.set(null);
    const v = this.form.getRawValue();
    const request: ProductRequest = {
      name: v.name!.trim(),
      sku: v.sku!.trim(),
      price: Number(v.price),
      stockQuantity: Number(v.stockQuantity),
      reorderLevel: Number(v.reorderLevel),
      categoryId: Number(v.categoryId),
      supplierIds: v.supplierIds ?? [],
    };
    const call = this.id !== null ? this.productService.update(this.id, request) : this.productService.create(request);

    call.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (saved) => {
        this.notifications.success(`Product "${saved.name}" ${this.id !== null ? 'updated' : 'created'}.`);
        this.saved.emit(saved);
      },
      // 400 → field messages, 409 → duplicate SKU message in the modal
      error: (err: HttpErrorResponse) => this.serverError.set(applyServerErrors(this.form, err)),
    });
  }

  cancel(): void {
    this.closed.emit();
  }
}
