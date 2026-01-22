import { Order } from '@domain/entities';
import { OrderStatus } from '@domain/enums';

export class OrderResult {
  constructor(
    public readonly id: number,
    public readonly instrumentId: number,
    public readonly side: string,
    public readonly size: number,
    public readonly price: number,
    public readonly type: string,
    public readonly status: OrderStatus,
    public readonly datetime: Date,
  ) {}

  static fromDomain(order: Order): OrderResult {
    return new OrderResult(
      order.id,
      order.instrumentId,
      order.side,
      order.size,
      order.price,
      order.type,
      order.status,
      order.datetime,
    );
  }
}
