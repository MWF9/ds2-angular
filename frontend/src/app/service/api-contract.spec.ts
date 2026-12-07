import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { httpErrorInterceptor } from '../interceptors/http-error.interceptor';
import { CategoryService } from './category.service';
import { CustomerService } from './customer.service';
import { NotificationService } from './notification.service';
import { OrderService } from './order.service';
import { ProductService } from './product.service';
import { StockMovementService } from './stock-movement.service';
import { SupplierService } from './supplier.service';

/** Checks that every service calls exactly the URLs / methods / bodies of the DS1 controllers. */
describe('services follow the DS1 API contract', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([httpErrorInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('categories / suppliers / customers send the entity itself', () => {
    TestBed.inject(CategoryService).update(3, { name: 'Office', description: null }).subscribe();
    const put = http.expectOne('/api/categories/3');
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ name: 'Office', description: null });
    put.flush({});

    TestBed.inject(SupplierService).getByProduct(7).subscribe();
    http.expectOne('/api/suppliers/by-product/7').flush([]);

    TestBed.inject(CustomerService).getOrders(2).subscribe();
    http.expectOne('/api/customers/2/orders').flush([]);
  });

  it('products use ProductRequest and the custom queries', () => {
    const products = TestBed.inject(ProductService);
    const body = { name: 'Pen', sku: 'OFF-9', price: 1.5, stockQuantity: 10, reorderLevel: 2, categoryId: 1, supplierIds: [1, 2] };
    products.create(body).subscribe();
    const post = http.expectOne('/api/products');
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual(body);
    post.flush({});

    products.filter(1, null, 50).subscribe();
    http.expectOne('/api/products/filter?categoryId=1&maxPrice=50').flush([]);
    products.search('lap').subscribe();
    http.expectOne('/api/products/search?name=lap').flush([]);
    products.getLowStock().subscribe();
    http.expectOne('/api/products/low-stock').flush([]);
  });

  it('orders use OrderRequest, StatusUpdateRequest and ISO date search', () => {
    const orders = TestBed.inject(OrderService);
    orders.create({ customerId: 1, items: [{ productId: 2, quantity: 3 }] }).subscribe();
    expect(http.expectOne('/api/orders').request.body).toEqual({ customerId: 1, items: [{ productId: 2, quantity: 3 }] });

    orders.updateStatus(5, 'SHIPPED').subscribe();
    const put = http.expectOne('/api/orders/5/status');
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ status: 'SHIPPED' });

    orders.search('PENDING', '2026-01-01T00:00:00', '2026-12-31T23:59:59').subscribe();
    http.expectOne('/api/orders/search?status=PENDING&from=2026-01-01T00:00:00&to=2026-12-31T23:59:59').flush([]);
    orders.topCustomers(5).subscribe();
    http.expectOne('/api/orders/stats/top-customers?limit=5').flush([]);
    orders.bestSellers(5).subscribe();
    http.expectOne('/api/orders/stats/best-sellers?limit=5').flush([]);
  });

  it('stock movements use StockMovementRequest and ReasonUpdateRequest', () => {
    const movements = TestBed.inject(StockMovementService);
    movements.create({ productId: 1, type: 'OUT', quantity: 2, reason: null }).subscribe();
    expect(http.expectOne('/api/stock-movements').request.body).toEqual({ productId: 1, type: 'OUT', quantity: 2, reason: null });
    movements.updateReason(4, 'Inventory').subscribe();
    const put = http.expectOne('/api/stock-movements/4');
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ reason: 'Inventory' });
    movements.delete(4).subscribe();
    expect(http.expectOne('/api/stock-movements/4').request.method).toBe('DELETE');
  });

  it('the interceptor shows the backend message and re-throws the error', () => {
    const notifications = TestBed.inject(NotificationService);
    let received: HttpErrorResponse | undefined;
    TestBed.inject(CategoryService).delete(1).subscribe({ error: (e: HttpErrorResponse) => (received = e) });
    http.expectOne('/api/categories/1').flush(
      { status: 409, error: 'Conflict', message: 'Data integrity violation', timestamp: '' },
      { status: 409, statusText: 'Conflict' },
    );
    expect(received?.status).toBe(409);
    expect(notifications.notifications()[0].text).toBe('Data integrity violation');

    TestBed.inject(ProductService).getAll().subscribe({ error: () => {} });
    http.expectOne('/api/products').error(new ProgressEvent('error'), { status: 0 });
    expect(notifications.notifications()[1].text).toContain('port 8080');
  });
});
