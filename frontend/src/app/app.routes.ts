import { Routes } from '@angular/router';

const categoryList = () => import('./components/category-list/category-list.component').then((m) => m.CategoryListComponent);
const supplierList = () => import('./components/supplier-list/supplier-list.component').then((m) => m.SupplierListComponent);
const productList = () => import('./components/product-list/product-list.component').then((m) => m.ProductListComponent);
const customerList = () => import('./components/customer-list/customer-list.component').then((m) => m.CustomerListComponent);
const orderList = () => import('./components/order-list/order-list.component').then((m) => m.OrderListComponent);
const movementList = () => import('./components/stock-movement-list/stock-movement-list.component').then((m) => m.StockMovementListComponent);

/**
 * Application routes (lazy-loaded with loadComponent).
 * Like in the instructor's sample, add/edit forms are modals hosted by the list page:
 * '/x/new' and '/x/:id/edit' show the list and open its form modal. The route data
 * 'formMode' and the ':id' param reach the list's @Input()s through
 * withComponentInputBinding() (app.config.ts).
 */
export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    title: 'Dashboard',
    loadComponent: () => import('./components/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },

  { path: 'categories', title: 'Categories', loadComponent: categoryList },
  { path: 'categories/new', title: 'New category', loadComponent: categoryList, data: { formMode: 'new' } },
  { path: 'categories/:id/edit', title: 'Edit category', loadComponent: categoryList, data: { formMode: 'edit' } },

  { path: 'suppliers', title: 'Suppliers', loadComponent: supplierList },
  { path: 'suppliers/new', title: 'New supplier', loadComponent: supplierList, data: { formMode: 'new' } },
  { path: 'suppliers/:id/edit', title: 'Edit supplier', loadComponent: supplierList, data: { formMode: 'edit' } },

  { path: 'products', title: 'Products', loadComponent: productList },
  { path: 'products/new', title: 'New product', loadComponent: productList, data: { formMode: 'new' } },
  {
    path: 'products/:id',
    title: 'Product details',
    loadComponent: () => import('./components/product-details/product-details.component').then((m) => m.ProductDetailsComponent),
  },
  { path: 'products/:id/edit', title: 'Edit product', loadComponent: productList, data: { formMode: 'edit' } },

  { path: 'customers', title: 'Customers', loadComponent: customerList },
  { path: 'customers/new', title: 'New customer', loadComponent: customerList, data: { formMode: 'new' } },
  {
    path: 'customers/:id',
    title: 'Customer details',
    loadComponent: () => import('./components/customer-details/customer-details.component').then((m) => m.CustomerDetailsComponent),
  },
  { path: 'customers/:id/edit', title: 'Edit customer', loadComponent: customerList, data: { formMode: 'edit' } },

  // Orders: no edit page — the backend only allows a status change (on the details page)
  { path: 'orders', title: 'Orders', loadComponent: orderList },
  { path: 'orders/new', title: 'New order', loadComponent: orderList, data: { formMode: 'new' } },
  {
    path: 'orders/:id',
    title: 'Order details',
    loadComponent: () => import('./components/order-details/order-details.component').then((m) => m.OrderDetailsComponent),
  },

  // Stock movements: edit = reason only
  { path: 'stock-movements', title: 'Stock movements', loadComponent: movementList },
  { path: 'stock-movements/new', title: 'New stock movement', loadComponent: movementList, data: { formMode: 'new' } },
  { path: 'stock-movements/:id/edit', title: 'Edit stock movement', loadComponent: movementList, data: { formMode: 'edit' } },

  { path: '**', title: 'Page not found', loadComponent: () => import('./components/shared/not-found/not-found.component').then((m) => m.NotFoundComponent) },
];
