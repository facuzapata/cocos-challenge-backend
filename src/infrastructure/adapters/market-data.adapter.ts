import { Injectable } from '@nestjs/common';
import { MarketData } from '@domain/entities';
import { MarketDataPort } from '@domain/ports';
import { MarketDataNotFoundException } from '@domain/exceptions';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class MarketDataAdapter implements MarketDataPort {
  constructor(private readonly prisma: PrismaService) {}

  async getLatestByInstrumentId(instrumentId: number): Promise<MarketData | null> {
    const marketDataModel = await this.prisma.marketData.findFirst({
      where: { instrumentId },
      orderBy: { date: 'desc' },
    });

    return marketDataModel ? this.toDomain(marketDataModel) : null;
  }

  async getLatestPriceByInstrumentId(instrumentId: number): Promise<number> {
    const marketData = await this.getLatestByInstrumentId(instrumentId);
    
    if (!marketData) {
      throw new MarketDataNotFoundException(instrumentId);
    }

    return marketData.close;
  }

  private toDomain(model: any): MarketData {
    return new MarketData(
      model.instrumentId,
      Number(model.high || 0),
      Number(model.low || 0),
      Number(model.open || 0),
      Number(model.close),
      Number(model.previousClose),
      model.date || new Date(),
    );
  }
}
