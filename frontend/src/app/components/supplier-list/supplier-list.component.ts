import { AsyncPipe, LowerCasePipe, NgIf } from '@angular/common';
import { Component, Input, OnChanges, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { Supplier } from '../../model/supplier';
import { NotificationService } from '../../service/notification.service';
import { SupplierService } from '../../service/supplier.service';
import { SupplierFormComponent } from '../supplier-form/supplier-form.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';

/** Table of suppliers; hosts SupplierFormComponent as a modal for add/edit. */
@Component({
  selector: 'app-supplier-list',
  imports: [AsyncPipe, NgIf, LowerCasePipe, SupplierFormComponent, ConfirmDialogComponent],
  templateUrl: './supplier-list.component.html',
})
export class SupplierListComponent implements OnInit, OnChanges {
  @Input() id?: string; // /suppliers/:id/edit
  @Input() formMode?: 'new' | 'edit'; // route data

  private supplierService = inject(SupplierService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  suppliers$ = this.supplierService.suppliers$;
  loading$ = this.supplierService.loading$;

  showModal = false;
  selectedId: number | null = null;
  toDelete = signal<Supplier | null>(null);
  deleting = signal(false);

  ngOnInit(): void {
    this.supplierService.loadAll();
  }

  ngOnChanges(): void {
    if (this.formMode === 'new') this.openModal(null);
    if (this.formMode === 'edit' && this.id) this.openModal(Number(this.id));
  }

  openModal(id: number | null): void {
    this.selectedId = id;
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    if (this.formMode) this.router.navigate(['/suppliers']);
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
        next: () => this.notifications.success(`Supplier "${supplier.name}" deleted.`),
        error: () => {}, // message shown by the interceptor, list unchanged
      });
  }
}
