import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, finalize, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Product, ProductRequest } from '../model/product';

/** /api/products — create/update send a ProductRequest DTO (categoryId + supplierIds), never the entity. */
@Injectable({ providedIn: 'root' })
export class ProductService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/products`;

  private productsSubject = new BehaviorSubject<Product[]>([]);
  products$ = this.productsSubject.asObservable();
  private loadingSubject = new BehaviorSubject<boolean>(false);
  loading$ = this.loadingSubject.asObservable();

  loadAll(): void {
    this.loadingSubject.next(true);
    this.http
      .get<Product[]>(this.url)
      .pipe(finalize(() => this.loadingSubject.next(false)))
      .subscribe({ next: (products) => this.productsSubject.next(products), error: () => {} });
  }

  getAll(): Observable<Product[]> {
    return this.http.get<Product[]>(this.url);
  }

  getById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.url}/${id}`);
  }

  /** GET /api/products/low-stock — stockQuantity <= reorderLevel */
  getLowStock(): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.url}/low-stock`);
  }

  /** GET /api/products/filter?categoryId=&minPrice=&maxPrice= (min/max optional on the backend) */
  filter(categoryId: number, minPrice: number | null, maxPrice: number | null): Observable<Product[]> {
    let params = new HttpParams().set('categoryId', categoryId);
    if (minPrice !== null) params = params.set('minPrice', minPrice);
    if (maxPrice !== null) params = params.set('maxPrice', maxPrice);
    return this.http.get<Product[]>(`${this.url}/filter`, { params });
  }

  /** GET /api/products/search?name= */
  search(name: string): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.url}/search`, { params: new HttpParams().set('name', name) });
  }

  create(request: ProductRequest): Observable<Product> {
    return this.http.post<Product>(this.url, request).pipe(tap(() => this.loadAll()));
  }

  update(id: number, request: ProductRequest): Observable<Product> {
    return this.http.put<Product>(`${this.url}/${id}`, request).pipe(tap(() => this.loadAll()));
  }

  /** 409 if the product appears in orders or stock movements. */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`).pipe(tap(() => this.loadAll()));
  }
}
