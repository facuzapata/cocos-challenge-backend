import { Order } from '@domain/entities';
import { OrderSide, OrderStatus, OrderType } from '@domain/enums';
import {
  InsufficientFundsException,
  InsufficientStockException,
} from '@domain/exceptions';
import {
  OrderRepositoryPort,
  MarketDataPort,
  InstrumentRepositoryPort,
} from '@domain/ports';
import {
  OrderValidationService,
  OrderExecutionService,
} from '@domain/services';
import { CreateOrderCommand } from '../commands';
import { OrderResult } from '../dto';

export class CreateOrderUseCase {
  private readonly validationService: OrderValidationService;
  private readonly executionService: OrderExecutionService;

  constructor(
    private readonly orderRepository: OrderRepositoryPort,
    private readonly marketDataPort: MarketDataPort,
    private readonly instrumentRepository: InstrumentRepositoryPort,
  ) {
    this.validationService = new OrderValidationService(
      orderRepository,
      marketDataPort,
    );
    this.executionService = new OrderExecutionService(marketDataPort);
  }

  async execute(command: CreateOrderCommand): Promise<OrderResult> {
    try {
      // 1. Validar que quantity o amount estén presentes (no ambos)
      this.validationService.validateQuantityOrAmount(
        command.quantity,
        command.amount,
      );

      // 2. Validar precio para órdenes LIMIT
      this.validationService.validateLimitOrderPrice(
        command.type,
        command.price,
      );

      // 3. Calcular cantidad si se envió amount
      const quantity = command.quantity
        ? command.quantity
        : await this.validationService.calculateQuantityFromAmount(
            command.instrumentId,
            command.amount!,
          );

      // 4. Obtener precio de ejecución
      const executionPrice = await this.executionService.getExecutionPrice(
        command.type,
        command.instrumentId,
        command.price,
      );

      // 5. Determinar estado inicial
      let status = this.executionService.determineOrderStatus(command.type);

      // 6. Validar fondos/acciones según side
      const totalCost = quantity * executionPrice;

      if (command.side === OrderSide.BUY) {
        try {
          await this.validationService.validateBuyOrder(
            command.userId,
            totalCost,
          );
        } catch (error) {
          if (error instanceof InsufficientFundsException) {
            status = OrderStatus.REJECTED;
          } else {
            throw error;
          }
        }
      } else if (command.side === OrderSide.SELL) {
        try {
          await this.validationService.validateSellOrder(
            command.userId,
            command.instrumentId,
            quantity,
          );
        } catch (error) {
          if (error instanceof InsufficientStockException) {
            status = OrderStatus.REJECTED;
          } else {
            throw error;
          }
        }
      }

      // 7. Crear y persistir orden
      const order = Order.create({
        id: 0, // Se asignará en DB
        instrumentId: command.instrumentId,
        userId: command.userId,
        side: command.side,
        size: quantity,
        price: executionPrice,
        type: command.type,
        status: status,
      });

      const savedOrder = await this.orderRepository.save(order);

      return OrderResult.fromDomain(savedOrder);
    } catch (error) {
      throw error;
    }
  }
}
