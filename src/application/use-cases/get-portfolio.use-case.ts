import { PortfolioPort } from '@domain/ports';
import { PortfolioDto } from '../dto';

export class GetPortfolioUseCase {
  constructor(private readonly portfolioPort: PortfolioPort) {}

  async execute(userId: number): Promise<PortfolioDto> {
    const portfolio = await this.portfolioPort.getPortfolioByUserId(userId);
    return PortfolioDto.fromDomain(portfolio);
  }
}
