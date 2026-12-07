import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ReasonUpdateRequest, StockMovement, StockMovementRequest } from '../model/stock-movement';

/** /api/stock-movements. Create sends a StockMovementRequest; update can only change the reason. */
@Injectable({ providedIn: 'root' })
export class StockMovementService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/stock-movements`;

  getAll(): Observable<StockMovement[]> {
    return this.http.get<StockMovement[]>(this.url);
  }

  getById(id: number): Observable<StockMovement> {
    return this.http.get<StockMovement>(`${this.url}/${id}`);
  }

  /** GET /api/stock-movements/by-product/{productId} */
  getByProduct(productId: number): Observable<StockMovement[]> {
    return this.http.get<StockMovement[]>(`${this.url}/by-product/${productId}`);
  }

  /** POST — IN adds stock, OUT removes it (409 if not enough stock) */
  create(request: StockMovementRequest): Observable<StockMovement> {
    return this.http.post<StockMovement>(this.url, request);
  }

  /** PUT /api/stock-movements/{id} with a ReasonUpdateRequest */
  updateReason(id: number, reason: string): Observable<StockMovement> {
    const body: ReasonUpdateRequest = { reason };
    return this.http.put<StockMovement>(`${this.url}/${id}`, body);
  }

  /** DELETE — the backend reverts the stock change */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
