import { AsyncPipe, DatePipe, NgClass, NgIf } from '@angular/common';
import { Component, Input, OnChanges, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { StockMovement } from '../../model/stock-movement';
import { NotificationService } from '../../service/notification.service';
import { ProductService } from '../../service/product.service';
import { StockMovementService } from '../../service/stock-movement.service';
import { StockMovementFormComponent } from '../stock-movement-form/stock-movement-form.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';

/** Stock movements table; hosts StockMovementFormComponent (create, or edit the reason) as a modal. */
@Component({
  selector: 'app-stock-movement-list',
  imports: [AsyncPipe, NgIf, NgClass, RouterLink, DatePipe, StockMovementFormComponent, ConfirmDialogComponent],
  templateUrl: './stock-movement-list.component.html',
})
export class StockMovementListComponent implements OnInit, OnChanges {
  @Input() id?: string; // /stock-movements/:id/edit
  @Input() productId?: string; // ?productId= (link from the product details page)
  @Input() formMode?: 'new' | 'edit';

  private movementService = inject(StockMovementService);
  private productService = inject(ProductService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  movements$ = this.movementService.movements$;
  loading$ = this.movementService.loading$;

  showModal = false;
  selectedId: number | null = null;
  presetProductId: number | null = null;
  toDelete = signal<StockMovement | null>(null);
  deleting = signal(false);

  ngOnInit(): void {
    this.movementService.loadAll();
  }

  ngOnChanges(): void {
    this.presetProductId = this.productId ? Number(this.productId) : null;
    if (this.formMode === 'new') this.openModal(null);
    if (this.formMode === 'edit' && this.id) this.openModal(Number(this.id));
  }

  openModal(id: number | null): void {
    this.selectedId = id;
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    if (this.formMode) this.router.navigate(['/stock-movements']);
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
          this.productService.loadAll(); // the product stock changed
          this.notifications.success(`Movement #${movement.id} deleted and stock reverted.`);
        },
        // 409 when undoing an IN would make the stock negative → toast, list unchanged
        error: () => {},
      });
  }
}
