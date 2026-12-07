# DS2 — Angular frontend for the DS1 Spring Boot API

Orders & stock management for a shop. This frontend consumes, without any change, the
REST API built for DS1: [MWF9/ds1-spring-bot](https://github.com/MWF9/ds1-spring-bot).

## Team

- Rayen Derbali
- Mouafek Abidi
- Tasnim Mousa

## 1. Business context

A shop sells **products** grouped in **categories** and bought from **suppliers**
(many-to-many). **Customers** place **orders** made of several items.

- Creating an order **decreases the stock** of each product and records an `OUT` stock movement.
  If a product does not have enough stock, the API refuses the order (**409**).
- An order goes through `PENDING → CONFIRMED → SHIPPED → DELIVERED`, or `CANCELLED`.
  `DELIVERED` and `CANCELLED` are final (any change → **409**). Cancelling restores the stock.
- Deleting an active order restores the stock.
- **Stock movements** (`IN` / `OUT`) keep the stock history. Manual movements change the stock;
  only the *reason* of a movement can be edited afterwards.
- A product is "low stock" when `stockQuantity <= reorderLevel` (dashboard + red cards).
- Unique values (category name, product SKU, customer email) and deleting data that is still
  used (a category with products, a customer with orders…) are refused with **409**.

Entities used by the frontend: `Category`, `Supplier`, `Product`, `Customer`, `CustomerOrder`,
`OrderItem`, `StockMovement` (+ the DTOs `ProductRequest`, `OrderRequest`, `OrderItemRequest`,
`StatusUpdateRequest`, `StockMovementRequest`, `ReasonUpdateRequest`, `CustomerSpending`,
`ProductSales`, `ApiError`).

## 2. How to run

**1. Backend (DS1)**, JDK 17+, port 8080:

```bash
git clone https://github.com/MWF9/ds1-spring-bot.git
cd ds1-spring-bot
# without a database (in-memory H2 + demo data):
mvn spring-boot:run "-Dspring-boot.run.profiles=h2"
# or with PostgreSQL:
docker compose up -d && mvn spring-boot:run
```

Check that it works: `curl http://localhost:8080/api/products`

**2. Frontend** (Node 20+):

```bash
cd frontend
npm install
npm start          # = ng serve, uses proxy.conf.json
```

Open <http://localhost:4200>.

Other commands: `npx ng build` (production build in `dist/`) and `npx ng test --watch=false` (unit tests).

## 3. Backend connection configuration

| File | Role |
|---|---|
| `src/environments/environment.ts` | `apiUrl: '/api'`. Every service builds its URLs from it, e.g. `${environment.apiUrl}/products`. |
| `proxy.conf.json` | During `ng serve`, every request to `/api/**` is forwarded to `http://localhost:8080`. |
| `angular.json` → `serve.options.proxyConfig` | Enables the proxy. |
| `src/app/app.config.ts` | `provideHttpClient(withInterceptors([httpErrorInterceptor]))` and `provideRouter(routes, withComponentInputBinding())`. |

```json
{ "/api": { "target": "http://localhost:8080", "secure": false, "changeOrigin": true } }
```

The browser only talks to `localhost:4200`, so there is no cross-origin request and the
Spring Boot API needs **no CORS configuration**. To use another backend address, change
`target` in `proxy.conf.json`.

## 4. Angular routes

| Route | Component | Backend endpoints used |
|---|---|---|
| `/` | redirect → `/dashboard` | |
| `/dashboard` | `DashboardComponent` | `GET /products`, `/customers`, `/orders`, `/products/low-stock`, `/orders/stats/top-customers?limit=5`, `/orders/stats/best-sellers?limit=5` |
| `/categories` | `CategoryListComponent` | `GET /categories`, `DELETE /categories/{id}` |
| `/categories/new` | `CategoryFormComponent` | `POST /categories` |
| `/categories/:id/edit` | `CategoryFormComponent` | `GET /categories/{id}`, `PUT /categories/{id}` |
| `/suppliers` | `SupplierListComponent` | `GET /suppliers`, `DELETE /suppliers/{id}` |
| `/suppliers/new` | `SupplierFormComponent` | `POST /suppliers` |
| `/suppliers/:id/edit` | `SupplierFormComponent` | `GET /suppliers/{id}`, `PUT /suppliers/{id}` |
| `/products` | `ProductListComponent` (+ `ProductCardComponent`) | `GET /products`, `/products/search?name=`, `/products/filter?categoryId=&minPrice=&maxPrice=`, `/products/low-stock`, `GET /categories`, `DELETE /products/{id}` |
| `/products/new` | `ProductFormComponent` | `GET /categories`, `GET /suppliers`, `POST /products` (`ProductRequest`) |
| `/products/:id` | `ProductDetailsComponent` | `GET /products/{id}`, `/suppliers/by-product/{id}`, `/stock-movements/by-product/{id}`, `DELETE /products/{id}` |
| `/products/:id/edit` | `ProductFormComponent` | `GET /products/{id}`, `PUT /products/{id}` (`ProductRequest`) |
| `/customers` | `CustomerListComponent` | `GET /customers`, `DELETE /customers/{id}` |
| `/customers/new` | `CustomerFormComponent` | `POST /customers` |
| `/customers/:id` | `CustomerDetailsComponent` | `GET /customers/{id}`, `GET /customers/{id}/orders`, `DELETE /customers/{id}` |
| `/customers/:id/edit` | `CustomerFormComponent` | `GET /customers/{id}`, `PUT /customers/{id}` |
| `/orders` | `OrderListComponent` | `GET /orders`, `/orders/search?status=&from=&to=`, `DELETE /orders/{id}` |
| `/orders/new` | `OrderFormComponent` | `GET /customers`, `GET /products`, `POST /orders` (`OrderRequest`) |
| `/orders/:id` | `OrderDetailsComponent` | `GET /orders/{id}`, `PUT /orders/{id}/status` (`StatusUpdateRequest`), `DELETE /orders/{id}` |
| `/stock-movements` | `StockMovementListComponent` | `GET /stock-movements`, `DELETE /stock-movements/{id}` |
| `/stock-movements/new` | `StockMovementFormComponent` | `GET /products`, `POST /stock-movements` (`StockMovementRequest`). Accepts `?productId=`. |
| `/stock-movements/:id/edit` | `StockMovementFormComponent` (reason only) | `GET /stock-movements/{id}`, `PUT /stock-movements/{id}` (`ReasonUpdateRequest`) |
| `**` | `NotFoundComponent` | |

All endpoints are prefixed with `/api`. There is no `/orders/:id/edit` because the API has no
"update order" endpoint: after creation, only the status can change (on the details page).
Every page is lazy-loaded with `loadComponent`. The sidebar uses `routerLink` + `routerLinkActive`.

## 5. Project structure

```
src/app/
├─ components/
│  ├─ category-list/  category-form/
│  ├─ supplier-list/  supplier-form/
│  ├─ product-list/   product-form/   product-details/   product-card/
│  ├─ customer-list/  customer-form/  customer-details/
│  ├─ order-list/     order-form/     order-details/     order-status-badge/
│  ├─ stock-movement-list/  stock-movement-form/
│  ├─ dashboard/
│  └─ shared/  alert/  confirm-dialog/  not-found/
├─ model/         category.ts supplier.ts product.ts customer.ts order.ts stock-movement.ts api-error.ts stats.ts
├─ service/       category / supplier / product / customer / order / stock-movement / notification .service.ts
├─ interceptors/  http-error.interceptor.ts
├─ pipes/         stock-status.pipe.ts  order-status-label.pipe.ts
├─ utils/         server-errors.ts  validation-messages.ts
├─ app.routes.ts  app.config.ts
└─ app.ts / app.html / app.css      (shell: sidebar + toasts + <router-outlet>)
```

The **models** mirror the Java classes exactly: `Long`/`int`/`BigDecimal` become `number`,
`LocalDateTime` becomes an ISO `string`, and the enums become string unions
(`OrderStatus`, `MovementType`). Fields that are `@JsonIgnore` on the backend
(`Category.products`, `Customer.orders`, …) are not in the TypeScript interfaces.
Products, orders and stock movements are **sent as DTOs** (`ProductRequest` with
`categoryId` / `supplierIds`, `OrderRequest`, …), never as the entity.

## 6. Course concepts: where to find them

| Requirement | Where | Notes |
|---|---|---|
| **Interpolation** `{{ }}` | every template, e.g. `product-card.component.html` | `{{ product.name }}` |
| **Property binding** `[x]` | `[disabled]="form.invalid \|\| saving()"` in all forms, `[routerLink]`, `[style.width.%]` and `[class.fill-low]` in `product-card` | |
| **Event binding** `(x)` | `(click)`, `(ngSubmit)`, `(change)` on the supplier checkboxes (`product-form`) | |
| **Two-way binding** `[(ngModel)]` | `product-list.component.html` (search + filters), `order-list.component.html` (status / from / to), `order-details` (status select) | `FormsModule` |
| **@if / @for / @empty / @switch** | all templates (`@for … track …`, `@empty` for empty lists) | built-in control flow |
| **ngClass** | `product-card` (red card), `stock-movement-list` (IN/OUT), `alert` (toast type), `order-status-badge` | |
| **ngStyle** | `order-status-badge.component.ts` (cancelled status struck through) | |
| **@Input** | `ProductCardComponent.product`, `OrderStatusBadgeComponent.status`, `ConfirmDialogComponent.message/title/busy`, route params `id` in forms/details | |
| **@Output + EventEmitter** | `ProductCardComponent.selected/edited/deleted` → handled by `ProductListComponent`. `ConfirmDialogComponent.confirmed/cancelled` → used by every list/details page before a delete | |
| **Built-in pipes** | `currency:'TND'`, `date:'dd/MM/yyyy HH:mm'`, `uppercase` (SKU), `lowercase`, `titlecase` (customer names) | |
| **Custom pipes** | `pipes/stock-status.pipe.ts` (`product \| stockStatus` → "Out of stock / Low stock / In stock"), `pipes/order-status-label.pipe.ts` (`PENDING` → "Pending") | both `pure: true`, unit-tested |
| **ngOnInit** | every list / form / details component | loads the data when the component is created |
| **ngOnChanges** | `ProductCardComponent`, `OrderStatusBadgeComponent` | the CSS class / stock gauge is recomputed only when the `@Input` changes (new search result, status updated on the details page) |
| **ngDoCheck** | `OrderFormComponent` | the `FormArray` lines change without any `@Input` change, so `ngOnChanges` cannot see them. `ngDoCheck` recomputes the estimated total |
| **ngOnDestroy** | `ProductListComponent` | the debounced search uses a `Subject` subscription. `destroy$` + `takeUntil` stop it when the page is left (no memory leak, no request for a destroyed component) |
| **Reactive forms + validation** | `*-form.component.ts` | validators mirror the backend annotations: `required` (`@NotBlank`/`@NotNull`), `maxLength(100/150/255/30)` (`@Size`), `email` (`@Email`), `min(0.01)` (`@Positive`), `min(0)` / `min(1)` (`@Min`) |
| **Error messages** | under each field when `touched && invalid` (`utils/validation-messages.ts`) | submit disabled while invalid or saving |
| **Same form for add / edit** | category, supplier, customer, product, stock movement | `id` present → `GET` + `patchValue` + `PUT`, otherwise `POST` |
| **FormArray** | `order-form` | dynamic order lines, live total, stock warning |
| **One service per entity + HttpClient** | `service/*.service.ts` | typed `Observable<T>`, `HttpParams` for query strings |
| **HTTP error handling** | `interceptors/http-error.interceptor.ts`, `utils/server-errors.ts` | see below |

### HTTP error handling

- The interceptor converts every error into a message (toast). It uses `ApiError.message` from
  Spring Boot when present, and for **status 0** it shows "Cannot reach the server. Is the Spring
  Boot API running on port 8080?". It then re-throws the error so each component can react.
- **400** validation: `ApiError.details` (field → message) is copied onto the matching form
  controls (`setErrors({ server })`) and shown under each field (`items[0].quantity` maps to the
  FormArray line).
- **404**: the backend message ("Product with id 99 not found") is shown and the user is sent back
  to the list.
- **409** (duplicate, not enough stock, final order status, data still in use): the message is
  shown in an alert above the form or as a toast. The form keeps what the user typed.
- **UI consistency**: `finalize()` always resets `loading` / `saving` / `deleting`, the confirm
  dialog always closes, a row is removed **only after a 204**, a failed status change puts the
  select back on the real status, and lists offer "Try again" when loading fails.
