import { Instrument } from '@domain/entities';

export class InstrumentDto {
  constructor(
    public readonly id: number,
    public readonly ticker: string,
    public readonly name: string,
    public readonly type: string,
  ) {}

  static fromDomain(instrument: Instrument): InstrumentDto {
    return new InstrumentDto(
      instrument.id,
      instrument.ticker,
      instrument.name,
      instrument.type,
    );
  }
}
