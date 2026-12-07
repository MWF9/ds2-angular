import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Product, ProductRequest } from '../model/product';

/** CRUD on /api/products (create/update send a ProductRequest DTO) + custom queries. */
@Injectable({ providedIn: 'root' })
export class ProductService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/products`;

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

  /** GET /api/products/filter?categoryId=&minPrice=&maxPrice= (min/max are optional on the backend) */
  filter(categoryId: number, minPrice: number | null, maxPrice: number | null): Observable<Product[]> {
    let params = new HttpParams().set('categoryId', categoryId);
    if (minPrice !== null) params = params.set('minPrice', minPrice);
    if (maxPrice !== null) params = params.set('maxPrice', maxPrice);
    return this.http.get<Product[]>(`${this.url}/filter`, { params });
  }

  /** GET /api/products/search?name= */
  search(name: string): Observable<Product[]> {
    const params = new HttpParams().set('name', name);
    return this.http.get<Product[]>(`${this.url}/search`, { params });
  }

  create(request: ProductRequest): Observable<Product> {
    return this.http.post<Product>(this.url, request);
  }

  update(id: number, request: ProductRequest): Observable<Product> {
    return this.http.put<Product>(`${this.url}/${id}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
