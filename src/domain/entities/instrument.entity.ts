import { InstrumentType } from '../enums';

export class Instrument {
  constructor(
    public readonly id: number,
    public readonly ticker: string,
    public readonly name: string,
    public readonly type: InstrumentType,
  ) {}
}
