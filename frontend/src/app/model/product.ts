import { Category } from './category';
import { Supplier } from './supplier';

/** What GET /api/products returns (mirrors com.mwf9.projet.model.Product). */
export interface Product {
  id?: number; // Long
  name: string;
  sku: string; // unique
  price: number; // BigDecimal, > 0
  stockQuantity: number; // int, >= 0
  reorderLevel: number; // int, >= 0
  category: Category;
  suppliers: Supplier[];
}

/** What POST/PUT /api/products expects (mirrors dto.ProductRequest): ids instead of nested objects. */
export interface ProductRequest {
  name: string;
  sku: string;
  price: number;
  stockQuantity: number;
  reorderLevel: number;
  categoryId: number;
  supplierIds: number[];
}
