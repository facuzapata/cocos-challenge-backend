import { Order } from '../entities';
import { OrderType, OrderStatus } from '../enums';
import { MarketDataPort } from '../ports';

export class OrderExecutionService {
  constructor(private readonly marketDataPort: MarketDataPort) {}

  /**
   * Determina el estado inicial de una orden basándose en su tipo
   */
  determineOrderStatus(type: OrderType): OrderStatus {
    return type === OrderType.MARKET ? OrderStatus.FILLED : OrderStatus.NEW;
  }

  /**
   * Obtiene el precio de ejecución para una orden
   * - MARKET: usa el último precio de mercado
   * - LIMIT: usa el precio especificado por el usuario
   */
  async getExecutionPrice(
    type: OrderType,
    instrumentId: number,
    limitPrice?: number,
  ): Promise<number> {
    if (type === OrderType.MARKET) {
      return await this.marketDataPort.getLatestPriceByInstrumentId(instrumentId);
    }
    
    return limitPrice || 0;
  }
}
