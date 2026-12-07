import { AsyncPipe, CurrencyPipe, DatePipe, LowerCasePipe, NgIf } from '@angular/common';
import { Component, Input, OnChanges, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { CustomerOrder, ORDER_STATUSES, OrderStatus } from '../../model/order';
import { NotificationService } from '../../service/notification.service';
import { OrderService } from '../../service/order.service';
import { OrderStatusLabelPipe } from '../../pipes/order-status-label.pipe';
import { OrderFormComponent } from '../order-form/order-form.component';
import { OrderStatusBadgeComponent } from '../order-status-badge/order-status-badge.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';

/** Orders table + search by status and dates; hosts OrderFormComponent (create) as a modal. */
@Component({
  selector: 'app-order-list',
  imports: [
    AsyncPipe, NgIf, FormsModule, RouterLink, CurrencyPipe, DatePipe, LowerCasePipe,
    OrderStatusLabelPipe, OrderFormComponent, OrderStatusBadgeComponent, ConfirmDialogComponent,
  ],
  templateUrl: './order-list.component.html',
})
export class OrderListComponent implements OnInit, OnChanges {
  @Input() formMode?: 'new'; // route data on /orders/new

  private orderService = inject(OrderService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  readonly statuses = ORDER_STATUSES;
  orders$ = this.orderService.orders$;
  loading$ = this.orderService.loading$;
  results = signal<CustomerOrder[] | null>(null); // search results (null = all orders)
  searching = signal(false);

  showModal = false;
  toDelete = signal<CustomerOrder | null>(null);
  deleting = signal(false);

  // [(ngModel)] targets of the search form
  status: OrderStatus = 'PENDING';
  from = this.isoDay(-30); // yyyy-MM-dd, value of <input type="date">
  to = this.isoDay(0);

  ngOnInit(): void {
    this.orderService.loadAll();
  }

  ngOnChanges(): void {
    if (this.formMode === 'new') this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    if (this.formMode) this.router.navigate(['/orders']);
  }

  /** The new order is shown right away on its details page. */
  onSaved(order: CustomerOrder): void {
    this.showModal = false;
    this.router.navigate(['/orders', order.id]);
  }

  /** GET /api/orders/search?status=&from=&to= with LocalDateTime values (yyyy-MM-ddTHH:mm:ss). */
  search(): void {
    if (!this.from || !this.to || this.from > this.to) {
      this.notifications.info('Choose a valid date range (from ≤ to).');
      return;
    }
    this.searching.set(true);
    this.orderService
      .search(this.status, `${this.from}T00:00:00`, `${this.to}T23:59:59`)
      .pipe(finalize(() => this.searching.set(false)))
      .subscribe({ next: (data) => this.results.set(data), error: () => {} });
  }

  showAll(): void {
    this.results.set(null);
  }

  confirmDelete(): void {
    const order = this.toDelete();
    if (!order?.id) return;
    this.deleting.set(true);
    this.orderService
      .delete(order.id)
      .pipe(finalize(() => {
        this.deleting.set(false);
        this.toDelete.set(null);
      }))
      .subscribe({
        next: () => {
          this.results.update((list) => list?.filter((o) => o.id !== order.id) ?? null);
          this.notifications.success(`Order #${order.id} deleted. Stock was restored for active orders.`);
        },
        error: () => {},
      });
  }

  private isoDay(offsetDays: number): string {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
}
