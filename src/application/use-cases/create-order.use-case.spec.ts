import { CreateOrderUseCase } from '@application/use-cases';
import { CreateOrderCommand } from '@application/commands';
import { OrderSide, OrderType, OrderStatus } from '@domain/enums';
import { Order, MarketData } from '@domain/entities';
import {
  InsufficientFundsException,
  InsufficientStockException,
} from '@domain/exceptions';
import {
  OrderRepositoryPort,
  MarketDataPort,
  InstrumentRepositoryPort,
} from '@domain/ports';

describe('CreateOrderUseCase', () => {
  let useCase: CreateOrderUseCase;
  let orderRepository: jest.Mocked<OrderRepositoryPort>;
  let marketDataPort: jest.Mocked<MarketDataPort>;
  let instrumentRepository: jest.Mocked<InstrumentRepositoryPort>;

  const MOCK_USER_ID = 1;
  const MOCK_INSTRUMENT_ID = 1;
  const MOCK_PRICE = 100;
  const MOCK_QUANTITY = 10;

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
    };

    marketDataPort = {
      getLatestByInstrumentId: jest.fn(),
      getLatestPriceByInstrumentId: jest.fn(),
    };

    instrumentRepository = {
      findById: jest.fn(),
      findByTickerOrName: jest.fn(),
    };

    useCase = new CreateOrderUseCase(
      orderRepository,
      marketDataPort,
      instrumentRepository,
    );
  });

  describe('Market Orders - BUY', () => {
    it('should create and execute MARKET BUY order when user has sufficient cash', async () => {
      // Arrange
      const availableCash = 10000;
      const totalCost = MOCK_QUANTITY * MOCK_PRICE;

      orderRepository.getUserAvailableCash.mockResolvedValue(availableCash);
      marketDataPort.getLatestPriceByInstrumentId.mockResolvedValue(MOCK_PRICE);

      const expectedOrder = Order.create({
        id: 1,
        instrumentId: MOCK_INSTRUMENT_ID,
        userId: MOCK_USER_ID,
        side: OrderSide.BUY,
        size: MOCK_QUANTITY,
        price: MOCK_PRICE,
        type: OrderType.MARKET,
        status: OrderStatus.FILLED,
        datetime: new Date(),
      });

      orderRepository.save.mockResolvedValue(expectedOrder);

      const command = new CreateOrderCommand(
        MOCK_USER_ID,
        MOCK_INSTRUMENT_ID,
        OrderSide.BUY,
        OrderType.MARKET,
        MOCK_QUANTITY,
      );

      // Act
      const result = await useCase.execute(command);

      // Assert
      expect(result.status).toBe(OrderStatus.FILLED);
      expect(result.side).toBe(OrderSide.BUY);
      expect(result.size).toBe(MOCK_QUANTITY);
      expect(result.price).toBe(MOCK_PRICE);
      expect(orderRepository.getUserAvailableCash).toHaveBeenCalledWith(MOCK_USER_ID);
      expect(orderRepository.save).toHaveBeenCalled();
    });

    it('should REJECT MARKET BUY order when user has insufficient cash', async () => {
      // Arrange
      const availableCash = 500; // Insuficiente
      const totalCost = MOCK_QUANTITY * MOCK_PRICE; // 1000

      orderRepository.getUserAvailableCash.mockResolvedValue(availableCash);
      marketDataPort.getLatestPriceByInstrumentId.mockResolvedValue(MOCK_PRICE);

      const rejectedOrder = Order.create({
        id: 1,
        instrumentId: MOCK_INSTRUMENT_ID,
        userId: MOCK_USER_ID,
        side: OrderSide.BUY,
        size: MOCK_QUANTITY,
        price: MOCK_PRICE,
        type: OrderType.MARKET,
        status: OrderStatus.REJECTED,
        datetime: new Date(),
      });

      orderRepository.save.mockResolvedValue(rejectedOrder);

      const command = new CreateOrderCommand(
        MOCK_USER_ID,
        MOCK_INSTRUMENT_ID,
        OrderSide.BUY,
        OrderType.MARKET,
        MOCK_QUANTITY,
      );

      // Act
      const result = await useCase.execute(command);

      // Assert
      expect(result.status).toBe(OrderStatus.REJECTED);
      expect(orderRepository.save).toHaveBeenCalled();
    });
  });

  describe('Market Orders - SELL', () => {
    it('should create and execute MARKET SELL order when user has sufficient stocks', async () => {
      // Arrange
      const availableQuantity = 20;

      orderRepository.getUserInstrumentQuantity.mockResolvedValue(availableQuantity);
      marketDataPort.getLatestPriceByInstrumentId.mockResolvedValue(MOCK_PRICE);

      const expectedOrder = Order.create({
        id: 1,
        instrumentId: MOCK_INSTRUMENT_ID,
        userId: MOCK_USER_ID,
        side: OrderSide.SELL,
        size: MOCK_QUANTITY,
        price: MOCK_PRICE,
        type: OrderType.MARKET,
        status: OrderStatus.FILLED,
        datetime: new Date(),
      });

      orderRepository.save.mockResolvedValue(expectedOrder);

      const command = new CreateOrderCommand(
        MOCK_USER_ID,
        MOCK_INSTRUMENT_ID,
        OrderSide.SELL,
        OrderType.MARKET,
        MOCK_QUANTITY,
      );

      // Act
      const result = await useCase.execute(command);

      // Assert
      expect(result.status).toBe(OrderStatus.FILLED);
      expect(result.side).toBe(OrderSide.SELL);
      expect(orderRepository.getUserInstrumentQuantity).toHaveBeenCalledWith(
        MOCK_USER_ID,
        MOCK_INSTRUMENT_ID,
      );
    });

    it('should REJECT MARKET SELL order when user has insufficient stocks', async () => {
      // Arrange
      const availableQuantity = 5; // Insuficiente

      orderRepository.getUserInstrumentQuantity.mockResolvedValue(availableQuantity);
      marketDataPort.getLatestPriceByInstrumentId.mockResolvedValue(MOCK_PRICE);

      const rejectedOrder = Order.create({
        id: 1,
        instrumentId: MOCK_INSTRUMENT_ID,
        userId: MOCK_USER_ID,
        side: OrderSide.SELL,
        size: MOCK_QUANTITY,
        price: MOCK_PRICE,
        type: OrderType.MARKET,
        status: OrderStatus.REJECTED,
        datetime: new Date(),
      });

      orderRepository.save.mockResolvedValue(rejectedOrder);

      const command = new CreateOrderCommand(
        MOCK_USER_ID,
        MOCK_INSTRUMENT_ID,
        OrderSide.SELL,
        OrderType.MARKET,
        MOCK_QUANTITY,
      );

      // Act
      const result = await useCase.execute(command);

      // Assert
      expect(result.status).toBe(OrderStatus.REJECTED);
      expect(orderRepository.save).toHaveBeenCalled();
    });
  });

  describe('Limit Orders', () => {
    it('should create LIMIT order with status NEW when validations pass', async () => {
      // Arrange
      const availableCash = 10000;
      const limitPrice = 95;

      orderRepository.getUserAvailableCash.mockResolvedValue(availableCash);

      const expectedOrder = Order.create({
        id: 1,
        instrumentId: MOCK_INSTRUMENT_ID,
        userId: MOCK_USER_ID,
        side: OrderSide.BUY,
        size: MOCK_QUANTITY,
        price: limitPrice,
        type: OrderType.LIMIT,
        status: OrderStatus.NEW,
        datetime: new Date(),
      });

      orderRepository.save.mockResolvedValue(expectedOrder);

      const command = new CreateOrderCommand(
        MOCK_USER_ID,
        MOCK_INSTRUMENT_ID,
        OrderSide.BUY,
        OrderType.LIMIT,
        MOCK_QUANTITY,
        undefined,
        limitPrice,
      );

      // Act
      const result = await useCase.execute(command);

      // Assert
      expect(result.status).toBe(OrderStatus.NEW);
      expect(result.type).toBe(OrderType.LIMIT);
      expect(result.price).toBe(limitPrice);
    });

    it('should REJECT LIMIT order when user has insufficient cash', async () => {
      // Arrange
      const availableCash = 500;
      const limitPrice = 95;

      orderRepository.getUserAvailableCash.mockResolvedValue(availableCash);

      const rejectedOrder = Order.create({
        id: 1,
        instrumentId: MOCK_INSTRUMENT_ID,
        userId: MOCK_USER_ID,
        side: OrderSide.BUY,
        size: MOCK_QUANTITY,
        price: limitPrice,
        type: OrderType.LIMIT,
        status: OrderStatus.REJECTED,
        datetime: new Date(),
      });

      orderRepository.save.mockResolvedValue(rejectedOrder);

      const command = new CreateOrderCommand(
        MOCK_USER_ID,
        MOCK_INSTRUMENT_ID,
        OrderSide.BUY,
        OrderType.LIMIT,
        MOCK_QUANTITY,
        undefined,
        limitPrice,
      );

      // Act
      const result = await useCase.execute(command);

      // Assert
      expect(result.status).toBe(OrderStatus.REJECTED);
    });
  });

  describe('Amount-based orders', () => {
    it('should calculate quantity from amount for MARKET order', async () => {
      // Arrange
      const amount = 1000;
      const expectedQuantity = Math.floor(amount / MOCK_PRICE); // 10

      orderRepository.getUserAvailableCash.mockResolvedValue(10000);
      marketDataPort.getLatestPriceByInstrumentId.mockResolvedValue(MOCK_PRICE);

      const expectedOrder = Order.create({
        id: 1,
        instrumentId: MOCK_INSTRUMENT_ID,
        userId: MOCK_USER_ID,
        side: OrderSide.BUY,
        size: expectedQuantity,
        price: MOCK_PRICE,
        type: OrderType.MARKET,
        status: OrderStatus.FILLED,
        datetime: new Date(),
      });

      orderRepository.save.mockResolvedValue(expectedOrder);

      const command = new CreateOrderCommand(
        MOCK_USER_ID,
        MOCK_INSTRUMENT_ID,
        OrderSide.BUY,
        OrderType.MARKET,
        undefined,
        amount,
      );

      // Act
      const result = await useCase.execute(command);

      // Assert
      expect(result.size).toBe(expectedQuantity);
      expect(result.status).toBe(OrderStatus.FILLED);
    });

    it('should not allow fractional shares', async () => {
      // Arrange
      const amount = 550; // 550 / 100 = 5.5 -> debe ser 5
      const expectedQuantity = 5;

      orderRepository.getUserAvailableCash.mockResolvedValue(10000);
      marketDataPort.getLatestPriceByInstrumentId.mockResolvedValue(MOCK_PRICE);

      const expectedOrder = Order.create({
        id: 1,
        instrumentId: MOCK_INSTRUMENT_ID,
        userId: MOCK_USER_ID,
        side: OrderSide.BUY,
        size: expectedQuantity,
        price: MOCK_PRICE,
        type: OrderType.MARKET,
        status: OrderStatus.FILLED,
        datetime: new Date(),
      });

      orderRepository.save.mockResolvedValue(expectedOrder);

      const command = new CreateOrderCommand(
        MOCK_USER_ID,
        MOCK_INSTRUMENT_ID,
        OrderSide.BUY,
        OrderType.MARKET,
        undefined,
        amount,
      );

      // Act
      const result = await useCase.execute(command);

      // Assert
      expect(result.size).toBe(expectedQuantity);
      expect(result.size).not.toBe(5.5);
    });
  });
});
