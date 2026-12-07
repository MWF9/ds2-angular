import { CurrencyPipe, DatePipe, LowerCasePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { CustomerOrder, ORDER_STATUSES, OrderStatus } from '../../model/order';
import { NotificationService } from '../../service/notification.service';
import { OrderService } from '../../service/order.service';
import { OrderStatusLabelPipe } from '../../pipes/order-status-label.pipe';
import { OrderStatusBadgeComponent } from '../order-status-badge/order-status-badge.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-order-list',
  imports: [FormsModule, RouterLink, CurrencyPipe, DatePipe, LowerCasePipe, OrderStatusLabelPipe, OrderStatusBadgeComponent, ConfirmDialogComponent],
  templateUrl: './order-list.component.html',
})
export class OrderListComponent implements OnInit {
  private orderService = inject(OrderService);
  private notifications = inject(NotificationService);

  readonly statuses = ORDER_STATUSES;
  orders = signal<CustomerOrder[]>([]);
  loading = signal(false);
  loadFailed = signal(false);
  filtered = signal(false);
  toDelete = signal<CustomerOrder | null>(null);
  deleting = signal(false);

  // [(ngModel)] targets of the search form
  status: OrderStatus = 'PENDING';
  from = this.isoDay(-30); // yyyy-MM-dd, value of <input type="date">
  to = this.isoDay(0);

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.filtered.set(false);
    this.run(this.orderService.getAll());
  }

  /** GET /api/orders/search?status=&from=&to= with LocalDateTime values (yyyy-MM-ddTHH:mm:ss). */
  search(): void {
    if (!this.from || !this.to || this.from > this.to) {
      this.notifications.info('Choose a valid date range (from ≤ to).');
      return;
    }
    this.filtered.set(true);
    this.run(this.orderService.search(this.status, `${this.from}T00:00:00`, `${this.to}T23:59:59`));
  }

  private run(request: Observable<CustomerOrder[]>): void {
    this.loading.set(true);
    this.loadFailed.set(false);
    request.pipe(finalize(() => this.loading.set(false))).subscribe({
      next: (data) => this.orders.set(data),
      error: () => this.loadFailed.set(true),
    });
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
          this.orders.update((list) => list.filter((o) => o.id !== order.id));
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
