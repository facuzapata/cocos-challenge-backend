import { OrderSide, OrderType } from '@domain/enums';

export class CreateOrderCommand {
  constructor(
    public readonly userId: number,
    public readonly instrumentId: number,
    public readonly side: OrderSide,
    public readonly type: OrderType,
    public readonly quantity?: number,
    public readonly amount?: number,
    public readonly price?: number,
  ) {}
}
