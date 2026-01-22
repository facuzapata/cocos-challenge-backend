import { Injectable } from '@nestjs/common';
import { Portfolio } from '@domain/entities';
import { PortfolioPort } from '@domain/ports';
import { PortfolioCalculationService } from '@domain/services';
import { OrderRepositoryAdapter } from './order-repository.adapter';
import { MarketDataAdapter } from './market-data.adapter';

@Injectable()
export class PortfolioAdapter implements PortfolioPort {
  private readonly portfolioService: PortfolioCalculationService;

  constructor(
    private readonly orderRepository: OrderRepositoryAdapter,
    private readonly marketDataPort: MarketDataAdapter,
  ) {
    this.portfolioService = new PortfolioCalculationService(
      orderRepository,
      marketDataPort,
    );
  }

  async getPortfolioByUserId(userId: number): Promise<Portfolio> {
    return this.portfolioService.calculatePortfolio(userId);
  }
}
