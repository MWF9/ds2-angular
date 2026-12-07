import { Customer } from './customer';
import { Product } from './product';

/** Same values as the Java enum com.mwf9.projet.model.OrderStatus. */
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export const ORDER_STATUSES: OrderStatus[] = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

/** An order in one of these statuses can no longer change (the backend answers 409). */
export const FINAL_STATUSES: OrderStatus[] = ['DELIVERED', 'CANCELLED'];

/** Mirrors model.OrderItem (the back-reference "order" is @JsonIgnore). */
export interface OrderItem {
  id?: number;
  quantity: number; // int, >= 1
  unitPrice: number; // BigDecimal, price at order time
  product: Product;
}

/** Mirrors model.CustomerOrder. orderDate is a LocalDateTime → ISO string without timezone. */
export interface CustomerOrder {
  id?: number;
  orderDate: string;
  status: OrderStatus;
  totalAmount: number; // BigDecimal
  customer: Customer;
  items: OrderItem[];
}

/** dto.OrderItemRequest */
export interface OrderItemRequest {
  productId: number;
  quantity: number; // >= 1
}

/** dto.OrderRequest — body of POST /api/orders */
export interface OrderRequest {
  customerId: number;
  items: OrderItemRequest[]; // at least one
}

/** dto.StatusUpdateRequest — body of PUT /api/orders/{id}/status */
export interface StatusUpdateRequest {
  status: OrderStatus;
}
