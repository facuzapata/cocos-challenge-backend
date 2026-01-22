import { OrderSide, OrderType, OrderStatus } from '../enums';

export class Order {
  constructor(
    public readonly id: number,
    public readonly instrumentId: number,
    public readonly userId: number,
    public readonly side: OrderSide,
    public readonly size: number,
    public readonly price: number,
    public readonly type: OrderType,
    public readonly status: OrderStatus,
    public readonly datetime: Date,
  ) {}

  static create(params: {
    id: number;
    instrumentId: number;
    userId: number;
    side: OrderSide;
    size: number;
    price: number;
    type: OrderType;
    status: OrderStatus;
    datetime?: Date;
  }): Order {
    return new Order(
      params.id,
      params.instrumentId,
      params.userId,
      params.side,
      params.size,
      params.price,
      params.type,
      params.status,
      params.datetime || new Date(),
    );
  }

  isExecuted(): boolean {
    return this.status === OrderStatus.FILLED;
  }

  isBuy(): boolean {
    return this.side === OrderSide.BUY;
  }

  isSell(): boolean {
    return this.side === OrderSide.SELL;
  }

  isCashIn(): boolean {
    return this.side === OrderSide.CASH_IN;
  }

  isCashOut(): boolean {
    return this.side === OrderSide.CASH_OUT;
  }
}
