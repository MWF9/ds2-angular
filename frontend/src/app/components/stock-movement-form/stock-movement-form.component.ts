import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Product } from '../../model/product';
import { MovementType, StockMovement, StockMovementRequest } from '../../model/stock-movement';
import { NotificationService } from '../../service/notification.service';
import { ProductService } from '../../service/product.service';
import { StockMovementService } from '../../service/stock-movement.service';
import { applyServerErrors } from '../../utils/server-errors';
import { showError, validationMessage } from '../../utils/validation-messages';

/**
 * Modal form, child of StockMovementListComponent.
 *  - id = null → full form, sends a StockMovementRequest.
 *  - id set    → only the reason can change (ReasonUpdateRequest), like on the backend.
 */
@Component({
  selector: 'app-stock-movement-form',
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './stock-movement-form.component.html',
})
export class StockMovementFormComponent implements OnInit, OnChanges {
  @Input() id: number | null = null;
  @Input() productId: number | null = null; // optional preselected product
  @Output() saved = new EventEmitter<StockMovement>();
  @Output() closed = new EventEmitter<void>();

  private movementService = inject(StockMovementService);
  private productService = inject(ProductService);
  private notifications = inject(NotificationService);

  products = toSignal(this.productService.products$, { initialValue: [] });

  // dto.StockMovementRequest: productId @NotNull, type @NotNull, quantity @Min(1); reason optional on create
  form = inject(FormBuilder).group({
    productId: [null as number | null, [Validators.required]],
    type: ['IN' as MovementType, [Validators.required]],
    quantity: [1 as number | null, [Validators.required, Validators.min(1)]],
    reason: ['', [Validators.maxLength(255)]],
  });

  movement = signal<StockMovement | null>(null); // the edited movement (read-only info)
  loading = signal(false);
  saving = signal(false);
  serverError = signal<string | null>(null);

  showError = (field: string) => showError(this.form.get(field));
  message = (field: string, label: string) => validationMessage(this.form.get(field), label);

  ngOnInit(): void {
    this.productService.loadAll();
  }

  /** ngOnChanges: the same form instance must react when the parent passes a different item. */
  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['id'] && !changes['productId']) return;
    this.serverError.set(null);
    const reason = this.form.controls.reason;
    const createOnly = [this.form.controls.productId, this.form.controls.type, this.form.controls.quantity];

    if (this.id === null) {
      // Add: every field editable, reason optional
      createOnly.forEach((c) => c.enable());
      reason.removeValidators(Validators.required);
      this.movement.set(null);
      this.form.reset({ productId: this.productId, type: 'IN', quantity: 1, reason: '' });
      return;
    }

    // Edit = reason only: the other controls are disabled and the reason becomes required (@NotBlank)
    createOnly.forEach((c) => c.disable());
    reason.addValidators(Validators.required);
    reason.updateValueAndValidity();
    this.loading.set(true);
    this.movementService
      .getById(this.id)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (m) => {
          this.movement.set(m);
          reason.setValue(m.reason ?? '');
        },
        error: () => this.closed.emit(),
      });
  }

  selectedProduct(): Product | undefined {
    return this.products().find((p) => p.id === this.form.controls.productId.value);
  }

  exceedsStock(): boolean {
    const product = this.selectedProduct();
    return this.form.controls.type.value === 'OUT' && !!product && (this.form.controls.quantity.value ?? 0) > product.stockQuantity;
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.serverError.set(null);
    const v = this.form.getRawValue();
    const call =
      this.id !== null
        ? this.movementService.updateReason(this.id, (v.reason ?? '').trim())
        : this.movementService.create({
            productId: Number(v.productId),
            type: v.type!,
            quantity: Number(v.quantity),
            reason: v.reason?.trim() || null,
          } satisfies StockMovementRequest);

    call.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (saved) => {
        this.productService.loadAll(); // the product stock changed
        this.notifications.success(this.id !== null ? 'Reason updated.' : 'Stock movement recorded, stock updated.');
        this.saved.emit(saved);
      },
      // 409 → "Not enough stock" for an OUT movement bigger than the stock
      error: (err: HttpErrorResponse) => this.serverError.set(applyServerErrors(this.form, err)),
    });
  }

  cancel(): void {
    this.closed.emit();
  }
}
