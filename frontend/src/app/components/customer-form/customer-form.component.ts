import { HttpErrorResponse } from '@angular/common/http';
import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Customer } from '../../model/customer';
import { CustomerService } from '../../service/customer.service';
import { NotificationService } from '../../service/notification.service';
import { applyServerErrors } from '../../utils/server-errors';
import { showError, validationMessage } from '../../utils/validation-messages';

/** Add (/customers/new) and edit (/customers/:id/edit) with the same component. */
@Component({
  selector: 'app-customer-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './customer-form.component.html',
})
export class CustomerFormComponent implements OnInit {
  @Input() id?: string;

  private customerService = inject(CustomerService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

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

  get isEdit(): boolean {
    return !!this.id;
  }

  ngOnInit(): void {
    if (!this.id) return;
    this.loading.set(true);
    this.customerService
      .getById(Number(this.id))
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (c) =>
          this.form.patchValue({
            firstName: c.firstName,
            lastName: c.lastName,
            email: c.email,
            phone: c.phone ?? '',
            city: c.city ?? '',
          }),
        error: () => this.router.navigate(['/customers']),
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
    const request = this.isEdit
      ? this.customerService.update(Number(this.id), customer)
      : this.customerService.create(customer);

    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (saved) => {
        this.notifications.success(`Customer ${saved.firstName} ${saved.lastName} ${this.isEdit ? 'updated' : 'created'}.`);
        this.router.navigate(['/customers', saved.id]);
      },
      // 409 → "duplicate value" (email already used) shown above the form
      error: (err: HttpErrorResponse) => this.serverError.set(applyServerErrors(this.form, err)),
    });
  }
}
