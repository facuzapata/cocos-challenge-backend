import { Order } from '../entities';
import { OrderSide, OrderStatus, OrderType } from '../enums';
import {
  InsufficientFundsException,
  InsufficientStockException,
  InvalidOrderException,
} from '../exceptions';
import { OrderRepositoryPort, MarketDataPort } from '../ports';

export class OrderValidationService {
  constructor(
    private readonly orderRepository: OrderRepositoryPort,
    private readonly marketDataPort: MarketDataPort,
  ) {}

  /**
   * Valida si una orden de compra puede ser ejecutada
   * basándose en el cash disponible del usuario
   */
  async validateBuyOrder(
    userId: number,
    totalCost: number,
  ): Promise<void> {
    const availableCash = await this.orderRepository.getUserAvailableCash(userId);
    
    if (totalCost > availableCash) {
      throw new InsufficientFundsException(totalCost, availableCash);
    }
  }

  /**
   * Valida si una orden de venta puede ser ejecutada
   * basándose en la cantidad de acciones disponibles
   */
  async validateSellOrder(
    userId: number,
    instrumentId: number,
    quantity: number,
  ): Promise<void> {
    const availableQuantity = await this.orderRepository.getUserInstrumentQuantity(
      userId,
      instrumentId,
    );

    if (quantity > availableQuantity) {
      throw new InsufficientStockException(quantity, availableQuantity);
    }
  }

  /**
   * Valida que una orden LIMIT tenga precio
   */
  validateLimitOrderPrice(type: OrderType, price?: number): void {
    if (type === OrderType.LIMIT && (!price || price <= 0)) {
      throw new InvalidOrderException(
        'Las órdenes LIMIT requieren un precio válido',
      );
    }
  }

  /**
   * Valida que no se envíen quantity y amount simultáneamente
   */
  validateQuantityOrAmount(quantity?: number, amount?: number): void {
    if (quantity && amount) {
      throw new InvalidOrderException(
        'No se puede enviar quantity y amount simultáneamente',
      );
    }

    if (!quantity && !amount) {
      throw new InvalidOrderException(
        'Debe especificar quantity o amount',
      );
    }
  }

  /**
   * Calcula la cantidad de acciones basándose en el monto total
   * No admite fracciones
   */
  async calculateQuantityFromAmount(
    instrumentId: number,
    amount: number,
  ): Promise<number> {
    const price = await this.marketDataPort.getLatestPriceByInstrumentId(instrumentId);
    
    if (price <= 0) {
      throw new InvalidOrderException('Precio de mercado inválido');
    }

    return Math.floor(amount / price);
  }
}
