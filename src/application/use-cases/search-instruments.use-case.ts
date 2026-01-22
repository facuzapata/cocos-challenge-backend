import { InstrumentRepositoryPort } from '@domain/ports';
import { InstrumentDto } from '../dto';

export class SearchInstrumentsUseCase {
  constructor(
    private readonly instrumentRepository: InstrumentRepositoryPort,
  ) {}

  async execute(search: string): Promise<InstrumentDto[]> {
    const instruments = await this.instrumentRepository.findByTickerOrName(
      search,
    );
    return instruments.map(InstrumentDto.fromDomain);
  }
}
