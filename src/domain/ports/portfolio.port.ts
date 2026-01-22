import { Portfolio } from '../entities';

export interface PortfolioPort {
  getPortfolioByUserId(userId: number): Promise<Portfolio>;
}
