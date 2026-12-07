import { Routes } from '@angular/router';

/**
 * Application routes. Components are lazy-loaded (loadComponent) so each page is
 * downloaded only when the user opens it. ':id' is passed to the component's
 * @Input() id thanks to withComponentInputBinding() in app.config.ts.
 * Static paths ('new') are declared before ':id' so they are matched first.
 */
export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    title: 'Dashboard',
    loadComponent: () => import('./components/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },

  // Categories
  { path: 'categories', title: 'Categories', loadComponent: () => import('./components/category-list/category-list.component').then((m) => m.CategoryListComponent) },
  { path: 'categories/new', title: 'New category', loadComponent: () => import('./components/category-form/category-form.component').then((m) => m.CategoryFormComponent) },
  { path: 'categories/:id/edit', title: 'Edit category', loadComponent: () => import('./components/category-form/category-form.component').then((m) => m.CategoryFormComponent) },

  // Suppliers
  { path: 'suppliers', title: 'Suppliers', loadComponent: () => import('./components/supplier-list/supplier-list.component').then((m) => m.SupplierListComponent) },
  { path: 'suppliers/new', title: 'New supplier', loadComponent: () => import('./components/supplier-form/supplier-form.component').then((m) => m.SupplierFormComponent) },
  { path: 'suppliers/:id/edit', title: 'Edit supplier', loadComponent: () => import('./components/supplier-form/supplier-form.component').then((m) => m.SupplierFormComponent) },

  // Products
  { path: 'products', title: 'Products', loadComponent: () => import('./components/product-list/product-list.component').then((m) => m.ProductListComponent) },
  { path: 'products/new', title: 'New product', loadComponent: () => import('./components/product-form/product-form.component').then((m) => m.ProductFormComponent) },
  { path: 'products/:id', title: 'Product details', loadComponent: () => import('./components/product-details/product-details.component').then((m) => m.ProductDetailsComponent) },
  { path: 'products/:id/edit', title: 'Edit product', loadComponent: () => import('./components/product-form/product-form.component').then((m) => m.ProductFormComponent) },

  // Customers
  { path: 'customers', title: 'Customers', loadComponent: () => import('./components/customer-list/customer-list.component').then((m) => m.CustomerListComponent) },
  { path: 'customers/new', title: 'New customer', loadComponent: () => import('./components/customer-form/customer-form.component').then((m) => m.CustomerFormComponent) },
  { path: 'customers/:id', title: 'Customer details', loadComponent: () => import('./components/customer-details/customer-details.component').then((m) => m.CustomerDetailsComponent) },
  { path: 'customers/:id/edit', title: 'Edit customer', loadComponent: () => import('./components/customer-form/customer-form.component').then((m) => m.CustomerFormComponent) },

  // Orders (no edit page: the backend only allows a status change, done on the details page)
  { path: 'orders', title: 'Orders', loadComponent: () => import('./components/order-list/order-list.component').then((m) => m.OrderListComponent) },
  { path: 'orders/new', title: 'New order', loadComponent: () => import('./components/order-form/order-form.component').then((m) => m.OrderFormComponent) },
  { path: 'orders/:id', title: 'Order details', loadComponent: () => import('./components/order-details/order-details.component').then((m) => m.OrderDetailsComponent) },

  // Stock movements (edit = reason only)
  { path: 'stock-movements', title: 'Stock movements', loadComponent: () => import('./components/stock-movement-list/stock-movement-list.component').then((m) => m.StockMovementListComponent) },
  { path: 'stock-movements/new', title: 'New stock movement', loadComponent: () => import('./components/stock-movement-form/stock-movement-form.component').then((m) => m.StockMovementFormComponent) },
  { path: 'stock-movements/:id/edit', title: 'Edit stock movement', loadComponent: () => import('./components/stock-movement-form/stock-movement-form.component').then((m) => m.StockMovementFormComponent) },

  // Any other URL
  { path: '**', title: 'Page not found', loadComponent: () => import('./components/shared/not-found/not-found.component').then((m) => m.NotFoundComponent) },
];
