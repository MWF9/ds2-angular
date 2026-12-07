import { DatePipe, NgClass } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { StockMovement } from '../../model/stock-movement';
import { NotificationService } from '../../service/notification.service';
import { StockMovementService } from '../../service/stock-movement.service';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-stock-movement-list',
  imports: [RouterLink, NgClass, DatePipe, ConfirmDialogComponent],
  templateUrl: './stock-movement-list.component.html',
})
export class StockMovementListComponent implements OnInit {
  private movementService = inject(StockMovementService);
  private notifications = inject(NotificationService);

  movements = signal<StockMovement[]>([]);
  loading = signal(false);
  loadFailed = signal(false);
  toDelete = signal<StockMovement | null>(null);
  deleting = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadFailed.set(false);
    this.movementService
      .getAll()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (data) => this.movements.set(data),
        error: () => this.loadFailed.set(true),
      });
  }

  confirmDelete(): void {
    const movement = this.toDelete();
    if (!movement?.id) return;
    this.deleting.set(true);
    this.movementService
      .delete(movement.id)
      .pipe(finalize(() => {
        this.deleting.set(false);
        this.toDelete.set(null);
      }))
      .subscribe({
        next: () => {
          this.movements.update((list) => list.filter((m) => m.id !== movement.id));
          this.notifications.success(`Movement #${movement.id} deleted and stock reverted.`);
        },
        // 409 when undoing an IN would make the stock negative → toast, list unchanged
        error: () => {},
      });
  }
}
