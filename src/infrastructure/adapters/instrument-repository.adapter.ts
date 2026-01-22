import { Injectable } from '@nestjs/common';
import { Instrument } from '@domain/entities';
import { InstrumentType } from '@domain/enums';
import { InstrumentRepositoryPort } from '@domain/ports';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class InstrumentRepositoryAdapter implements InstrumentRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: number): Promise<Instrument | null> {
    const instrument = await this.prisma.instrument.findUnique({
      where: { id }, 
    });

    return instrument ? this.toDomain(instrument) : null;
  }

  async findByTickerOrName(search: string): Promise<Instrument[]> {
    const instruments = await this.prisma.instrument.findMany({
      where: {
        OR: [
          { ticker: { contains: search, mode: 'insensitive' } },
          { name: { contains: search, mode: 'insensitive' } },
        ],
      },
    });

    return instruments.map(this.toDomain);
  }

  private toDomain(model: any): Instrument {
    return new Instrument(
      model.id,
      model.ticker,
      model.name,
      model.type as InstrumentType,
    );
  }
}
