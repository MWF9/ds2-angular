import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, finalize, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Supplier } from '../model/supplier';

/** /api/suppliers (entity sent as-is) + the custom query "suppliers of a product". */
@Injectable({ providedIn: 'root' })
export class SupplierService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/suppliers`;

  private suppliersSubject = new BehaviorSubject<Supplier[]>([]);
  suppliers$ = this.suppliersSubject.asObservable();
  private loadingSubject = new BehaviorSubject<boolean>(false);
  loading$ = this.loadingSubject.asObservable();

  loadAll(): void {
    this.loadingSubject.next(true);
    this.http
      .get<Supplier[]>(this.url)
      .pipe(finalize(() => this.loadingSubject.next(false)))
      .subscribe({ next: (suppliers) => this.suppliersSubject.next(suppliers), error: () => {} });
  }

  getAll(): Observable<Supplier[]> {
    return this.http.get<Supplier[]>(this.url);
  }

  getById(id: number): Observable<Supplier> {
    return this.http.get<Supplier>(`${this.url}/${id}`);
  }

  /** GET /api/suppliers/by-product/{productId} */
  getByProduct(productId: number): Observable<Supplier[]> {
    return this.http.get<Supplier[]>(`${this.url}/by-product/${productId}`);
  }

  create(supplier: Supplier): Observable<Supplier> {
    return this.http.post<Supplier>(this.url, supplier).pipe(tap(() => this.loadAll()));
  }

  update(id: number, supplier: Supplier): Observable<Supplier> {
    return this.http.put<Supplier>(`${this.url}/${id}`, supplier).pipe(tap(() => this.loadAll()));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`).pipe(tap(() => this.loadAll()));
  }
}
