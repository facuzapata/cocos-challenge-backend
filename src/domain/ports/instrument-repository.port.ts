import { Instrument } from '../entities';

export interface InstrumentRepositoryPort {
  findById(id: number): Promise<Instrument | null>;
  findByTickerOrName(search: string): Promise<Instrument[]>;
}
