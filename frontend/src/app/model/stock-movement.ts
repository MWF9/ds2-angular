import { Product } from './product';

/** Same values as the Java enum com.mwf9.projet.model.MovementType. */
export type MovementType = 'IN' | 'OUT';

/** Mirrors model.StockMovement. movementDate is a LocalDateTime → ISO string. */
export interface StockMovement {
  id?: number;
  type: MovementType;
  quantity: number; // int
  movementDate: string;
  reason?: string | null;
  product: Product;
}

/** dto.StockMovementRequest — body of POST /api/stock-movements */
export interface StockMovementRequest {
  productId: number;
  type: MovementType;
  quantity: number; // >= 1
  reason?: string | null;
}

/** dto.ReasonUpdateRequest — body of PUT /api/stock-movements/{id} (only the reason can change) */
export interface ReasonUpdateRequest {
  reason: string; // @NotBlank
}
