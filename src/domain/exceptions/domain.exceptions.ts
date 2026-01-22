export class DomainException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainException';
  }
}

export class InsufficientFundsException extends DomainException {
  constructor(required: number, available: number) {
    super(
      `Fondos insuficientes. Requerido: $${required}, Disponible: $${available}`,
    );
    this.name = 'InsufficientFundsException';
  }
}

export class InsufficientStockException extends DomainException {
  constructor(required: number, available: number) {
    super(
      `Acciones insuficientes. Requerido: ${required}, Disponible: ${available}`,
    );
    this.name = 'InsufficientStockException';
  }
}

export class InvalidOrderException extends DomainException {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidOrderException';
  }
}

export class InstrumentNotFoundException extends DomainException {
  constructor(instrumentId: number) {
    super(`Instrumento no encontrado: ${instrumentId}`);
    this.name = 'InstrumentNotFoundException';
  }
}

export class MarketDataNotFoundException extends DomainException {
  constructor(instrumentId: number) {
    super(`Market data no encontrada para instrumento: ${instrumentId}`);
    this.name = 'MarketDataNotFoundException';
  }
}

export class UserAlreadyExistsException extends DomainException {
  constructor(email: string) {
    super(`Ya existe un usuario con el email: ${email}`);
    this.name = 'UserAlreadyExistsException';
  }
}
