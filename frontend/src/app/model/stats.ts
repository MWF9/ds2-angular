/** dto.CustomerSpending — GET /api/orders/stats/top-customers */
export interface CustomerSpending {
  customerId: number;
  firstName: string;
  lastName: string;
  totalSpent: number; // BigDecimal
}

/** dto.ProductSales — GET /api/orders/stats/best-sellers */
export interface ProductSales {
  productId: number;
  productName: string;
  totalSold: number; // Long
}
