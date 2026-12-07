import { AsyncPipe, NgIf, TitleCasePipe } from '@angular/common';
import { Component, Input, OnChanges, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Customer } from '../../model/customer';
import { CustomerService } from '../../service/customer.service';
import { NotificationService } from '../../service/notification.service';
import { CustomerFormComponent } from '../customer-form/customer-form.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';

/** Table of customers; hosts CustomerFormComponent as a modal for add/edit. */
@Component({
  selector: 'app-customer-list',
  imports: [AsyncPipe, NgIf, RouterLink, TitleCasePipe, CustomerFormComponent, ConfirmDialogComponent],
  templateUrl: './customer-list.component.html',
})
export class CustomerListComponent implements OnInit, OnChanges {
  @Input() id?: string; // /customers/:id/edit
  @Input() formMode?: 'new' | 'edit';

  private customerService = inject(CustomerService);
  private notifications = inject(NotificationService);
  protected router = inject(Router);

  customers$ = this.customerService.customers$;
  loading$ = this.customerService.loading$;

  showModal = false;
  selectedId: number | null = null;
  toDelete = signal<Customer | null>(null);
  deleting = signal(false);

  ngOnInit(): void {
    this.customerService.loadAll();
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
    if (this.formMode) this.router.navigate(['/customers']);
  }

  confirmDelete(): void {
    const customer = this.toDelete();
    if (!customer?.id) return;
    this.deleting.set(true);
    this.customerService
      .delete(customer.id)
      .pipe(finalize(() => {
        this.deleting.set(false);
        this.toDelete.set(null);
      }))
      .subscribe({
        next: () => this.notifications.success(`Customer ${customer.firstName} ${customer.lastName} deleted.`),
        error: () => {}, // 409 when the customer has orders → toast, list unchanged
      });
  }
}
