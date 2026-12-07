import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Customer } from '../../model/customer';
import { CustomerService } from '../../service/customer.service';
import { NotificationService } from '../../service/notification.service';
import { applyServerErrors } from '../../utils/server-errors';
import { showError, validationMessage } from '../../utils/validation-messages';

/** Modal form used by CustomerListComponent and CustomerDetailsComponent. */
@Component({
  selector: 'app-customer-form',
  imports: [ReactiveFormsModule],
  templateUrl: './customer-form.component.html',
})
export class CustomerFormComponent implements OnChanges {
  @Input() id: number | null = null;
  @Output() saved = new EventEmitter<Customer>();
  @Output() closed = new EventEmitter<void>();

  private customerService = inject(CustomerService);
  private notifications = inject(NotificationService);

  // Backend: firstName/lastName @NotBlank, email @NotBlank @Email (unique), phone @Size(max=30)
  form = inject(FormBuilder).nonNullable.group({
    firstName: ['', [Validators.required]],
    lastName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.maxLength(30)]],
    city: [''],
  });

  loading = signal(false);
  saving = signal(false);
  serverError = signal<string | null>(null);

  showError = (field: string) => showError(this.form.get(field));
  message = (field: string, label: string) => validationMessage(this.form.get(field), label);

  /** ngOnChanges: the same form instance must react when the parent passes a different item. */
  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['id']) return;
    this.serverError.set(null);
    if (this.id === null) {
      this.form.reset();
      return;
    }
    this.loading.set(true);
    this.customerService
      .getById(this.id)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (c) =>
          this.form.patchValue({ firstName: c.firstName, lastName: c.lastName, email: c.email, phone: c.phone ?? '', city: c.city ?? '' }),
        error: () => this.closed.emit(),
      });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.serverError.set(null);
    const v = this.form.getRawValue();
    const customer: Customer = {
      firstName: v.firstName.trim(),
      lastName: v.lastName.trim(),
      email: v.email.trim(),
      phone: v.phone.trim() || null,
      city: v.city.trim() || null,
    };
    const request = this.id !== null ? this.customerService.update(this.id, customer) : this.customerService.create(customer);

    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (saved) => {
        this.notifications.success(`Customer ${saved.firstName} ${saved.lastName} ${this.id !== null ? 'updated' : 'created'}.`);
        this.saved.emit(saved);
      },
      // 409 → duplicate email shown in the modal
      error: (err: HttpErrorResponse) => this.serverError.set(applyServerErrors(this.form, err)),
    });
  }

  cancel(): void {
    this.closed.emit();
  }
}
