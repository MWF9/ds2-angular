import { NgClass, NgStyle } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { OrderStatus } from '../../model/order';
import { OrderStatusLabelPipe } from '../../pipes/order-status-label.pipe';

/** Bootstrap colour of each status. */
const BADGE_CLASSES: Record<OrderStatus, string> = {
  PENDING: 'bg-warning text-dark',
  CONFIRMED: 'bg-info text-dark',
  SHIPPED: 'bg-primary',
  DELIVERED: 'bg-success',
  CANCELLED: 'bg-danger',
};

/**
 * Coloured badge for an order status. The parent passes the status with @Input.
 * ngOnChanges: the status can change while the badge stays on screen (e.g. after
 * "Update status" on the order details page), so the CSS class is recomputed
 * every time the @Input changes instead of on every change-detection cycle.
 */
@Component({
  selector: 'app-order-status-badge',
  imports: [NgClass, NgStyle, OrderStatusLabelPipe],
  template: `
    <span class="badge" [ngClass]="cssClass" [ngStyle]="{ 'text-decoration': status === 'CANCELLED' ? 'line-through' : 'none' }">
      {{ status | orderStatusLabel }}
    </span>
  `,
})
export class OrderStatusBadgeComponent implements OnChanges {
  @Input({ required: true }) status!: OrderStatus;
  cssClass = 'bg-secondary';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['status']) {
      this.cssClass = BADGE_CLASSES[this.status] ?? 'bg-secondary';
    }
  }
}
