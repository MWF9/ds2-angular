import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Supplier } from '../../model/supplier';
import { NotificationService } from '../../service/notification.service';
import { SupplierService } from '../../service/supplier.service';
import { applyServerErrors } from '../../utils/server-errors';
import { showError, validationMessage } from '../../utils/validation-messages';

/** Modal form (child of SupplierListComponent): @Input id, @Output saved / closed. */
@Component({
  selector: 'app-supplier-form',
  imports: [ReactiveFormsModule],
  templateUrl: './supplier-form.component.html',
})
export class SupplierFormComponent implements OnChanges {
  @Input() id: number | null = null;
  @Output() saved = new EventEmitter<Supplier>();
  @Output() closed = new EventEmitter<void>();

  private supplierService = inject(SupplierService);
  private notifications = inject(NotificationService);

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

  /** ngOnChanges: the same form instance must react when the parent passes a different item. */
  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['id']) return;
    this.serverError.set(null);
    if (this.id === null) {
      this.form.reset();
      return;
    }
    this.loading.set(true);
    this.supplierService
      .getById(this.id)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (s) => this.form.patchValue({ name: s.name, email: s.email, phone: s.phone ?? '' }),
        error: () => this.closed.emit(), // 404 → message + close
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
    const request = this.id !== null ? this.supplierService.update(this.id, supplier) : this.supplierService.create(supplier);

    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (saved) => {
        this.notifications.success(`Supplier "${saved.name}" ${this.id !== null ? 'updated' : 'created'}.`);
        this.saved.emit(saved);
      },
      error: (err: HttpErrorResponse) => this.serverError.set(applyServerErrors(this.form, err)),
    });
  }

  cancel(): void {
    this.closed.emit();
  }
}
