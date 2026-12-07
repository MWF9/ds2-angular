import { TitleCasePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Customer } from '../../model/customer';
import { CustomerService } from '../../service/customer.service';
import { NotificationService } from '../../service/notification.service';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-customer-list',
  imports: [RouterLink, TitleCasePipe, ConfirmDialogComponent],
  templateUrl: './customer-list.component.html',
})
export class CustomerListComponent implements OnInit {
  private customerService = inject(CustomerService);
  private notifications = inject(NotificationService);
  protected router = inject(Router);

  customers = signal<Customer[]>([]);
  loading = signal(false);
  loadFailed = signal(false);
  toDelete = signal<Customer | null>(null);
  deleting = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadFailed.set(false);
    this.customerService
      .getAll()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (data) => this.customers.set(data),
        error: () => this.loadFailed.set(true),
      });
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
        next: () => {
          this.customers.update((list) => list.filter((c) => c.id !== customer.id));
          this.notifications.success(`Customer ${customer.firstName} ${customer.lastName} deleted.`);
        },
        error: () => {}, // 409 when the customer has orders → toast, list unchanged
      });
  }
}
