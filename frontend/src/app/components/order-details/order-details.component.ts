import { CurrencyPipe, DatePipe, LowerCasePipe, UpperCasePipe } from '@angular/common';
import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { CustomerOrder, FINAL_STATUSES, ORDER_STATUSES, OrderStatus } from '../../model/order';
import { NotificationService } from '../../service/notification.service';
import { OrderService } from '../../service/order.service';
import { OrderStatusLabelPipe } from '../../pipes/order-status-label.pipe';
import { OrderStatusBadgeComponent } from '../order-status-badge/order-status-badge.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';

/** /orders/:id — items, total, status change (PUT /api/orders/{id}/status) and delete. */
@Component({
  selector: 'app-order-details',
  imports: [FormsModule, RouterLink, CurrencyPipe, DatePipe, LowerCasePipe, UpperCasePipe, OrderStatusLabelPipe, OrderStatusBadgeComponent, ConfirmDialogComponent],
  templateUrl: './order-details.component.html',
})
export class OrderDetailsComponent implements OnInit {
  @Input({ required: true }) id!: string;

  private orderService = inject(OrderService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  readonly statuses = ORDER_STATUSES;
  order = signal<CustomerOrder | null>(null);
  loading = signal(false);
  updating = signal(false);
  confirming = signal(false);
  deleting = signal(false);
  newStatus: OrderStatus = 'PENDING'; // [(ngModel)] of the status select

  ngOnInit(): void {
    this.loading.set(true);
    this.orderService
      .getById(Number(this.id))
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (order) => {
          this.order.set(order);
          this.newStatus = order.status;
        },
        error: () => this.router.navigate(['/orders']), // 404 → message + back to the list
      });
  }

  /** DELIVERED and CANCELLED are final: the backend refuses any change (409). */
  isFinal(order: CustomerOrder): boolean {
    return FINAL_STATUSES.includes(order.status);
  }

  updateStatus(): void {
    const order = this.order();
    if (!order?.id || this.newStatus === order.status) return;
    this.updating.set(true);
    this.orderService
      .updateStatus(order.id, this.newStatus)
      .pipe(finalize(() => this.updating.set(false)))
      .subscribe({
        next: (updated) => {
          this.order.set(updated); // the badge's ngOnChanges recomputes its colour
          this.newStatus = updated.status;
          this.notifications.success(
            updated.status === 'CANCELLED'
              ? `Order #${updated.id} cancelled — stock restored.`
              : `Order #${updated.id} is now ${updated.status.toLowerCase()}.`,
          );
        },
        // 409 → toast; put the select back on the real status so the UI stays consistent
        error: () => (this.newStatus = order.status),
      });
  }

  delete(): void {
    this.deleting.set(true);
    this.orderService
      .delete(Number(this.id))
      .pipe(finalize(() => {
        this.deleting.set(false);
        this.confirming.set(false);
      }))
      .subscribe({
        next: () => {
          this.notifications.success('Order deleted.');
          this.router.navigate(['/orders']);
        },
        error: () => {},
      });
  }
}
