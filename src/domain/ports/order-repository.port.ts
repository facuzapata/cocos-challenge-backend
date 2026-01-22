import { Order } from '../entities';
import { OrderSide, OrderType } from '../enums';

export interface OrderRepositoryPort {
  findById(id: number): Promise<Order | null>;
  findByUserId(userId: number): Promise<Order[]>;
  findFilledOrdersByUserId(userId: number): Promise<Order[]>;
  findFilledOrdersByUserAndInstrument(
    userId: number,
    instrumentId: number,
  ): Promise<Order[]>;
  save(order: Order): Promise<Order>;
  getUserAvailableCash(userId: number): Promise<number>;
  getUserInstrumentQuantity(
    userId: number,
    instrumentId: number,
  ): Promise<number>;
}
