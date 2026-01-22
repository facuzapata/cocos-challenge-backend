import { GetPortfolioUseCase } from './get-portfolio.use-case';
import { PortfolioPort } from '@domain/ports';
import { Portfolio, Position } from '@domain/entities';
import { PortfolioDto } from '../dto';

describe('GetPortfolioUseCase', () => {
  let useCase: GetPortfolioUseCase;
  let portfolioPort: jest.Mocked<PortfolioPort>;

  const MOCK_USER_ID = 1;

  beforeEach(() => {
    // Mock portfolio port
    portfolioPort = {
      getPortfolioByUserId: jest.fn(),
    } as jest.Mocked<PortfolioPort>;

    useCase = new GetPortfolioUseCase(portfolioPort);
  });

  describe('execute', () => {
    it('should return portfolio with positions for a user', async () => {
      // Arrange
      const mockPositions: Position[] = [
        {
          ticker: 'AAPL',
          instrumentName: 'Apple Inc.',
          quantity: 10,
          marketValue: 1500,
          dailyReturn: 25.5,
        },
        {
          ticker: 'GOOGL',
          instrumentName: 'Alphabet Inc.',
          quantity: 5,
          marketValue: 750,
          dailyReturn: -12.3,
        },
      ];

      const mockPortfolio = new Portfolio(
        12250, // totalValue
        10000, // availableCash
        mockPositions,
      );

      portfolioPort.getPortfolioByUserId.mockResolvedValue(mockPortfolio);

      // Act
      const result = await useCase.execute(MOCK_USER_ID);

      // Assert
      expect(portfolioPort.getPortfolioByUserId).toHaveBeenCalledWith(MOCK_USER_ID);
      expect(result).toBeInstanceOf(PortfolioDto);
      expect(result.totalValue).toBe(12250);
      expect(result.availableCash).toBe(10000);
      expect(result.positions).toHaveLength(2);
      expect(result.positions[0].ticker).toBe('AAPL');
      expect(result.positions[0].name).toBe('Apple Inc.');
      expect(result.positions[0].quantity).toBe(10);
      expect(result.positions[0].marketValue).toBe(1500);
      expect(result.positions[0].dailyReturn).toBe(25.5);
      expect(result.positions[1].ticker).toBe('GOOGL');
    });

    it('should return portfolio with empty positions when user has no positions', async () => {
      // Arrange
      const mockPortfolio = new Portfolio(
        5000, // totalValue (solo cash)
        5000, // availableCash
        [], // no positions
      );

      portfolioPort.getPortfolioByUserId.mockResolvedValue(mockPortfolio);

      // Act
      const result = await useCase.execute(MOCK_USER_ID);

      // Assert
      expect(portfolioPort.getPortfolioByUserId).toHaveBeenCalledWith(MOCK_USER_ID);
      expect(result).toBeInstanceOf(PortfolioDto);
      expect(result.totalValue).toBe(5000);
      expect(result.availableCash).toBe(5000);
      expect(result.positions).toHaveLength(0);
    });

    it('should return portfolio with zero cash when all funds are invested', async () => {
      // Arrange
      const mockPositions: Position[] = [
        {
          ticker: 'MSFT',
          instrumentName: 'Microsoft Corporation',
          quantity: 20,
          marketValue: 8000,
          dailyReturn: 150.0,
        },
      ];

      const mockPortfolio = new Portfolio(
        8000, // totalValue
        0, // availableCash (todo invertido)
        mockPositions,
      );

      portfolioPort.getPortfolioByUserId.mockResolvedValue(mockPortfolio);

      // Act
      const result = await useCase.execute(MOCK_USER_ID);

      // Assert
      expect(portfolioPort.getPortfolioByUserId).toHaveBeenCalledWith(MOCK_USER_ID);
      expect(result.totalValue).toBe(8000);
      expect(result.availableCash).toBe(0);
      expect(result.positions).toHaveLength(1);
    });

    it('should handle negative daily returns in positions', async () => {
      // Arrange
      const mockPositions: Position[] = [
        {
          ticker: 'TSLA',
          instrumentName: 'Tesla Inc.',
          quantity: 5,
          marketValue: 1000,
          dailyReturn: -45.75,
        },
      ];

      const mockPortfolio = new Portfolio(
        6000,
        5000,
        mockPositions,
      );

      portfolioPort.getPortfolioByUserId.mockResolvedValue(mockPortfolio);

      // Act
      const result = await useCase.execute(MOCK_USER_ID);

      // Assert
      expect(result.positions[0].dailyReturn).toBe(-45.75);
    });

    it('should propagate errors from portfolio port', async () => {
      // Arrange
      const error = new Error('Database connection failed');
      portfolioPort.getPortfolioByUserId.mockRejectedValue(error);

      // Act & Assert
      await expect(useCase.execute(MOCK_USER_ID)).rejects.toThrow('Database connection failed');
      expect(portfolioPort.getPortfolioByUserId).toHaveBeenCalledWith(MOCK_USER_ID);
    });
  });
});
