import { HttpErrorResponse } from '@angular/common/http';
import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { Category } from '../../model/category';
import { ProductRequest } from '../../model/product';
import { Supplier } from '../../model/supplier';
import { CategoryService } from '../../service/category.service';
import { NotificationService } from '../../service/notification.service';
import { ProductService } from '../../service/product.service';
import { SupplierService } from '../../service/supplier.service';
import { applyServerErrors } from '../../utils/server-errors';
import { showError, validationMessage } from '../../utils/validation-messages';

/**
 * Add / edit a product. The form sends a ProductRequest (categoryId + supplierIds),
 * not the Product entity, exactly like the backend expects.
 */
@Component({
  selector: 'app-product-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './product-form.component.html',
})
export class ProductFormComponent implements OnInit {
  @Input() id?: string;

  private productService = inject(ProductService);
  private categoryService = inject(CategoryService);
  private supplierService = inject(SupplierService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  // Mirrors dto.ProductRequest: name/sku @NotBlank, price @Positive, stock/reorder @Min(0), categoryId @NotNull
  form = inject(FormBuilder).group({
    name: ['', [Validators.required]],
    sku: ['', [Validators.required, Validators.maxLength(50)]], // column length = 50
    price: [null as number | null, [Validators.required, Validators.min(0.01)]],
    stockQuantity: [0 as number | null, [Validators.required, Validators.min(0)]],
    reorderLevel: [5 as number | null, [Validators.required, Validators.min(0)]],
    categoryId: [null as number | null, [Validators.required]],
    supplierIds: [[] as number[]],
  });

  categories = signal<Category[]>([]);
  suppliers = signal<Supplier[]>([]);
  loading = signal(false);
  saving = signal(false);
  serverError = signal<string | null>(null);

  showError = (field: string) => showError(this.form.get(field));
  message = (field: string, label: string) => validationMessage(this.form.get(field), label);

  get isEdit(): boolean {
    return !!this.id;
  }

  /** ngOnInit: load the select options (and the product in edit mode) in parallel. */
  ngOnInit(): void {
    this.loading.set(true);
    forkJoin({
      categories: this.categoryService.getAll(),
      suppliers: this.supplierService.getAll(),
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: ({ categories, suppliers }) => {
          this.categories.set(categories);
          this.suppliers.set(suppliers);
        },
        error: () => this.serverError.set('Categories and suppliers could not be loaded.'),
      });

    if (this.id) {
      this.productService.getById(Number(this.id)).subscribe({
        // the entity has nested objects → convert them back to the ids the form uses
        next: (p) =>
          this.form.patchValue({
            name: p.name,
            sku: p.sku,
            price: p.price,
            stockQuantity: p.stockQuantity,
            reorderLevel: p.reorderLevel,
            categoryId: p.category.id ?? null,
            supplierIds: p.suppliers.map((s) => s.id!).filter((id) => id !== undefined),
          }),
        error: () => this.router.navigate(['/products']),
      });
    }
  }

  isSupplierChecked(supplierId: number): boolean {
    return (this.form.controls.supplierIds.value ?? []).includes(supplierId);
  }

  /** Event binding on each checkbox: add or remove the id from the supplierIds control. */
  toggleSupplier(supplierId: number, checked: boolean): void {
    const current = this.form.controls.supplierIds.value ?? [];
    this.form.controls.supplierIds.setValue(
      checked ? [...current, supplierId] : current.filter((id) => id !== supplierId),
    );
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
    const call = this.isEdit
      ? this.productService.update(Number(this.id), request)
      : this.productService.create(request);

    call.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (saved) => {
        this.notifications.success(`Product "${saved.name}" ${this.isEdit ? 'updated' : 'created'}.`);
        this.router.navigate(['/products', saved.id]);
      },
      // 400 → field messages, 409 → duplicate SKU message above the form
      error: (err: HttpErrorResponse) => this.serverError.set(applyServerErrors(this.form, err)),
    });
  }
}
