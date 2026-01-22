import { IsEnum, IsNumber, IsOptional, Min, ValidateIf } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderSide, OrderType } from '@domain/enums';

export class CreateOrderRequestDto {
  @ApiProperty({
    description: 'ID del usuario que envía la orden',
    example: 1,
  })
  @IsNumber()
  userId: number;

  @ApiProperty({
    description: 'ID del instrumento financiero',
    example: 47,
  })
  @IsNumber()
  instrumentId: number;

  @ApiProperty({
    description: 'Lado de la orden',
    enum: OrderSide,
    example: OrderSide.BUY,
  })
  @IsEnum(OrderSide)
  side: OrderSide;

  @ApiProperty({
    description: 'Tipo de orden',
    enum: OrderType,
    example: OrderType.MARKET,
  })
  @IsEnum(OrderType)
  type: OrderType;

  @ApiPropertyOptional({
    description: 'Cantidad exacta de acciones (no se admiten fracciones). No puede enviarse junto con amount.',
    example: 10,
    minimum: 1,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  quantity?: number;

  @ApiPropertyOptional({
    description: 'Monto total en pesos. Se calcula automáticamente la cantidad máxima de acciones. No puede enviarse junto con quantity.',
    example: 5000,
    minimum: 0.01,
  })
  @IsOptional()
  @IsNumber()
  @Min(0.01)
  amount?: number;

  @ApiPropertyOptional({
    description: 'Precio límite (obligatorio solo para órdenes LIMIT)',
    example: 920.50,
    minimum: 0.01,
  })
  @ValidateIf((o) => o.type === OrderType.LIMIT)
  @IsNumber()
  @Min(0.01)
  price?: number;
}
