import {
  DomainException,
  InsufficientFundsException,
  InsufficientStockException,
  InvalidOrderException,
  InstrumentNotFoundException,
  MarketDataNotFoundException,
  UserAlreadyExistsException,
} from './domain.exceptions';

describe('DomainExceptions', () => {
  describe('DomainException', () => {
    it('should create a domain exception with message', () => {
      // Arrange & Act
      const message = 'Something went wrong';
      const exception = new DomainException(message);

      // Assert
      expect(exception).toBeInstanceOf(Error);
      expect(exception).toBeInstanceOf(DomainException);
      expect(exception.message).toBe(message);
      expect(exception.name).toBe('DomainException');
    });
  });

  describe('InsufficientFundsException', () => {
    it('should create exception with formatted message', () => {
      // Arrange & Act
      const required = 1000;
      const available = 500;
      const exception = new InsufficientFundsException(required, available);

      // Assert
      expect(exception).toBeInstanceOf(Error);
      expect(exception).toBeInstanceOf(DomainException);
      expect(exception).toBeInstanceOf(InsufficientFundsException);
      expect(exception.message).toBe(
        `Fondos insuficientes. Requerido: $${required}, Disponible: $${available}`,
      );
      expect(exception.name).toBe('InsufficientFundsException');
    });

    it('should handle zero available funds', () => {
      // Arrange & Act
      const exception = new InsufficientFundsException(500, 0);

      // Assert
      expect(exception.message).toBe(
        'Fondos insuficientes. Requerido: $500, Disponible: $0',
      );
    });

    it('should handle decimal values', () => {
      // Arrange & Act
      const exception = new InsufficientFundsException(1500.75, 1000.50);

      // Assert
      expect(exception.message).toBe(
        'Fondos insuficientes. Requerido: $1500.75, Disponible: $1000.5',
      );
    });
  });

  describe('InsufficientStockException', () => {
    it('should create exception with formatted message', () => {
      // Arrange & Act
      const required = 100;
      const available = 50;
      const exception = new InsufficientStockException(required, available);

      // Assert
      expect(exception).toBeInstanceOf(Error);
      expect(exception).toBeInstanceOf(DomainException);
      expect(exception).toBeInstanceOf(InsufficientStockException);
      expect(exception.message).toBe(
        `Acciones insuficientes. Requerido: ${required}, Disponible: ${available}`,
      );
      expect(exception.name).toBe('InsufficientStockException');
    });

    it('should handle zero available stock', () => {
      // Arrange & Act
      const exception = new InsufficientStockException(10, 0);

      // Assert
      expect(exception.message).toBe(
        'Acciones insuficientes. Requerido: 10, Disponible: 0',
      );
    });

    it('should handle large quantities', () => {
      // Arrange & Act
      const exception = new InsufficientStockException(10000, 5000);

      // Assert
      expect(exception.message).toBe(
        'Acciones insuficientes. Requerido: 10000, Disponible: 5000',
      );
    });
  });

  describe('InvalidOrderException', () => {
    it('should create exception with custom message', () => {
      // Arrange & Act
      const message = 'Order quantity must be positive';
      const exception = new InvalidOrderException(message);

      // Assert
      expect(exception).toBeInstanceOf(Error);
      expect(exception).toBeInstanceOf(DomainException);
      expect(exception).toBeInstanceOf(InvalidOrderException);
      expect(exception.message).toBe(message);
      expect(exception.name).toBe('InvalidOrderException');
    });

    it('should handle different validation messages', () => {
      // Arrange & Act
      const message = 'Invalid order type for this instrument';
      const exception = new InvalidOrderException(message);

      // Assert
      expect(exception.message).toBe(message);
    });
  });

  describe('InstrumentNotFoundException', () => {
    it('should create exception with instrument id', () => {
      // Arrange & Act
      const instrumentId = 123;
      const exception = new InstrumentNotFoundException(instrumentId);

      // Assert
      expect(exception).toBeInstanceOf(Error);
      expect(exception).toBeInstanceOf(DomainException);
      expect(exception).toBeInstanceOf(InstrumentNotFoundException);
      expect(exception.message).toBe(`Instrumento no encontrado: ${instrumentId}`);
      expect(exception.name).toBe('InstrumentNotFoundException');
    });

    it('should handle different instrument ids', () => {
      // Arrange & Act
      const exception = new InstrumentNotFoundException(999);

      // Assert
      expect(exception.message).toBe('Instrumento no encontrado: 999');
    });
  });

  describe('MarketDataNotFoundException', () => {
    it('should create exception with instrument id', () => {
      // Arrange & Act
      const instrumentId = 456;
      const exception = new MarketDataNotFoundException(instrumentId);

      // Assert
      expect(exception).toBeInstanceOf(Error);
      expect(exception).toBeInstanceOf(DomainException);
      expect(exception).toBeInstanceOf(MarketDataNotFoundException);
      expect(exception.message).toBe(
        `Market data no encontrada para instrumento: ${instrumentId}`,
      );
      expect(exception.name).toBe('MarketDataNotFoundException');
    });

    it('should handle different instrument ids', () => {
      // Arrange & Act
      const exception = new MarketDataNotFoundException(1);

      // Assert
      expect(exception.message).toBe('Market data no encontrada para instrumento: 1');
    });
  });

  describe('UserAlreadyExistsException', () => {
    it('should create exception with email', () => {
      // Arrange & Act
      const email = 'user@example.com';
      const exception = new UserAlreadyExistsException(email);

      // Assert
      expect(exception).toBeInstanceOf(Error);
      expect(exception).toBeInstanceOf(DomainException);
      expect(exception).toBeInstanceOf(UserAlreadyExistsException);
      expect(exception.message).toBe(`Ya existe un usuario con el email: ${email}`);
      expect(exception.name).toBe('UserAlreadyExistsException');
    });

    it('should handle different email formats', () => {
      // Arrange & Act
      const exception = new UserAlreadyExistsException('john.doe@company.com');

      // Assert
      expect(exception.message).toBe(
        'Ya existe un usuario con el email: john.doe@company.com',
      );
    });
  });

  describe('Exception inheritance chain', () => {
    it('all domain exceptions should inherit from DomainException', () => {
      // Arrange & Act
      const exceptions = [
        new InsufficientFundsException(100, 50),
        new InsufficientStockException(10, 5),
        new InvalidOrderException('test'),
        new InstrumentNotFoundException(1),
        new MarketDataNotFoundException(1),
        new UserAlreadyExistsException('test@test.com'),
      ];

      // Assert
      exceptions.forEach((exception) => {
        expect(exception).toBeInstanceOf(DomainException);
        expect(exception).toBeInstanceOf(Error);
      });
    });

    it('all exceptions should be throwable', () => {
      // Assert
      expect(() => {
        throw new InsufficientFundsException(100, 50);
      }).toThrow(InsufficientFundsException);

      expect(() => {
        throw new InsufficientStockException(10, 5);
      }).toThrow(InsufficientStockException);

      expect(() => {
        throw new InvalidOrderException('test');
      }).toThrow(InvalidOrderException);

      expect(() => {
        throw new InstrumentNotFoundException(1);
      }).toThrow(InstrumentNotFoundException);

      expect(() => {
        throw new MarketDataNotFoundException(1);
      }).toThrow(MarketDataNotFoundException);

      expect(() => {
        throw new UserAlreadyExistsException('test@test.com');
      }).toThrow(UserAlreadyExistsException);
    });
  });
});
