import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, finalize, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Category } from '../model/category';

/**
 * /api/categories — categories are sent as the entity itself (no DTO on the backend).
 * Same pattern as the instructor's sample: the list lives in a BehaviorSubject,
 * pages read categories$ with the async pipe, and every write reloads the list (tap).
 */
@Injectable({ providedIn: 'root' })
export class CategoryService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/categories`;

  private categoriesSubject = new BehaviorSubject<Category[]>([]);
  categories$ = this.categoriesSubject.asObservable();
  private loadingSubject = new BehaviorSubject<boolean>(false);
  loading$ = this.loadingSubject.asObservable();

  /** GET the list and push it to every subscriber. On error the previous list is kept. */
  loadAll(): void {
    this.loadingSubject.next(true);
    this.http
      .get<Category[]>(this.url)
      .pipe(finalize(() => this.loadingSubject.next(false)))
      .subscribe({
        next: (categories) => this.categoriesSubject.next(categories),
        error: () => {}, // message already shown by the HTTP interceptor
      });
  }

  getAll(): Observable<Category[]> {
    return this.http.get<Category[]>(this.url);
  }

  getById(id: number): Observable<Category> {
    return this.http.get<Category>(`${this.url}/${id}`);
  }

  create(category: Category): Observable<Category> {
    return this.http.post<Category>(this.url, category).pipe(tap(() => this.loadAll())); // 201
  }

  update(id: number, category: Category): Observable<Category> {
    return this.http.put<Category>(`${this.url}/${id}`, category).pipe(tap(() => this.loadAll()));
  }

  /** 204 No Content — 409 if products still use this category (then the list is unchanged). */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`).pipe(tap(() => this.loadAll()));
  }
}
