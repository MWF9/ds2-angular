import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CustomerOrder, OrderRequest, OrderStatus, StatusUpdateRequest } from '../model/order';
import { CustomerSpending, ProductSales } from '../model/stats';

/**
 * /api/orders. The backend has no "edit order" endpoint: an order is created with an
 * OrderRequest, then only its status can change (PUT /orders/{id}/status).
 */
@Injectable({ providedIn: 'root' })
export class OrderService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/orders`;

  getAll(): Observable<CustomerOrder[]> {
    return this.http.get<CustomerOrder[]>(this.url);
  }

  getById(id: number): Observable<CustomerOrder> {
    return this.http.get<CustomerOrder>(`${this.url}/${id}`);
  }

  /** GET /api/orders/search?status=&from=&to= — dates as ISO LocalDateTime (yyyy-MM-ddTHH:mm:ss) */
  search(status: OrderStatus, from: string, to: string): Observable<CustomerOrder[]> {
    const params = new HttpParams().set('status', status).set('from', from).set('to', to);
    return this.http.get<CustomerOrder[]>(`${this.url}/search`, { params });
  }

  /** GET /api/orders/stats/top-customers?limit= */
  topCustomers(limit = 5): Observable<CustomerSpending[]> {
    const params = new HttpParams().set('limit', limit);
    return this.http.get<CustomerSpending[]>(`${this.url}/stats/top-customers`, { params });
  }

  /** GET /api/orders/stats/best-sellers?limit= */
  bestSellers(limit = 5): Observable<ProductSales[]> {
    const params = new HttpParams().set('limit', limit);
    return this.http.get<ProductSales[]>(`${this.url}/stats/best-sellers`, { params });
  }

  /** POST /api/orders — decreases stock; 409 if a product does not have enough stock */
  create(request: OrderRequest): Observable<CustomerOrder> {
    return this.http.post<CustomerOrder>(this.url, request);
  }

  /** PUT /api/orders/{id}/status — 409 if the order is already DELIVERED or CANCELLED */
  updateStatus(id: number, status: OrderStatus): Observable<CustomerOrder> {
    const body: StatusUpdateRequest = { status };
    return this.http.put<CustomerOrder>(`${this.url}/${id}/status`, body);
  }

  /** DELETE /api/orders/{id} — restores the stock of an active order */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
