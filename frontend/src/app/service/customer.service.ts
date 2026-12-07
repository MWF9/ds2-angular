import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, finalize, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Customer } from '../model/customer';
import { CustomerOrder } from '../model/order';

/** /api/customers (entity sent as-is) + the orders of one customer. */
@Injectable({ providedIn: 'root' })
export class CustomerService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/customers`;

  private customersSubject = new BehaviorSubject<Customer[]>([]);
  customers$ = this.customersSubject.asObservable();
  private loadingSubject = new BehaviorSubject<boolean>(false);
  loading$ = this.loadingSubject.asObservable();

  loadAll(): void {
    this.loadingSubject.next(true);
    this.http
      .get<Customer[]>(this.url)
      .pipe(finalize(() => this.loadingSubject.next(false)))
      .subscribe({ next: (customers) => this.customersSubject.next(customers), error: () => {} });
  }

  getAll(): Observable<Customer[]> {
    return this.http.get<Customer[]>(this.url);
  }

  getById(id: number): Observable<Customer> {
    return this.http.get<Customer>(`${this.url}/${id}`);
  }

  /** GET /api/customers/{id}/orders */
  getOrders(id: number): Observable<CustomerOrder[]> {
    return this.http.get<CustomerOrder[]>(`${this.url}/${id}/orders`);
  }

  create(customer: Customer): Observable<Customer> {
    return this.http.post<Customer>(this.url, customer).pipe(tap(() => this.loadAll()));
  }

  update(id: number, customer: Customer): Observable<Customer> {
    return this.http.put<Customer>(`${this.url}/${id}`, customer).pipe(tap(() => this.loadAll()));
  }

  /** 409 if the customer still has orders. */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`).pipe(tap(() => this.loadAll()));
  }
}
