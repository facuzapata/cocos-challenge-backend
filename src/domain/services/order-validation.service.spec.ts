import { OrderValidationService } from './order-validation.service';
import { OrderRepositoryPort, MarketDataPort } from '../ports';
import { OrderType } from '../enums';
import {
  InsufficientFundsException,
  InsufficientStockException,
  InvalidOrderException,
} from '../exceptions';

describe('OrderValidationService', () => {
  let service: OrderValidationService;
  let orderRepository: jest.Mocked<OrderRepositoryPort>;
  let marketDataPort: jest.Mocked<MarketDataPort>;

  const MOCK_USER_ID = 1;
  const MOCK_INSTRUMENT_ID = 1;

  beforeEach(() => {
    // Mock repositories
    orderRepository = {
      findById: jest.fn(),
      findByUserId: jest.fn(),
      findFilledOrdersByUserId: jest.fn(),
      findFilledOrdersByUserAndInstrument: jest.fn(),
      save: jest.fn(),
      getUserAvailableCash: jest.fn(),
      getUserInstrumentQuantity: jest.fn(),
    } as jest.Mocked<OrderRepositoryPort>;

    marketDataPort = {
      getLatestByInstrumentId: jest.fn(),
      getLatestPriceByInstrumentId: jest.fn(),
    } as jest.Mocked<MarketDataPort>;

    service = new OrderValidationService(orderRepository, marketDataPort);
  });

  describe('validateBuyOrder', () => {
    it('should pass validation when user has sufficient cash', async () => {
      // Arrange
      const totalCost = 1000;
      const availableCash = 5000;
      orderRepository.getUserAvailableCash.mockResolvedValue(availableCash);

      // Act & Assert
      await expect(
        service.validateBuyOrder(MOCK_USER_ID, totalCost),
      ).resolves.not.toThrow();
      expect(orderRepository.getUserAvailableCash).toHaveBeenCalledWith(MOCK_USER_ID);
    });

    it('should pass validation when cost equals available cash', async () => {
      // Arrange
      const totalCost = 5000;
      const availableCash = 5000;
      orderRepository.getUserAvailableCash.mockResolvedValue(availableCash);

      // Act & Assert
      await expect(
        service.validateBuyOrder(MOCK_USER_ID, totalCost),
      ).resolves.not.toThrow();
    });

    it('should throw InsufficientFundsException when user has insufficient cash', async () => {
      // Arrange
      const totalCost = 10000;
      const availableCash = 5000;
      orderRepository.getUserAvailableCash.mockResolvedValue(availableCash);

      // Act & Assert
      await expect(
        service.validateBuyOrder(MOCK_USER_ID, totalCost),
      ).rejects.toThrow(InsufficientFundsException);
      await expect(
        service.validateBuyOrder(MOCK_USER_ID, totalCost),
      ).rejects.toThrow('Fondos insuficientes. Requerido: $10000, Disponible: $5000');
    });

    it('should throw when user has zero cash', async () => {
      // Arrange
      const totalCost = 100;
      const availableCash = 0;
      orderRepository.getUserAvailableCash.mockResolvedValue(availableCash);

      // Act & Assert
      await expect(
        service.validateBuyOrder(MOCK_USER_ID, totalCost),
      ).rejects.toThrow(InsufficientFundsException);
    });
  });

  describe('validateSellOrder', () => {
    it('should pass validation when user has sufficient stock', async () => {
      // Arrange
      const quantity = 10;
      const availableQuantity = 50;
      orderRepository.getUserInstrumentQuantity.mockResolvedValue(availableQuantity);

      // Act & Assert
      await expect(
        service.validateSellOrder(MOCK_USER_ID, MOCK_INSTRUMENT_ID, quantity),
      ).resolves.not.toThrow();
      expect(orderRepository.getUserInstrumentQuantity).toHaveBeenCalledWith(
        MOCK_USER_ID,
        MOCK_INSTRUMENT_ID,
      );
    });

    it('should pass validation when quantity equals available stock', async () => {
      // Arrange
      const quantity = 50;
      const availableQuantity = 50;
      orderRepository.getUserInstrumentQuantity.mockResolvedValue(availableQuantity);

      // Act & Assert
      await expect(
        service.validateSellOrder(MOCK_USER_ID, MOCK_INSTRUMENT_ID, quantity),
      ).resolves.not.toThrow();
    });

    it('should throw InsufficientStockException when user has insufficient stock', async () => {
      // Arrange
      const quantity = 100;
      const availableQuantity = 50;
      orderRepository.getUserInstrumentQuantity.mockResolvedValue(availableQuantity);

      // Act & Assert
      await expect(
        service.validateSellOrder(MOCK_USER_ID, MOCK_INSTRUMENT_ID, quantity),
      ).rejects.toThrow(InsufficientStockException);
      await expect(
        service.validateSellOrder(MOCK_USER_ID, MOCK_INSTRUMENT_ID, quantity),
      ).rejects.toThrow('Acciones insuficientes. Requerido: 100, Disponible: 50');
    });

    it('should throw when user has zero stock', async () => {
      // Arrange
      const quantity = 10;
      const availableQuantity = 0;
      orderRepository.getUserInstrumentQuantity.mockResolvedValue(availableQuantity);

      // Act & Assert
      await expect(
        service.validateSellOrder(MOCK_USER_ID, MOCK_INSTRUMENT_ID, quantity),
      ).rejects.toThrow(InsufficientStockException);
    });
  });

  describe('validateLimitOrderPrice', () => {
    it('should pass validation for LIMIT order with valid price', () => {
      // Act & Assert
      expect(() => {
        service.validateLimitOrderPrice(OrderType.LIMIT, 100);
      }).not.toThrow();
    });

    it('should pass validation for MARKET order without price', () => {
      // Act & Assert
      expect(() => {
        service.validateLimitOrderPrice(OrderType.MARKET);
      }).not.toThrow();
    });

    it('should pass validation for MARKET order even with price', () => {
      // Act & Assert
      expect(() => {
        service.validateLimitOrderPrice(OrderType.MARKET, 100);
      }).not.toThrow();
    });

    it('should throw InvalidOrderException for LIMIT order without price', () => {
      // Act & Assert
      expect(() => {
        service.validateLimitOrderPrice(OrderType.LIMIT);
      }).toThrow(InvalidOrderException);
      expect(() => {
        service.validateLimitOrderPrice(OrderType.LIMIT);
      }).toThrow('Las órdenes LIMIT requieren un precio válido');
    });

    it('should throw InvalidOrderException for LIMIT order with zero price', () => {
      // Act & Assert
      expect(() => {
        service.validateLimitOrderPrice(OrderType.LIMIT, 0);
      }).toThrow(InvalidOrderException);
      expect(() => {
        service.validateLimitOrderPrice(OrderType.LIMIT, 0);
      }).toThrow('Las órdenes LIMIT requieren un precio válido');
    });

    it('should throw InvalidOrderException for LIMIT order with negative price', () => {
      // Act & Assert
      expect(() => {
        service.validateLimitOrderPrice(OrderType.LIMIT, -50);
      }).toThrow(InvalidOrderException);
    });
  });

  describe('validateQuantityOrAmount', () => {
    it('should pass validation when only quantity is provided', () => {
      // Act & Assert
      expect(() => {
        service.validateQuantityOrAmount(10, undefined);
      }).not.toThrow();
    });

    it('should pass validation when only amount is provided', () => {
      // Act & Assert
      expect(() => {
        service.validateQuantityOrAmount(undefined, 1000);
      }).not.toThrow();
    });

    it('should throw InvalidOrderException when both quantity and amount are provided', () => {
      // Act & Assert
      expect(() => {
        service.validateQuantityOrAmount(10, 1000);
      }).toThrow(InvalidOrderException);
      expect(() => {
        service.validateQuantityOrAmount(10, 1000);
      }).toThrow('No se puede enviar quantity y amount simultáneamente');
    });

    it('should throw InvalidOrderException when neither quantity nor amount are provided', () => {
      // Act & Assert
      expect(() => {
        service.validateQuantityOrAmount(undefined, undefined);
      }).toThrow(InvalidOrderException);
      expect(() => {
        service.validateQuantityOrAmount(undefined, undefined);
      }).toThrow('Debe especificar quantity o amount');
    });

    it('should throw when both are zero', () => {
      // Act & Assert
      expect(() => {
        service.validateQuantityOrAmount(0, 0);
      }).toThrow(InvalidOrderException);
    });
  });

  describe('calculateQuantityFromAmount', () => {
    it('should calculate quantity correctly from amount', async () => {
      // Arrange
      const amount = 1000;
      const price = 100;
      marketDataPort.getLatestPriceByInstrumentId.mockResolvedValue(price);

      // Act
      const quantity = await service.calculateQuantityFromAmount(
        MOCK_INSTRUMENT_ID,
        amount,
      );

      // Assert
      expect(marketDataPort.getLatestPriceByInstrumentId).toHaveBeenCalledWith(
        MOCK_INSTRUMENT_ID,
      );
      expect(quantity).toBe(10);
    });

    it('should floor the result to avoid fractional shares', async () => {
      // Arrange
      const amount = 1000;
      const price = 75; // 1000 / 75 = 13.333...
      marketDataPort.getLatestPriceByInstrumentId.mockResolvedValue(price);

      // Act
      const quantity = await service.calculateQuantityFromAmount(
        MOCK_INSTRUMENT_ID,
        amount,
      );

      // Assert
      expect(quantity).toBe(13); // floor(13.333) = 13
    });

    it('should return 0 when amount is less than price', async () => {
      // Arrange
      const amount = 50;
      const price = 100;
      marketDataPort.getLatestPriceByInstrumentId.mockResolvedValue(price);

      // Act
      const quantity = await service.calculateQuantityFromAmount(
        MOCK_INSTRUMENT_ID,
        amount,
      );

      // Assert
      expect(quantity).toBe(0); // floor(0.5) = 0
    });

    it('should handle large amounts correctly', async () => {
      // Arrange
      const amount = 1000000;
      const price = 150.50;
      marketDataPort.getLatestPriceByInstrumentId.mockResolvedValue(price);

      // Act
      const quantity = await service.calculateQuantityFromAmount(
        MOCK_INSTRUMENT_ID,
        amount,
      );

      // Assert
      expect(quantity).toBe(6644); // floor(1000000 / 150.50)
    });

    it('should throw InvalidOrderException when price is zero', async () => {
      // Arrange
      const amount = 1000;
      const price = 0;
      marketDataPort.getLatestPriceByInstrumentId.mockResolvedValue(price);

      // Act & Assert
      await expect(
        service.calculateQuantityFromAmount(MOCK_INSTRUMENT_ID, amount),
      ).rejects.toThrow(InvalidOrderException);
      await expect(
        service.calculateQuantityFromAmount(MOCK_INSTRUMENT_ID, amount),
      ).rejects.toThrow('Precio de mercado inválido');
    });

    it('should throw InvalidOrderException when price is negative', async () => {
      // Arrange
      const amount = 1000;
      const price = -100;
      marketDataPort.getLatestPriceByInstrumentId.mockResolvedValue(price);

      // Act & Assert
      await expect(
        service.calculateQuantityFromAmount(MOCK_INSTRUMENT_ID, amount),
      ).rejects.toThrow(InvalidOrderException);
    });

    it('should propagate errors from market data port', async () => {
      // Arrange
      const error = new Error('Market data unavailable');
      marketDataPort.getLatestPriceByInstrumentId.mockRejectedValue(error);

      // Act & Assert
      await expect(
        service.calculateQuantityFromAmount(MOCK_INSTRUMENT_ID, 1000),
      ).rejects.toThrow('Market data unavailable');
    });
  });
});
