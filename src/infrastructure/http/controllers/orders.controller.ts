import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
} from '@nestjs/swagger';
import { CreateOrderUseCase } from '@application/use-cases';
import { CreateOrderCommand } from '@application/commands';
import { CreateOrderRequestDto } from '../dto';

@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly createOrderUseCase: CreateOrderUseCase) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Enviar orden al mercado',
    description: `
      Permite enviar una orden de compra o venta de activos.
      
      **Tipos de órdenes:**
      - **MARKET**: Se ejecuta inmediatamente al precio de mercado actual (status: FILLED)
      - **LIMIT**: Se ejecuta al precio especificado (status: NEW, requiere campo 'price')
      
      **Lados de la orden:**
      - **BUY**: Compra de activos (requiere fondos suficientes)
      - **SELL**: Venta de activos (requiere acciones suficientes)
      - **CASH_IN**: Transferencia entrante de efectivo
      - **CASH_OUT**: Transferencia saliente de efectivo
      
      **Importante:**
      - Enviar 'quantity' O 'amount', nunca ambos
      - No se admiten fracciones de acciones
      - Si no hay fondos/acciones suficientes, la orden se rechaza (status: REJECTED)
    `,
  })
  @ApiBody({ type: CreateOrderRequestDto })
  @ApiResponse({
    status: 201,
    description: 'Orden creada exitosamente',
    schema: {
      example: {
        id: 123,
        instrumentId: 47,
        side: 'BUY',
        size: 10,
        price: 921.80,
        type: 'MARKET',
        status: 'FILLED',
        datetime: '2023-07-14T10:30:00.000Z',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Fondos o acciones insuficientes, validación fallida',
    schema: {
      example: {
        statusCode: 400,
        message: 'Fondos insuficientes. Requerido: $9218, Disponible: $5000',
        error: 'InsufficientFundsException',
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Instrumento o market data no encontrados',
  })
  async create(
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
    dto: CreateOrderRequestDto,
  ) {
    const command = new CreateOrderCommand(
      dto.userId,
      dto.instrumentId,
      dto.side,
      dto.type,
      dto.quantity,
      dto.amount,
      dto.price,
    );

    return await this.createOrderUseCase.execute(command);
  }
}
