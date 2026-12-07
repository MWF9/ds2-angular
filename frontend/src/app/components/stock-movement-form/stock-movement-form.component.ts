import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Product } from '../../model/product';
import { MovementType, StockMovement, StockMovementRequest } from '../../model/stock-movement';
import { NotificationService } from '../../service/notification.service';
import { ProductService } from '../../service/product.service';
import { StockMovementService } from '../../service/stock-movement.service';
import { applyServerErrors } from '../../utils/server-errors';
import { showError, validationMessage } from '../../utils/validation-messages';

/**
 * /stock-movements/new → full form, sends a StockMovementRequest.
 * /stock-movements/:id/edit → only the reason can change (ReasonUpdateRequest), as on the backend.
 */
@Component({
  selector: 'app-stock-movement-form',
  imports: [ReactiveFormsModule, RouterLink, DatePipe],
  templateUrl: './stock-movement-form.component.html',
})
export class StockMovementFormComponent implements OnInit {
  @Input() id?: string; // route param (edit mode)
  @Input() productId?: string; // optional query param ?productId= (from the product details page)

  private movementService = inject(StockMovementService);
  private productService = inject(ProductService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  // dto.StockMovementRequest: productId @NotNull, type @NotNull, quantity @Min(1); reason optional on create
  form = inject(FormBuilder).group({
    productId: [null as number | null, [Validators.required]],
    type: ['IN' as MovementType, [Validators.required]],
    quantity: [1 as number | null, [Validators.required, Validators.min(1)]],
    reason: ['', [Validators.maxLength(255)]],
  });

  products = signal<Product[]>([]);
  movement = signal<StockMovement | null>(null); // the edited movement (read-only info)
  loading = signal(false);
  saving = signal(false);
  serverError = signal<string | null>(null);

  showError = (field: string) => showError(this.form.get(field));
  message = (field: string, label: string) => validationMessage(this.form.get(field), label);

  get isEdit(): boolean {
    return !!this.id;
  }

  ngOnInit(): void {
    this.loading.set(true);
    if (this.isEdit) {
      // Edit = reason only: the other controls are disabled and the reason becomes required (@NotBlank)
      this.form.controls.productId.disable();
      this.form.controls.type.disable();
      this.form.controls.quantity.disable();
      this.form.controls.reason.addValidators(Validators.required);
      this.movementService
        .getById(Number(this.id))
        .pipe(finalize(() => this.loading.set(false)))
        .subscribe({
          next: (m) => {
            this.movement.set(m);
            this.form.controls.reason.setValue(m.reason ?? '');
          },
          error: () => this.router.navigate(['/stock-movements']),
        });
    } else {
      this.productService
        .getAll()
        .pipe(finalize(() => this.loading.set(false)))
        .subscribe({
          next: (products) => {
            this.products.set(products);
            if (this.productId) this.form.controls.productId.setValue(Number(this.productId));
          },
          error: () => this.serverError.set('Products could not be loaded.'),
        });
    }
  }

  selectedProduct(): Product | undefined {
    return this.products().find((p) => p.id === this.form.controls.productId.value);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.serverError.set(null);
    const v = this.form.getRawValue();
    const call = this.isEdit
      ? this.movementService.updateReason(Number(this.id), (v.reason ?? '').trim())
      : this.movementService.create({
          productId: Number(v.productId),
          type: v.type!,
          quantity: Number(v.quantity),
          reason: v.reason?.trim() || null,
        } satisfies StockMovementRequest);

    call.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.notifications.success(this.isEdit ? 'Reason updated.' : 'Stock movement recorded, stock updated.');
        this.router.navigate(['/stock-movements']);
      },
      // 409 → "Not enough stock" for an OUT movement bigger than the stock
      error: (err: HttpErrorResponse) => this.serverError.set(applyServerErrors(this.form, err)),
    });
  }
}
