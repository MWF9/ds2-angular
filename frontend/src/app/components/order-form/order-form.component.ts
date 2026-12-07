import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DoCheck, EventEmitter, OnInit, Output, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { CustomerOrder, OrderRequest } from '../../model/order';
import { Product } from '../../model/product';
import { CustomerService } from '../../service/customer.service';
import { NotificationService } from '../../service/notification.service';
import { OrderService } from '../../service/order.service';
import { ProductService } from '../../service/product.service';
import { applyServerErrors } from '../../utils/server-errors';
import { showError, validationMessage } from '../../utils/validation-messages';

/**
 * Modal opened by OrderListComponent. Builds an OrderRequest
 * { customerId, items: [{ productId, quantity }] } — ids only, as the backend expects.
 * The lines are a FormArray. The backend has no "edit order": only create here.
 */
@Component({
  selector: 'app-order-form',
  imports: [ReactiveFormsModule, CurrencyPipe],
  templateUrl: './order-form.component.html',
})
export class OrderFormComponent implements OnInit, DoCheck {
  @Output() saved = new EventEmitter<CustomerOrder>();
  @Output() closed = new EventEmitter<void>();

  private fb = inject(FormBuilder);
  private orderService = inject(OrderService);
  private customerService = inject(CustomerService);
  private productService = inject(ProductService);
  private notifications = inject(NotificationService);

  customers = toSignal(this.customerService.customers$, { initialValue: [] });
  products = toSignal(this.productService.products$, { initialValue: [] });

  // dto.OrderRequest: customerId @NotNull, items @NotEmpty; dto.OrderItemRequest: quantity @Min(1)
  form = this.fb.group({
    customerId: [null as number | null, [Validators.required]],
    items: this.fb.array<FormGroup>([], [Validators.required, Validators.minLength(1)]),
  });

  saving = signal(false);
  serverError = signal<string | null>(null);
  estimatedTotal = 0;

  showError = (path: string) => showError(this.form.get(path));
  message = (path: string, label: string) => validationMessage(this.form.get(path), label);

  get items(): FormArray<FormGroup> {
    return this.form.controls.items;
  }

  ngOnInit(): void {
    this.customerService.loadAll();
    this.productService.loadAll();
    this.addItem(); // start with one empty line
  }

  /**
   * ngDoCheck: the lines of the FormArray change without any @Input changing, so
   * ngOnChanges cannot see them. ngDoCheck runs on every change-detection pass of this
   * component and recomputes the estimated total (a cheap loop over a few lines).
   */
  ngDoCheck(): void {
    this.estimatedTotal = this.items.controls.reduce((sum, line) => sum + this.lineTotal(line), 0);
  }

  addItem(): void {
    this.items.push(
      this.fb.group({
        productId: [null as number | null, [Validators.required]],
        quantity: [1, [Validators.required, Validators.min(1)]],
      }),
    );
  }

  removeItem(index: number): void {
    this.items.removeAt(index);
  }

  productOf(line: FormGroup): Product | undefined {
    const id = line.value.productId as number | null;
    return this.products().find((p) => p.id === id);
  }

  lineTotal(line: FormGroup): number {
    const product = this.productOf(line);
    return product ? product.price * (Number(line.value.quantity) || 0) : 0;
  }

  /** Shown as a warning only: the backend is the one that refuses with 409. */
  exceedsStock(line: FormGroup): boolean {
    const product = this.productOf(line);
    return !!product && Number(line.value.quantity) > product.stockQuantity;
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.serverError.set(null);
    const request: OrderRequest = {
      customerId: Number(this.form.controls.customerId.value),
      items: this.items.controls.map((line) => ({
        productId: Number(line.value.productId),
        quantity: Number(line.value.quantity),
      })),
    };

    this.orderService
      .create(request)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (order) => {
          this.productService.loadAll(); // stock changed
          this.notifications.success(`Order #${order.id} created. Stock updated.`);
          this.saved.emit(order);
        },
        // 409 "Not enough stock for ..." → alert; the lines stay as typed so the user can fix them
        error: (err: HttpErrorResponse) => this.serverError.set(applyServerErrors(this.form, err)),
      });
  }

  cancel(): void {
    this.closed.emit();
  }
}
