import { SearchInstrumentsUseCase } from './search-instruments.use-case';
import { InstrumentRepositoryPort } from '@domain/ports';
import { Instrument } from '@domain/entities';
import { InstrumentType } from '@domain/enums';
import { InstrumentDto } from '../dto';

describe('SearchInstrumentsUseCase', () => {
  let useCase: SearchInstrumentsUseCase;
  let instrumentRepository: jest.Mocked<InstrumentRepositoryPort>;

  beforeEach(() => {
    // Mock instrument repository
    instrumentRepository = {
      findById: jest.fn(),
      findByTickerOrName: jest.fn(),
    } as jest.Mocked<InstrumentRepositoryPort>;

    useCase = new SearchInstrumentsUseCase(instrumentRepository);
  });

  describe('execute', () => {
    it('should return instruments matching the search query', async () => {
      // Arrange
      const searchQuery = 'AAPL';
      const mockInstruments: Instrument[] = [
        new Instrument(1, 'AAPL', 'Apple Inc.', InstrumentType.ACCIONES),
      ];

      instrumentRepository.findByTickerOrName.mockResolvedValue(mockInstruments);

      // Act
      const result = await useCase.execute(searchQuery);

      // Assert
      expect(instrumentRepository.findByTickerOrName).toHaveBeenCalledWith(searchQuery);
      expect(result).toHaveLength(1);
      expect(result[0]).toBeInstanceOf(InstrumentDto);
      expect(result[0].id).toBe(1);
      expect(result[0].ticker).toBe('AAPL');
      expect(result[0].name).toBe('Apple Inc.');
      expect(result[0].type).toBe(InstrumentType.ACCIONES);
    });

    it('should return multiple instruments when search matches several', async () => {
      // Arrange
      const searchQuery = 'Apple';
      const mockInstruments: Instrument[] = [
        new Instrument(1, 'AAPL', 'Apple Inc.', InstrumentType.ACCIONES),
        new Instrument(2, 'APPL2', 'Apple Corporation', InstrumentType.ACCIONES),
      ];

      instrumentRepository.findByTickerOrName.mockResolvedValue(mockInstruments);

      // Act
      const result = await useCase.execute(searchQuery);

      // Assert
      expect(instrumentRepository.findByTickerOrName).toHaveBeenCalledWith(searchQuery);
      expect(result).toHaveLength(2);
      expect(result[0].ticker).toBe('AAPL');
      expect(result[1].ticker).toBe('APPL2');
    });

    it('should return empty array when no instruments match the search', async () => {
      // Arrange
      const searchQuery = 'NONEXISTENT';
      const mockInstruments: Instrument[] = [];

      instrumentRepository.findByTickerOrName.mockResolvedValue(mockInstruments);

      // Act
      const result = await useCase.execute(searchQuery);

      // Assert
      expect(instrumentRepository.findByTickerOrName).toHaveBeenCalledWith(searchQuery);
      expect(result).toHaveLength(0);
      expect(result).toEqual([]);
    });

    it('should handle different instrument types', async () => {
      // Arrange
      const searchQuery = 'BOND';
      const mockInstruments: Instrument[] = [
        new Instrument(5, 'BOND1', 'Corporate Bond', InstrumentType.BONO),
        new Instrument(6, 'BOND2', 'Government Bond', InstrumentType.BONO),
      ];

      instrumentRepository.findByTickerOrName.mockResolvedValue(mockInstruments);

      // Act
      const result = await useCase.execute(searchQuery);

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].type).toBe(InstrumentType.BONO);
      expect(result[1].type).toBe(InstrumentType.BONO);
    });

    it('should handle search by partial ticker', async () => {
      // Arrange
      const searchQuery = 'GO';
      const mockInstruments: Instrument[] = [
        new Instrument(3, 'GOOGL', 'Alphabet Inc.', InstrumentType.ACCIONES),
        new Instrument(4, 'GOOG', 'Alphabet Inc. Class C', InstrumentType.ACCIONES),
      ];

      instrumentRepository.findByTickerOrName.mockResolvedValue(mockInstruments);

      // Act
      const result = await useCase.execute(searchQuery);

      // Assert
      expect(instrumentRepository.findByTickerOrName).toHaveBeenCalledWith(searchQuery);
      expect(result).toHaveLength(2);
      expect(result[0].ticker).toBe('GOOGL');
      expect(result[1].ticker).toBe('GOOG');
    });

    it('should handle search by company name', async () => {
      // Arrange
      const searchQuery = 'Microsoft';
      const mockInstruments: Instrument[] = [
        new Instrument(7, 'MSFT', 'Microsoft Corporation', InstrumentType.ACCIONES),
      ];

      instrumentRepository.findByTickerOrName.mockResolvedValue(mockInstruments);

      // Act
      const result = await useCase.execute(searchQuery);

      // Assert
      expect(instrumentRepository.findByTickerOrName).toHaveBeenCalledWith(searchQuery);
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('Microsoft Corporation');
    });

    it('should propagate errors from instrument repository', async () => {
      // Arrange
      const searchQuery = 'AAPL';
      const error = new Error('Database connection failed');
      instrumentRepository.findByTickerOrName.mockRejectedValue(error);

      // Act & Assert
      await expect(useCase.execute(searchQuery)).rejects.toThrow('Database connection failed');
      expect(instrumentRepository.findByTickerOrName).toHaveBeenCalledWith(searchQuery);
    });

    it('should handle empty search string', async () => {
      // Arrange
      const searchQuery = '';
      const mockInstruments: Instrument[] = [];

      instrumentRepository.findByTickerOrName.mockResolvedValue(mockInstruments);

      // Act
      const result = await useCase.execute(searchQuery);

      // Assert
      expect(instrumentRepository.findByTickerOrName).toHaveBeenCalledWith(searchQuery);
      expect(result).toEqual([]);
    });
  });
});
