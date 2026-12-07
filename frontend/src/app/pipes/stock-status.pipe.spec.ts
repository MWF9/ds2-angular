import { StockStatusPipe } from './stock-status.pipe';
import { OrderStatusLabelPipe } from './order-status-label.pipe';

describe('custom pipes', () => {
  const stock = new StockStatusPipe();

  it('labels stock levels like the backend low-stock rule', () => {
    expect(stock.transform({ stockQuantity: 0, reorderLevel: 5 })).toBe('Out of stock');
    expect(stock.transform({ stockQuantity: 5, reorderLevel: 5 })).toBe('Low stock');
    expect(stock.transform({ stockQuantity: 6, reorderLevel: 5 })).toBe('In stock');
  });

  it('turns an order status into a label', () => {
    expect(new OrderStatusLabelPipe().transform('CANCELLED')).toBe('Cancelled');
  });
});
