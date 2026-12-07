import { AsyncPipe, NgIf } from '@angular/common';
import { Component, Input, OnChanges, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { Category } from '../../model/category';
import { CategoryService } from '../../service/category.service';
import { NotificationService } from '../../service/notification.service';
import { CategoryFormComponent } from '../category-form/category-form.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';

/**
 * Parent component: shows the table and hosts CategoryFormComponent as a modal
 * (same pattern as the instructor's DepartmentList / DepartmentForm).
 */
@Component({
  selector: 'app-category-list',
  imports: [AsyncPipe, NgIf, CategoryFormComponent, ConfirmDialogComponent],
  templateUrl: './category-list.component.html',
})
export class CategoryListComponent implements OnInit, OnChanges {
  /** Filled by the router on /categories/:id/edit (withComponentInputBinding). */
  @Input() id?: string;
  /** Route data: 'new' on /categories/new, 'edit' on /categories/:id/edit. */
  @Input() formMode?: 'new' | 'edit';

  private categoryService = inject(CategoryService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  categories$ = this.categoryService.categories$; // read in the template with | async
  loading$ = this.categoryService.loading$;

  showModal = false;
  selectedId: number | null = null; // null = add, a number = edit
  toDelete = signal<Category | null>(null);
  deleting = signal(false);

  /** ngOnInit: ask the service to load the list once the component is created. */
  ngOnInit(): void {
    this.categoryService.loadAll();
  }

  /** ngOnChanges: when the URL is /categories/new or /categories/:id/edit, open the modal. */
  ngOnChanges(): void {
    if (this.formMode === 'new') this.openModal(null);
    if (this.formMode === 'edit' && this.id) this.openModal(Number(this.id));
  }

  openModal(id: number | null): void {
    this.selectedId = id;
    this.showModal = true;
  }

  /** Called by the child's (saved) and (closed) outputs. */
  closeModal(): void {
    this.showModal = false;
    if (this.formMode) this.router.navigate(['/categories']); // leave /new or /:id/edit
  }

  /** Called when ConfirmDialogComponent emits (confirmed). */
  confirmDelete(): void {
    const category = this.toDelete();
    if (!category?.id) return;
    this.deleting.set(true);
    this.categoryService
      .delete(category.id) // the service reloads the list after the 204
      .pipe(finalize(() => {
        this.deleting.set(false);
        this.toDelete.set(null); // close the dialog in every case
      }))
      .subscribe({
        next: () => this.notifications.success(`Category "${category.name}" deleted.`),
        // 409 (category still used by products) → toast from the interceptor, list unchanged
        error: () => {},
      });
  }
}
