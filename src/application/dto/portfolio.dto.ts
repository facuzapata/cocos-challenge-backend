import { Portfolio, Position } from '@domain/entities';

export class PositionDto {
  constructor(
    public readonly ticker: string,
    public readonly name: string,
    public readonly quantity: number,
    public readonly marketValue: number,
    public readonly dailyReturn: number,
  ) {}

  static fromDomain(position: Position): PositionDto {
    return new PositionDto(
      position.ticker,
      position.instrumentName,
      position.quantity,
      position.marketValue,
      position.dailyReturn,
    );
  }
}

export class PortfolioDto {
  constructor(
    public readonly totalValue: number,
    public readonly availableCash: number,
    public readonly positions: PositionDto[],
  ) {}

  static fromDomain(portfolio: Portfolio): PortfolioDto {
    return new PortfolioDto(
      portfolio.totalValue,
      portfolio.availableCash,
      portfolio.positions.map(PositionDto.fromDomain),
    );
  }
}
