import { OrderExecutionService } from './order-execution.service';
import { MarketDataPort } from '../ports';
import { OrderType, OrderStatus } from '../enums';

describe('OrderExecutionService', () => {
  let service: OrderExecutionService;
  let marketDataPort: jest.Mocked<MarketDataPort>;

  const MOCK_INSTRUMENT_ID = 1;
  const MOCK_MARKET_PRICE = 150.50;
  const MOCK_LIMIT_PRICE = 145.00;

  beforeEach(() => {
    // Mock market data port
    marketDataPort = {
      getLatestByInstrumentId: jest.fn(),
      getLatestPriceByInstrumentId: jest.fn(),
    } as jest.Mocked<MarketDataPort>;

    service = new OrderExecutionService(marketDataPort);
  });

  describe('determineOrderStatus', () => {
    it('should return FILLED status for MARKET orders', () => {
      // Act
      const status = service.determineOrderStatus(OrderType.MARKET);

      // Assert
      expect(status).toBe(OrderStatus.FILLED);
    });

    it('should return NEW status for LIMIT orders', () => {
      // Act
      const status = service.determineOrderStatus(OrderType.LIMIT);

      // Assert
      expect(status).toBe(OrderStatus.NEW);
    });
  });

  describe('getExecutionPrice', () => {
    describe('MARKET orders', () => {
      it('should return latest market price for MARKET order', async () => {
        // Arrange
        marketDataPort.getLatestPriceByInstrumentId.mockResolvedValue(MOCK_MARKET_PRICE);

        // Act
        const price = await service.getExecutionPrice(
          OrderType.MARKET,
          MOCK_INSTRUMENT_ID,
        );

        // Assert
        expect(marketDataPort.getLatestPriceByInstrumentId).toHaveBeenCalledWith(
          MOCK_INSTRUMENT_ID,
        );
        expect(price).toBe(MOCK_MARKET_PRICE);
      });

      it('should ignore limit price parameter for MARKET orders', async () => {
        // Arrange
        marketDataPort.getLatestPriceByInstrumentId.mockResolvedValue(MOCK_MARKET_PRICE);

        // Act
        const price = await service.getExecutionPrice(
          OrderType.MARKET,
          MOCK_INSTRUMENT_ID,
          MOCK_LIMIT_PRICE, // Este parámetro debería ser ignorado
        );

        // Assert
        expect(price).toBe(MOCK_MARKET_PRICE);
        expect(price).not.toBe(MOCK_LIMIT_PRICE);
      });

      it('should propagate errors from market data port', async () => {
        // Arrange
        const error = new Error('Market data unavailable');
        marketDataPort.getLatestPriceByInstrumentId.mockRejectedValue(error);

        // Act & Assert
        await expect(
          service.getExecutionPrice(OrderType.MARKET, MOCK_INSTRUMENT_ID),
        ).rejects.toThrow('Market data unavailable');
      });
    });

    describe('LIMIT orders', () => {
      it('should return limit price for LIMIT order', async () => {
        // Act
        const price = await service.getExecutionPrice(
          OrderType.LIMIT,
          MOCK_INSTRUMENT_ID,
          MOCK_LIMIT_PRICE,
        );

        // Assert
        expect(price).toBe(MOCK_LIMIT_PRICE);
        expect(marketDataPort.getLatestPriceByInstrumentId).not.toHaveBeenCalled();
      });

      it('should return 0 when limit price is not provided', async () => {
        // Act
        const price = await service.getExecutionPrice(
          OrderType.LIMIT,
          MOCK_INSTRUMENT_ID,
        );

        // Assert
        expect(price).toBe(0);
        expect(marketDataPort.getLatestPriceByInstrumentId).not.toHaveBeenCalled();
      });

      it('should handle decimal limit prices', async () => {
        // Arrange
        const decimalPrice = 123.456;

        // Act
        const price = await service.getExecutionPrice(
          OrderType.LIMIT,
          MOCK_INSTRUMENT_ID,
          decimalPrice,
        );

        // Assert
        expect(price).toBe(decimalPrice);
      });

      it('should handle zero limit price', async () => {
        // Act
        const price = await service.getExecutionPrice(
          OrderType.LIMIT,
          MOCK_INSTRUMENT_ID,
          0,
        );

        // Assert
        expect(price).toBe(0);
      });
    });
  });
});
