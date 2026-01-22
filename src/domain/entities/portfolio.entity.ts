import { Position } from './position.entity';

export class Portfolio {
  constructor(
    public readonly totalValue: number,
    public readonly availableCash: number,
    public readonly positions: Position[],
  ) {}
}
