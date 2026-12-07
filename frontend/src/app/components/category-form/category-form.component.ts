import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Category } from '../../model/category';
import { CategoryService } from '../../service/category.service';
import { NotificationService } from '../../service/notification.service';
import { applyServerErrors } from '../../utils/server-errors';
import { showError, validationMessage } from '../../utils/validation-messages';

/**
 * Child component displayed as a Bootstrap modal by CategoryListComponent.
 *  - @Input id: null → "Add", a number → "Edit" (the parent decides).
 *  - @Output saved / closed (EventEmitter): tell the parent to close the modal.
 */
@Component({
  selector: 'app-category-form',
  imports: [ReactiveFormsModule],
  templateUrl: './category-form.component.html',
})
export class CategoryFormComponent implements OnChanges {
  @Input() id: number | null = null;
  @Output() saved = new EventEmitter<Category>();
  @Output() closed = new EventEmitter<void>();

  private categoryService = inject(CategoryService);
  private notifications = inject(NotificationService);

  // Validators mirror the backend annotations: @NotBlank @Size(max=100) / @Size(max=255)
  form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    description: ['', [Validators.maxLength(255)]],
  });

  loading = signal(false);
  saving = signal(false);
  serverError = signal<string | null>(null);

  showError = (field: string) => showError(this.form.get(field));
  message = (field: string, label: string) => validationMessage(this.form.get(field), label);

  /**
   * ngOnChanges: the same form instance must react when the parent passes a different
   * item. A new id → load that category and fill the form; null → empty form for "Add".
   */
  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['id']) return;
    this.serverError.set(null);
    if (this.id === null) {
      this.form.reset();
      return;
    }
    this.loading.set(true);
    this.categoryService
      .getById(this.id)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (c) => this.form.patchValue({ name: c.name, description: c.description ?? '' }),
        // 404 → the interceptor shows "Category with id X not found"; close the modal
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
    const category: Category = { name: v.name.trim(), description: v.description.trim() || null };
    const request = this.id !== null ? this.categoryService.update(this.id, category) : this.categoryService.create(category);

    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (saved) => {
        this.notifications.success(`Category "${saved.name}" ${this.id !== null ? 'updated' : 'created'}.`);
        this.saved.emit(saved);
      },
      // 400 → message under the field, 409 (duplicate name) → alert in the modal; input is kept
      error: (err: HttpErrorResponse) => this.serverError.set(applyServerErrors(this.form, err)),
    });
  }

  cancel(): void {
    this.closed.emit();
  }
}
