import { Injectable } from '@nestjs/common';
import { Order } from '@domain/entities';
import { OrderSide, OrderType, OrderStatus } from '@domain/enums';
import { OrderRepositoryPort } from '@domain/ports';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class OrderRepositoryAdapter implements OrderRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: number): Promise<Order | null> {
    const orderModel = await this.prisma.order.findUnique({
      where: { id },
    });

    return orderModel ? this.toDomain(orderModel) : null;
  }

  async findByUserId(userId: number): Promise<Order[]> {
    const orders = await this.prisma.order.findMany({
      where: { userId },
      orderBy: { datetime: 'desc' },
    });

    return orders.map(this.toDomain);
  }

  async findFilledOrdersByUserId(userId: number): Promise<Order[]> {
    const orders = await this.prisma.order.findMany({
      where: {
        userId,
        status: OrderStatus.FILLED,
      },
      include: {
        instrument: true,
      },
      orderBy: { datetime: 'asc' },
    });

    return orders.map((order) => ({
      ...this.toDomain(order),
      instrument: order.instrument,
    })) as any;
  }

  async findFilledOrdersByUserAndInstrument(
    userId: number,
    instrumentId: number,
  ): Promise<Order[]> {
    const orders = await this.prisma.order.findMany({
      where: {
        userId,
        instrumentId,
        status: OrderStatus.FILLED,
      },
    });

    return orders.map(this.toDomain);
  }

  async save(order: Order): Promise<Order> {
    const created = await this.prisma.order.create({
      data: {
        instrumentId: order.instrumentId,
        userId: order.userId,
        side: order.side,
        size: order.size,
        price: order.price,
        type: order.type,
        status: order.status,
        datetime: order.datetime,
      },
    });

    return this.toDomain(created);
  }

  async getUserAvailableCash(userId: number): Promise<number> {
    const filledOrders = await this.prisma.order.findMany({
      where: {
        userId,
        status: OrderStatus.FILLED,
      },
    });

    return filledOrders.reduce((cash, order) => {
      const price = Number(order.price);
      const size = order.size;

      if (order.side === OrderSide.CASH_IN) {
        return cash + size;
      }
      if (order.side === OrderSide.CASH_OUT) {
        return cash - size;
      }
      if (order.side === OrderSide.BUY) {
        return cash - size * price;
      }
      if (order.side === OrderSide.SELL) {
        return cash + size * price;
      }
      return cash;
    }, 0);
  }

  async getUserInstrumentQuantity(
    userId: number,
    instrumentId: number,
  ): Promise<number> {
    const filledOrders = await this.prisma.order.findMany({
      where: {
        userId,
        instrumentId,
        status: OrderStatus.FILLED,
        side: {
          in: [OrderSide.BUY, OrderSide.SELL],
        },
      },
    });

    return filledOrders.reduce((quantity, order) => {
      if (order.side === OrderSide.BUY) {
        return quantity + order.size;
      }
      if (order.side === OrderSide.SELL) {
        return quantity - order.size;
      }
      return quantity;
    }, 0);
  }

  private toDomain(model: any): Order {
    return Order.create({
      id: model.id,
      instrumentId: model.instrumentId,
      userId: model.userId,
      side: model.side as OrderSide,
      size: model.size,
      price: Number(model.price),
      type: model.type as OrderType,
      status: model.status as OrderStatus,
      datetime: model.datetime,
    });
  }
}
