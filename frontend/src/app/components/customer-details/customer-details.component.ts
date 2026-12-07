import { CurrencyPipe, DatePipe, TitleCasePipe } from '@angular/common';
import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Customer } from '../../model/customer';
import { CustomerOrder } from '../../model/order';
import { CustomerService } from '../../service/customer.service';
import { NotificationService } from '../../service/notification.service';
import { CustomerFormComponent } from '../customer-form/customer-form.component';
import { OrderStatusBadgeComponent } from '../order-status-badge/order-status-badge.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';

/** /customers/:id — customer info + their orders (GET /api/customers/{id}/orders). */
@Component({
  selector: 'app-customer-details',
  imports: [RouterLink, CurrencyPipe, DatePipe, TitleCasePipe, CustomerFormComponent, OrderStatusBadgeComponent, ConfirmDialogComponent],
  templateUrl: './customer-details.component.html',
})
export class CustomerDetailsComponent implements OnInit {
  @Input({ required: true }) id!: string; // route param :id

  private customerService = inject(CustomerService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  customer = signal<Customer | null>(null);
  orders = signal<CustomerOrder[]>([]);
  loading = signal(false);
  editing = signal(false); // shows the CustomerFormComponent modal
  confirming = signal(false);
  deleting = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.customerService
      .getById(Number(this.id))
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (customer) => {
          this.customer.set(customer);
          this.customerService.getOrders(Number(this.id)).subscribe({
            next: (orders) => this.orders.set(orders),
            error: () => this.orders.set([]),
          });
        },
        // 404 → "Customer with id X not found" (interceptor) and back to the list
        error: () => this.router.navigate(['/customers']),
      });
  }

  onSaved(): void {
    this.editing.set(false);
    this.load();
  }

  totalSpent(): number {
    return this.orders()
      .filter((o) => o.status !== 'CANCELLED')
      .reduce((sum, o) => sum + o.totalAmount, 0);
  }

  delete(): void {
    this.deleting.set(true);
    this.customerService
      .delete(Number(this.id))
      .pipe(finalize(() => {
        this.deleting.set(false);
        this.confirming.set(false);
      }))
      .subscribe({
        next: () => {
          this.notifications.success('Customer deleted.');
          this.router.navigate(['/customers']);
        },
        error: () => {},
      });
  }
}
