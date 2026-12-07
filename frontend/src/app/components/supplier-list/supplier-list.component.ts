import { LowerCasePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Supplier } from '../../model/supplier';
import { NotificationService } from '../../service/notification.service';
import { SupplierService } from '../../service/supplier.service';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-supplier-list',
  imports: [RouterLink, LowerCasePipe, ConfirmDialogComponent],
  templateUrl: './supplier-list.component.html',
})
export class SupplierListComponent implements OnInit {
  private supplierService = inject(SupplierService);
  private notifications = inject(NotificationService);

  suppliers = signal<Supplier[]>([]);
  loading = signal(false);
  loadFailed = signal(false);
  toDelete = signal<Supplier | null>(null);
  deleting = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadFailed.set(false);
    this.supplierService
      .getAll()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (data) => this.suppliers.set(data),
        error: () => this.loadFailed.set(true),
      });
  }

  confirmDelete(): void {
    const supplier = this.toDelete();
    if (!supplier?.id) return;
    this.deleting.set(true);
    this.supplierService
      .delete(supplier.id)
      .pipe(finalize(() => {
        this.deleting.set(false);
        this.toDelete.set(null);
      }))
      .subscribe({
        next: () => {
          this.suppliers.update((list) => list.filter((s) => s.id !== supplier.id));
          this.notifications.success(`Supplier "${supplier.name}" deleted.`);
        },
        error: () => {}, // message shown by the interceptor, list unchanged
      });
  }
}
