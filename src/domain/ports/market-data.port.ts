import { MarketData } from '../entities';

export interface MarketDataPort {
  getLatestByInstrumentId(instrumentId: number): Promise<MarketData | null>;
  getLatestPriceByInstrumentId(instrumentId: number): Promise<number>;
}
