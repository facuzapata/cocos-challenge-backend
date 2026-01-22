import { PortfolioCalculationService } from './portfolio-calculation.service';
import { OrderRepositoryPort, MarketDataPort } from '../ports';
import { OrderSide } from '../enums';
import { Portfolio, MarketData } from '../entities';

describe('PortfolioCalculationService', () => {
  let service: PortfolioCalculationService;
  let orderRepository: jest.Mocked<OrderRepositoryPort>;
  let marketDataPort: jest.Mocked<MarketDataPort>;

  const MOCK_USER_ID = 1;

  beforeEach(() => {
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

    service = new PortfolioCalculationService(orderRepository, marketDataPort);
  });

  describe('calculatePortfolio', () => {
    it('should calculate portfolio with cash only when no orders exist', async () => {
      // Arrange
      orderRepository.findFilledOrdersByUserId.mockResolvedValue([]);

      // Act
      const portfolio = await service.calculatePortfolio(MOCK_USER_ID);

      // Assert
      expect(orderRepository.findFilledOrdersByUserId).toHaveBeenCalledWith(MOCK_USER_ID);
      expect(portfolio).toBeInstanceOf(Portfolio);
      expect(portfolio.totalValue).toBe(0);
      expect(portfolio.availableCash).toBe(0);
      expect(portfolio.positions).toHaveLength(0);
    });

    it('should calculate cash from CASH_IN operations', async () => {
      // Arrange
      const orders = [
        {
          id: 1,
          userId: MOCK_USER_ID,
          side: OrderSide.CASH_IN,
          size: 10000,
          price: 0,
        },
      ] as any;
      orderRepository.findFilledOrdersByUserId.mockResolvedValue(orders);

      // Act
      const portfolio = await service.calculatePortfolio(MOCK_USER_ID);

      // Assert
      expect(portfolio.availableCash).toBe(10000);
      expect(portfolio.totalValue).toBe(10000);
      expect(portfolio.positions).toHaveLength(0);
    });

    it('should calculate cash from multiple CASH_IN operations', async () => {
      // Arrange
      const orders = [
        {
          id: 1,
          userId: MOCK_USER_ID,
          side: OrderSide.CASH_IN,
          size: 5000,
          price: 0,
        },
        {
          id: 2,
          userId: MOCK_USER_ID,
          side: OrderSide.CASH_IN,
          size: 3000,
          price: 0,
        },
      ] as any;
      orderRepository.findFilledOrdersByUserId.mockResolvedValue(orders);

      // Act
      const portfolio = await service.calculatePortfolio(MOCK_USER_ID);

      // Assert
      expect(portfolio.availableCash).toBe(8000);
      expect(portfolio.totalValue).toBe(8000);
    });

    it('should reduce cash from CASH_OUT operations', async () => {
      // Arrange
      const orders = [
        {
          id: 1,
          userId: MOCK_USER_ID,
          side: OrderSide.CASH_IN,
          size: 10000,
          price: 0,
        },
        {
          id: 2,
          userId: MOCK_USER_ID,
          side: OrderSide.CASH_OUT,
          size: 3000,
          price: 0,
        },
      ] as any;
      orderRepository.findFilledOrdersByUserId.mockResolvedValue(orders);

      // Act
      const portfolio = await service.calculatePortfolio(MOCK_USER_ID);

      // Assert
      expect(portfolio.availableCash).toBe(7000);
      expect(portfolio.totalValue).toBe(7000);
    });

    it('should reduce cash from BUY orders', async () => {
      // Arrange
      const orders = [
        {
          id: 1,
          userId: MOCK_USER_ID,
          side: OrderSide.CASH_IN,
          size: 10000,
          price: 0,
        },
        {
          id: 2,
          userId: MOCK_USER_ID,
          instrumentId: 1,
          side: OrderSide.BUY,
          size: 10, // cantidad
          price: 100, // precio
          instrument: { ticker: 'AAPL', name: 'Apple Inc.' },
        },
      ] as any;
      orderRepository.findFilledOrdersByUserId.mockResolvedValue(orders);

      const marketData = new MarketData(1, 105, 95, 100, 105, 100, new Date());
      marketDataPort.getLatestByInstrumentId.mockResolvedValue(marketData);

      // Act
      const portfolio = await service.calculatePortfolio(MOCK_USER_ID);

      // Assert
      expect(portfolio.availableCash).toBe(9000); // 10000 - (10 * 100)
    });

    it('should increase cash from SELL orders', async () => {
      // Arrange
      const orders = [
        {
          id: 1,
          userId: MOCK_USER_ID,
          side: OrderSide.CASH_IN,
          size: 10000,
          price: 0,
        },
        {
          id: 2,
          userId: MOCK_USER_ID,
          instrumentId: 1,
          side: OrderSide.BUY,
          size: 20,
          price: 100,
          instrument: { ticker: 'AAPL', name: 'Apple Inc.' },
        },
        {
          id: 3,
          userId: MOCK_USER_ID,
          instrumentId: 1,
          side: OrderSide.SELL,
          size: 5,
          price: 110,
          instrument: { ticker: 'AAPL', name: 'Apple Inc.' },
        },
      ] as any;
      orderRepository.findFilledOrdersByUserId.mockResolvedValue(orders);

      const marketData = new MarketData(1, 115, 105, 110, 112, 110, new Date());
      marketDataPort.getLatestByInstrumentId.mockResolvedValue(marketData);

      // Act
      const portfolio = await service.calculatePortfolio(MOCK_USER_ID);

      // Assert
      // Cash: 10000 - (20 * 100) + (5 * 110) = 10000 - 2000 + 550 = 8550
      expect(portfolio.availableCash).toBe(8550);
    });

    it('should calculate positions with current market value', async () => {
      // Arrange
      const orders = [
        {
          id: 1,
          userId: MOCK_USER_ID,
          side: OrderSide.CASH_IN,
          size: 10000,
          price: 0,
        },
        {
          id: 2,
          userId: MOCK_USER_ID,
          instrumentId: 1,
          side: OrderSide.BUY,
          size: 10,
          price: 100,
          instrument: { ticker: 'AAPL', name: 'Apple Inc.' },
        },
      ] as any;
      orderRepository.findFilledOrdersByUserId.mockResolvedValue(orders);

      const marketData = new MarketData(1, 110, 100, 102, 108, 100, new Date());
      marketDataPort.getLatestByInstrumentId.mockResolvedValue(marketData);

      // Act
      const portfolio = await service.calculatePortfolio(MOCK_USER_ID);

      // Assert
      expect(portfolio.positions).toHaveLength(1);
      expect(portfolio.positions[0].ticker).toBe('AAPL');
      expect(portfolio.positions[0].instrumentName).toBe('Apple Inc.');
      expect(portfolio.positions[0].quantity).toBe(10);
      expect(portfolio.positions[0].marketValue).toBe(1080); // 10 * 108
      expect(portfolio.totalValue).toBe(10080); // 9000 cash + 1080 market value
    });

    it('should calculate daily return for positions', async () => {
      // Arrange
      const orders = [
        {
          id: 1,
          userId: MOCK_USER_ID,
          side: OrderSide.CASH_IN,
          size: 10000,
          price: 0,
        },
        {
          id: 2,
          userId: MOCK_USER_ID,
          instrumentId: 1,
          side: OrderSide.BUY,
          size: 10,
          price: 100,
          instrument: { ticker: 'AAPL', name: 'Apple Inc.' },
        },
      ] as any;
      orderRepository.findFilledOrdersByUserId.mockResolvedValue(orders);

      // close: 110, previousClose: 100 -> ((110-100)/100) * 100 = 10%
      const marketData = new MarketData(1, 115, 105, 100, 110, 100, new Date());
      marketDataPort.getLatestByInstrumentId.mockResolvedValue(marketData);

      // Act
      const portfolio = await service.calculatePortfolio(MOCK_USER_ID);

      // Assert
      expect(portfolio.positions[0].dailyReturn).toBe(10);
    });

    it('should not include positions with zero quantity after buy/sell', async () => {
      // Arrange
      const orders = [
        {
          id: 1,
          userId: MOCK_USER_ID,
          side: OrderSide.CASH_IN,
          size: 10000,
          price: 0,
        },
        {
          id: 2,
          userId: MOCK_USER_ID,
          instrumentId: 1,
          side: OrderSide.BUY,
          size: 10,
          price: 100,
          instrument: { ticker: 'AAPL', name: 'Apple Inc.' },
        },
        {
          id: 3,
          userId: MOCK_USER_ID,
          instrumentId: 1,
          side: OrderSide.SELL,
          size: 10, // Vende todo
          price: 110,
          instrument: { ticker: 'AAPL', name: 'Apple Inc.' },
        },
      ] as any;
      orderRepository.findFilledOrdersByUserId.mockResolvedValue(orders);

      // Act
      const portfolio = await service.calculatePortfolio(MOCK_USER_ID);

      // Assert
      expect(portfolio.positions).toHaveLength(0);
      expect(marketDataPort.getLatestByInstrumentId).not.toHaveBeenCalled();
    });

    it('should handle multiple positions from different instruments', async () => {
      // Arrange
      const orders = [
        {
          id: 1,
          userId: MOCK_USER_ID,
          side: OrderSide.CASH_IN,
          size: 20000,
          price: 0,
        },
        {
          id: 2,
          userId: MOCK_USER_ID,
          instrumentId: 1,
          side: OrderSide.BUY,
          size: 10,
          price: 100,
          instrument: { ticker: 'AAPL', name: 'Apple Inc.' },
        },
        {
          id: 3,
          userId: MOCK_USER_ID,
          instrumentId: 2,
          side: OrderSide.BUY,
          size: 5,
          price: 200,
          instrument: { ticker: 'GOOGL', name: 'Alphabet Inc.' },
        },
      ] as any;
      orderRepository.findFilledOrdersByUserId.mockResolvedValue(orders);

      const marketDataApple = new MarketData(1, 110, 100, 102, 108, 100, new Date());
      const marketDataGoogle = new MarketData(2, 220, 200, 210, 215, 200, new Date());

      marketDataPort.getLatestByInstrumentId.mockImplementation(async (id) => {
        if (id === 1) return marketDataApple;
        if (id === 2) return marketDataGoogle;
        return null;
      });

      // Act
      const portfolio = await service.calculatePortfolio(MOCK_USER_ID);

      // Assert
      expect(portfolio.positions).toHaveLength(2);
      
      const applePosition = portfolio.positions.find(p => p.ticker === 'AAPL');
      expect(applePosition?.quantity).toBe(10);
      expect(applePosition?.marketValue).toBe(1080); // 10 * 108
      
      const googlePosition = portfolio.positions.find(p => p.ticker === 'GOOGL');
      expect(googlePosition?.quantity).toBe(5);
      expect(googlePosition?.marketValue).toBe(1075); // 5 * 215

      // Cash: 20000 - (10*100) - (5*200) = 20000 - 1000 - 1000 = 18000
      expect(portfolio.availableCash).toBe(18000);
      // Total: 18000 + 1080 + 1075 = 20155
      expect(portfolio.totalValue).toBe(20155);
    });

    it('should handle negative daily returns', async () => {
      // Arrange
      const orders = [
        {
          id: 1,
          userId: MOCK_USER_ID,
          side: OrderSide.CASH_IN,
          size: 10000,
          price: 0,
        },
        {
          id: 2,
          userId: MOCK_USER_ID,
          instrumentId: 1,
          side: OrderSide.BUY,
          size: 10,
          price: 100,
          instrument: { ticker: 'AAPL', name: 'Apple Inc.' },
        },
      ] as any;
      orderRepository.findFilledOrdersByUserId.mockResolvedValue(orders);

      // close: 90, previousClose: 100 -> ((90-100)/100) * 100 = -10%
      const marketData = new MarketData(1, 100, 85, 98, 90, 100, new Date());
      marketDataPort.getLatestByInstrumentId.mockResolvedValue(marketData);

      // Act
      const portfolio = await service.calculatePortfolio(MOCK_USER_ID);

      // Assert
      expect(portfolio.positions[0].dailyReturn).toBe(-10);
      expect(portfolio.positions[0].marketValue).toBe(900); // 10 * 90
    });

    it('should skip positions when market data is not available', async () => {
      // Arrange
      const orders = [
        {
          id: 1,
          userId: MOCK_USER_ID,
          side: OrderSide.CASH_IN,
          size: 10000,
          price: 0,
        },
        {
          id: 2,
          userId: MOCK_USER_ID,
          instrumentId: 1,
          side: OrderSide.BUY,
          size: 10,
          price: 100,
          instrument: { ticker: 'AAPL', name: 'Apple Inc.' },
        },
      ] as any;
      orderRepository.findFilledOrdersByUserId.mockResolvedValue(orders);

      marketDataPort.getLatestByInstrumentId.mockResolvedValue(null);

      // Act
      const portfolio = await service.calculatePortfolio(MOCK_USER_ID);

      // Assert
      expect(portfolio.positions).toHaveLength(0);
      expect(portfolio.availableCash).toBe(9000);
      expect(portfolio.totalValue).toBe(9000);
    });

    it('should calculate net quantity correctly with multiple buys and sells', async () => {
      // Arrange
      const orders = [
        {
          id: 1,
          userId: MOCK_USER_ID,
          side: OrderSide.CASH_IN,
          size: 50000,
          price: 0,
        },
        {
          id: 2,
          userId: MOCK_USER_ID,
          instrumentId: 1,
          side: OrderSide.BUY,
          size: 20,
          price: 100,
          instrument: { ticker: 'AAPL', name: 'Apple Inc.' },
        },
        {
          id: 3,
          userId: MOCK_USER_ID,
          instrumentId: 1,
          side: OrderSide.BUY,
          size: 15,
          price: 105,
          instrument: { ticker: 'AAPL', name: 'Apple Inc.' },
        },
        {
          id: 4,
          userId: MOCK_USER_ID,
          instrumentId: 1,
          side: OrderSide.SELL,
          size: 10,
          price: 110,
          instrument: { ticker: 'AAPL', name: 'Apple Inc.' },
        },
      ] as any;
      orderRepository.findFilledOrdersByUserId.mockResolvedValue(orders);

      const marketData = new MarketData(1, 115, 105, 110, 112, 110, new Date());
      marketDataPort.getLatestByInstrumentId.mockResolvedValue(marketData);

      // Act
      const portfolio = await service.calculatePortfolio(MOCK_USER_ID);

      // Assert
      // Net quantity: 20 + 15 - 10 = 25
      expect(portfolio.positions[0].quantity).toBe(25);
      expect(portfolio.positions[0].marketValue).toBe(2800); // 25 * 112

      // Cash: 50000 - (20*100) - (15*105) + (10*110) 
      //     = 50000 - 2000 - 1575 + 1100 = 47525
      expect(portfolio.availableCash).toBe(47525);
      expect(portfolio.totalValue).toBe(50325); // 47525 + 2800
    });

    it('should handle complex portfolio with cash operations and multiple instruments', async () => {
      // Arrange
      const orders = [
        {
          id: 1,
          userId: MOCK_USER_ID,
          side: OrderSide.CASH_IN,
          size: 50000,
          price: 0,
        },
        {
          id: 2,
          userId: MOCK_USER_ID,
          side: OrderSide.CASH_OUT,
          size: 5000,
          price: 0,
        },
        {
          id: 3,
          userId: MOCK_USER_ID,
          instrumentId: 1,
          side: OrderSide.BUY,
          size: 10,
          price: 100,
          instrument: { ticker: 'AAPL', name: 'Apple Inc.' },
        },
        {
          id: 4,
          userId: MOCK_USER_ID,
          instrumentId: 2,
          side: OrderSide.BUY,
          size: 5,
          price: 200,
          instrument: { ticker: 'GOOGL', name: 'Alphabet Inc.' },
        },
        {
          id: 5,
          userId: MOCK_USER_ID,
          instrumentId: 1,
          side: OrderSide.SELL,
          size: 3,
          price: 110,
          instrument: { ticker: 'AAPL', name: 'Apple Inc.' },
        },
      ] as any;
      orderRepository.findFilledOrdersByUserId.mockResolvedValue(orders);

      const marketDataApple = new MarketData(1, 115, 105, 110, 115, 110, new Date());
      const marketDataGoogle = new MarketData(2, 220, 200, 210, 210, 200, new Date());

      marketDataPort.getLatestByInstrumentId.mockImplementation(async (id) => {
        if (id === 1) return marketDataApple;
        if (id === 2) return marketDataGoogle;
        return null;
      });

      // Act
      const portfolio = await service.calculatePortfolio(MOCK_USER_ID);

      // Assert
      expect(portfolio.positions).toHaveLength(2);

      // AAPL: 10 - 3 = 7 shares at 115
      const applePosition = portfolio.positions.find(p => p.ticker === 'AAPL');
      expect(applePosition?.quantity).toBe(7);
      expect(applePosition?.marketValue).toBe(805); // 7 * 115

      // GOOGL: 5 shares at 210
      const googlePosition = portfolio.positions.find(p => p.ticker === 'GOOGL');
      expect(googlePosition?.quantity).toBe(5);
      expect(googlePosition?.marketValue).toBe(1050); // 5 * 210

      // Cash: 50000 - 5000 - (10*100) - (5*200) + (3*110)
      //     = 50000 - 5000 - 1000 - 1000 + 330 = 43330
      expect(portfolio.availableCash).toBe(43330);
      
      // Total: 43330 + 805 + 1050 = 45185
      expect(portfolio.totalValue).toBe(45185);
    });
  });
});

