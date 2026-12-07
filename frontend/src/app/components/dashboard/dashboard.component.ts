import { CurrencyPipe, DatePipe, TitleCasePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { CustomerOrder } from '../../model/order';
import { Product } from '../../model/product';
import { CustomerSpending, ProductSales } from '../../model/stats';
import { CustomerService } from '../../service/customer.service';
import { OrderService } from '../../service/order.service';
import { ProductService } from '../../service/product.service';
import { StockStatusPipe } from '../../pipes/stock-status.pipe';
import { OrderStatusBadgeComponent } from '../order-status-badge/order-status-badge.component';

interface DashboardData {
  productCount: number;
  customerCount: number;
  orders: CustomerOrder[];
  lowStock: Product[];
  topCustomers: CustomerSpending[];
  bestSellers: ProductSales[];
}

/** Home page: figures from the custom queries of the DS1 API. */
@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, CurrencyPipe, DatePipe, TitleCasePipe, StockStatusPipe, OrderStatusBadgeComponent],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit {
  private productService = inject(ProductService);
  private customerService = inject(CustomerService);
  private orderService = inject(OrderService);

  data = signal<DashboardData | null>(null);
  loading = signal(false);
  loadFailed = signal(false);
  today = new Date();

  ngOnInit(): void {
    this.load();
  }

  /** All requests in parallel with forkJoin; one spinner, one error state. */
  load(): void {
    this.loading.set(true);
    this.loadFailed.set(false);
    forkJoin({
      products: this.productService.getAll(),
      customers: this.customerService.getAll(),
      orders: this.orderService.getAll(),
      lowStock: this.productService.getLowStock(),
      topCustomers: this.orderService.topCustomers(5),
      bestSellers: this.orderService.bestSellers(5),
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (r) =>
          this.data.set({
            productCount: r.products.length,
            customerCount: r.customers.length,
            orders: r.orders,
            lowStock: r.lowStock,
            topCustomers: r.topCustomers,
            bestSellers: r.bestSellers,
          }),
        error: () => this.loadFailed.set(true),
      });
  }

  revenue(orders: CustomerOrder[]): number {
    return orders.filter((o) => o.status !== 'CANCELLED').reduce((sum, o) => sum + o.totalAmount, 0);
  }

  recent(orders: CustomerOrder[]): CustomerOrder[] {
    return [...orders].sort((a, b) => b.orderDate.localeCompare(a.orderDate)).slice(0, 5);
  }

  /** Width of the best-seller bar relative to the first (biggest) one. */
  barWidth(sold: number, list: ProductSales[]): number {
    const max = list.length ? list[0].totalSold : 1;
    return Math.round((sold / Math.max(max, 1)) * 100);
  }
}
