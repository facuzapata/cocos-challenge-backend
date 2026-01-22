import { Portfolio, Position } from '../entities';
import { OrderRepositoryPort, MarketDataPort } from '../ports';
import { OrderSide, InstrumentType } from '../enums';

export class PortfolioCalculationService {
  constructor(
    private readonly orderRepository: OrderRepositoryPort,
    private readonly marketDataPort: MarketDataPort,
  ) {}

  /**
   * Calcula el portfolio completo de un usuario
   * El portfolio NO se persiste, se deriva de las órdenes FILLED
   */
  async calculatePortfolio(userId: number): Promise<Portfolio> {
    const filledOrders = await this.orderRepository.findFilledOrdersByUserId(userId);

    // Calcular cash disponible
    const availableCash = this.calculateAvailableCash(filledOrders);

    // Agrupar órdenes por instrumento
    const instrumentPositions = this.groupOrdersByInstrument(filledOrders);

    // Calcular posiciones con market data
    const positions = await this.calculatePositions(instrumentPositions);

    // Calcular valor total del portfolio
    const totalValue = availableCash + this.sumPositionsValue(positions);

    return new Portfolio(totalValue, availableCash, positions);
  }

  private calculateAvailableCash(orders: any[]): number {
    return orders.reduce((cash, order) => {
      if (order.side === OrderSide.CASH_IN) {
        return cash + order.size;
      }
      if (order.side === OrderSide.CASH_OUT) {
        return cash - order.size;
      }
      if (order.side === OrderSide.BUY) {
        return cash - order.size * order.price;
      }
      if (order.side === OrderSide.SELL) {
        return cash + order.size * order.price;
      }
      return cash;
    }, 0);
  }

  private groupOrdersByInstrument(orders: any[]): Map<number, any[]> {
    const grouped = new Map<number, any[]>();

    orders.forEach((order) => {
      // Solo considerar BUY y SELL para posiciones de instrumentos
      if (order.side === OrderSide.BUY || order.side === OrderSide.SELL) {
        const existing = grouped.get(order.instrumentId) || [];
        grouped.set(order.instrumentId, [...existing, order]);
      }
    });

    return grouped;
  }

  private async calculatePositions(
    instrumentPositions: Map<number, any[]>,
  ): Promise<Position[]> {
    const positions: Position[] = [];

    for (const [instrumentId, orders] of instrumentPositions.entries()) {
      const quantity = this.calculateNetQuantity(orders);

      // Solo mostrar posiciones con cantidad > 0
      if (quantity > 0) {
        const marketData = await this.marketDataPort.getLatestByInstrumentId(instrumentId);
        
        if (marketData) {
          const marketValue = quantity * marketData.close;
          const dailyReturn = marketData.getDailyReturn();

          // Asumiendo que orders tiene la relación con instrument cargada
          const instrument = orders[0].instrument;

          positions.push(
            new Position(
              instrument.ticker,
              instrument.name,
              quantity,
              marketValue,
              dailyReturn,
            ),
          );
        }
      }
    }

    return positions;
  }

  private calculateNetQuantity(orders: any[]): number {
    return orders.reduce((total, order) => {
      if (order.side === OrderSide.BUY) {
        return total + order.size;
      }
      if (order.side === OrderSide.SELL) {
        return total - order.size;
      }
      return total;
    }, 0);
  }

  private sumPositionsValue(positions: Position[]): number {
    return positions.reduce((sum, pos) => sum + pos.marketValue, 0);
  }
}
