import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import {
  DomainException,
  InsufficientFundsException,
  InsufficientStockException,
  InvalidOrderException,
  InstrumentNotFoundException,
  MarketDataNotFoundException,
  UserAlreadyExistsException,
} from '@domain/exceptions';

@Catch(DomainException)
export class DomainExceptionFilter implements ExceptionFilter {
  catch(exception: DomainException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.BAD_REQUEST;

    if (
      exception instanceof InsufficientFundsException ||
      exception instanceof InsufficientStockException ||
      exception instanceof InvalidOrderException
    ) {
      status = HttpStatus.BAD_REQUEST;
    } else if (
      exception instanceof InstrumentNotFoundException ||
      exception instanceof MarketDataNotFoundException
    ) {
      status = HttpStatus.NOT_FOUND;
    } else if (exception instanceof UserAlreadyExistsException) {
      status = HttpStatus.CONFLICT;
    }

    response.status(status).json({
      statusCode: status,
      message: exception.message,
      error: exception.name,
    });
  }
}
