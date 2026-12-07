import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Category } from '../../model/category';
import { CategoryService } from '../../service/category.service';
import { NotificationService } from '../../service/notification.service';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-category-list',
  imports: [RouterLink, ConfirmDialogComponent],
  templateUrl: './category-list.component.html',
})
export class CategoryListComponent implements OnInit {
  private categoryService = inject(CategoryService);
  private notifications = inject(NotificationService);

  categories = signal<Category[]>([]);
  loading = signal(false);
  loadFailed = signal(false);
  toDelete = signal<Category | null>(null); // category waiting for confirmation
  deleting = signal(false);

  /** ngOnInit: load the data once the component is created (not in the constructor). */
  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadFailed.set(false);
    this.categoryService
      .getAll()
      .pipe(finalize(() => this.loading.set(false))) // always stop the spinner, success or error
      .subscribe({
        next: (data) => this.categories.set(data),
        error: () => this.loadFailed.set(true),
      });
  }

  /** Called when ConfirmDialogComponent emits (confirmed). */
  confirmDelete(): void {
    const category = this.toDelete();
    if (!category?.id) return;
    this.deleting.set(true);
    this.categoryService
      .delete(category.id)
      .pipe(finalize(() => {
        this.deleting.set(false);
        this.toDelete.set(null); // close the dialog in every case
      }))
      .subscribe({
        // remove the row only after the backend answered 204
        next: () => {
          this.categories.update((list) => list.filter((c) => c.id !== category.id));
          this.notifications.success(`Category "${category.name}" deleted.`);
        },
        // 409 (category still used by products) → toast from the interceptor, list unchanged
        error: () => {},
      });
  }
}
