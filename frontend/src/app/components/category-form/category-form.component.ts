import { HttpErrorResponse } from '@angular/common/http';
import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Category } from '../../model/category';
import { CategoryService } from '../../service/category.service';
import { NotificationService } from '../../service/notification.service';
import { applyServerErrors } from '../../utils/server-errors';
import { showError, validationMessage } from '../../utils/validation-messages';

/** Same component for "add" (/categories/new) and "edit" (/categories/:id/edit). */
@Component({
  selector: 'app-category-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './category-form.component.html',
})
export class CategoryFormComponent implements OnInit {
  /** Route parameter :id, bound by withComponentInputBinding() — undefined on /new. */
  @Input() id?: string;

  private categoryService = inject(CategoryService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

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

  get isEdit(): boolean {
    return !!this.id;
  }

  /** ngOnInit: in edit mode, load the category and fill the form. */
  ngOnInit(): void {
    if (!this.id) return;
    this.loading.set(true);
    this.categoryService
      .getById(Number(this.id))
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (category) => this.form.patchValue({ name: category.name, description: category.description ?? '' }),
        // 404 → the interceptor says "Category with id X not found", we go back to the list
        error: () => this.router.navigate(['/categories']),
      });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.serverError.set(null);
    const value = this.form.getRawValue();
    const category: Category = { name: value.name.trim(), description: value.description.trim() || null };
    const request = this.isEdit
      ? this.categoryService.update(Number(this.id), category)
      : this.categoryService.create(category);

    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (saved) => {
        this.notifications.success(`Category "${saved.name}" ${this.isEdit ? 'updated' : 'created'}.`);
        this.router.navigate(['/categories']);
      },
      // 400 → messages under the fields, 409 (duplicate name) → alert above the form
      error: (err: HttpErrorResponse) => this.serverError.set(applyServerErrors(this.form, err)),
    });
  }
}
