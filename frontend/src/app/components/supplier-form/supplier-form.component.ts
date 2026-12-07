import { HttpErrorResponse } from '@angular/common/http';
import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Supplier } from '../../model/supplier';
import { NotificationService } from '../../service/notification.service';
import { SupplierService } from '../../service/supplier.service';
import { applyServerErrors } from '../../utils/server-errors';
import { showError, validationMessage } from '../../utils/validation-messages';

/** Add (/suppliers/new) and edit (/suppliers/:id/edit) with the same component. */
@Component({
  selector: 'app-supplier-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './supplier-form.component.html',
})
export class SupplierFormComponent implements OnInit {
  @Input() id?: string;

  private supplierService = inject(SupplierService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  // Backend: name @NotBlank @Size(max=150), email @NotBlank @Email, phone @Size(max=30)
  form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.maxLength(30)]],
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
    this.supplierService
      .getById(Number(this.id))
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (s) => this.form.patchValue({ name: s.name, email: s.email, phone: s.phone ?? '' }),
        error: () => this.router.navigate(['/suppliers']),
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
    const supplier: Supplier = { name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim() || null };
    const request = this.isEdit
      ? this.supplierService.update(Number(this.id), supplier)
      : this.supplierService.create(supplier);

    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (saved) => {
        this.notifications.success(`Supplier "${saved.name}" ${this.isEdit ? 'updated' : 'created'}.`);
        this.router.navigate(['/suppliers']);
      },
      error: (err: HttpErrorResponse) => this.serverError.set(applyServerErrors(this.form, err)),
    });
  }
}
