import { Pipe, PipeTransform } from '@angular/core';
import { OrderStatus } from '../model/order';

/** Custom pure pipe: 'PENDING' → 'Pending' (readable label for the Java enum value). */
@Pipe({ name: 'orderStatusLabel', pure: true })
export class OrderStatusLabelPipe implements PipeTransform {
  transform(status: OrderStatus | null | undefined): string {
    if (!status) return '';
    return status.charAt(0) + status.slice(1).toLowerCase();
  }
}
