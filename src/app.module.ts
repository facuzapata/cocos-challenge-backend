import { Module } from '@nestjs/common';
import { PrismaService } from './infrastructure/database/prisma.service';
import {
  UserRepositoryAdapter,
  OrderRepositoryAdapter,
  MarketDataAdapter,
  InstrumentRepositoryAdapter,
  PortfolioAdapter,
} from './infrastructure/adapters';
import {
  CreateUserUseCase,
  CreateOrderUseCase,
  GetPortfolioUseCase,
  SearchInstrumentsUseCase,
} from '@application/use-cases';
import {
  UsersController,
  OrdersController,
  PortfolioController,
  InstrumentsController,
} from './infrastructure/http/controllers';
import { APP_FILTER } from '@nestjs/core';
import { DomainExceptionFilter } from './infrastructure/http/filters/domain-exception.filter';

@Module({
  controllers: [
    UsersController,
    OrdersController,
    PortfolioController,
    InstrumentsController,
  ],
  providers: [
    PrismaService,
    // Adapters (implementaciones de ports)
    UserRepositoryAdapter,
    OrderRepositoryAdapter,
    MarketDataAdapter,
    InstrumentRepositoryAdapter,
    PortfolioAdapter,
    // Aliases para inyección por nombre
    {
      provide: 'UserRepositoryPort',
      useExisting: UserRepositoryAdapter,
    },
    {
      provide: 'OrderRepositoryPort',
      useExisting: OrderRepositoryAdapter,
    },
    {
      provide: 'MarketDataPort',
      useExisting: MarketDataAdapter,
    },
    {
      provide: 'InstrumentRepositoryPort',
      useExisting: InstrumentRepositoryAdapter,
    },
    {
      provide: 'PortfolioPort',
      useExisting: PortfolioAdapter,
    },
    // Use Cases
    {
      provide: CreateUserUseCase,
      useFactory: (userRepo: UserRepositoryAdapter) => {
        return new CreateUserUseCase(userRepo);
      },
      inject: [UserRepositoryAdapter],
    },
    {
      provide: CreateOrderUseCase,
      useFactory: (
        orderRepo: OrderRepositoryAdapter,
        marketData: MarketDataAdapter,
        instrumentRepo: InstrumentRepositoryAdapter,
      ) => {
        return new CreateOrderUseCase(orderRepo, marketData, instrumentRepo);
      },
      inject: [
        OrderRepositoryAdapter,
        MarketDataAdapter,
        InstrumentRepositoryAdapter,
      ],
    },
    {
      provide: GetPortfolioUseCase,
      useFactory: (portfolioPort: PortfolioAdapter) => {
        return new GetPortfolioUseCase(portfolioPort);
      },
      inject: [PortfolioAdapter],
    },
    {
      provide: SearchInstrumentsUseCase,
      useFactory: (instrumentRepo: InstrumentRepositoryAdapter) => {
        return new SearchInstrumentsUseCase(instrumentRepo);
      },
      inject: [InstrumentRepositoryAdapter],
    },
    // Global exception filter
    {
      provide: APP_FILTER,
      useClass: DomainExceptionFilter,
    },
  ],
})
export class AppModule {}
