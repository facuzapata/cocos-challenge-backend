import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { GetPortfolioUseCase } from '@application/use-cases';

@ApiTags('portfolio')
@Controller('portfolio')
export class PortfolioController {
  constructor(private readonly getPortfolioUseCase: GetPortfolioUseCase) {}

  @Get(':userId')
  @ApiOperation({
    summary: 'Obtener portfolio del usuario',
    description: `
      Retorna el portfolio completo de un usuario, calculado en tiempo real a partir de sus órdenes ejecutadas (FILLED).
      
      **El portfolio NO se persiste en base de datos**, se deriva de:
      - Cash disponible = CASH_IN - CASH_OUT - (BUY × price) + (SELL × price)
      - Cantidad de acciones = Σ BUY - Σ SELL
      - Valor de mercado = quantity × último precio (close)
      - Rendimiento diario = ((close - previousClose) / previousClose) × 100
      
      Solo se muestran posiciones con cantidad > 0.
    `,
  })
  @ApiParam({
    name: 'userId',
    description: 'ID del usuario',
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'Portfolio del usuario',
    schema: {
      example: {
        totalValue: 925837.50,
        availableCash: 854000.00,
        positions: [
          {
            ticker: 'YPFD',
            name: 'Y.P.F. S.A.',
            quantity: 90,
            marketValue: 83166.50,
            dailyReturn: 0.44,
          },
        ],
      },
    },
  })
  async getPortfolio(@Param('userId', ParseIntPipe) userId: number) {
    return await this.getPortfolioUseCase.execute(userId);
  }
}
