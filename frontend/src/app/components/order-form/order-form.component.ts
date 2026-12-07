import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DoCheck, OnInit, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { Customer } from '../../model/customer';
import { OrderRequest } from '../../model/order';
import { Product } from '../../model/product';
import { CustomerService } from '../../service/customer.service';
import { NotificationService } from '../../service/notification.service';
import { OrderService } from '../../service/order.service';
import { ProductService } from '../../service/product.service';
import { applyServerErrors } from '../../utils/server-errors';
import { showError, validationMessage } from '../../utils/validation-messages';

/**
 * /orders/new — builds an OrderRequest { customerId, items: [{ productId, quantity }] }.
 * The item lines are a FormArray: the user can add or remove lines.
 * (The backend has no "edit order" endpoint: after creation only the status can change.)
 */
@Component({
  selector: 'app-order-form',
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe],
  templateUrl: './order-form.component.html',
})
export class OrderFormComponent implements OnInit, DoCheck {
  private fb = inject(FormBuilder);
  private orderService = inject(OrderService);
  private customerService = inject(CustomerService);
  private productService = inject(ProductService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  // dto.OrderRequest: customerId @NotNull, items @NotEmpty; dto.OrderItemRequest: quantity @Min(1)
  form = this.fb.group({
    customerId: [null as number | null, [Validators.required]],
    items: this.fb.array<FormGroup>([], [Validators.required, Validators.minLength(1)]),
  });

  customers = signal<Customer[]>([]);
  products = signal<Product[]>([]);
  loading = signal(false);
  saving = signal(false);
  serverError = signal<string | null>(null);
  estimatedTotal = 0;

  showError = (path: string) => showError(this.form.get(path));
  message = (path: string, label: string) => validationMessage(this.form.get(path), label);

  get items(): FormArray<FormGroup> {
    return this.form.controls.items;
  }

  ngOnInit(): void {
    this.addItem(); // start with one empty line
    this.loading.set(true);
    forkJoin({ customers: this.customerService.getAll(), products: this.productService.getAll() })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: ({ customers, products }) => {
          this.customers.set(customers);
          this.products.set(products);
        },
        error: () => this.serverError.set('Customers and products could not be loaded.'),
      });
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
    const v = this.form.getRawValue();
    const request: OrderRequest = {
      customerId: Number(v.customerId),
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
          this.notifications.success(`Order #${order.id} created. Stock updated.`);
          this.router.navigate(['/orders', order.id]);
        },
        // 409 "Not enough stock for ..." → alert; the lines stay as typed so the user can fix them
        error: (err: HttpErrorResponse) => this.serverError.set(applyServerErrors(this.form, err)),
      });
  }
}
