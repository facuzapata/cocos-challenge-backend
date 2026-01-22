import { Controller, Get, Query, ValidationPipe } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { SearchInstrumentsUseCase } from '@application/use-cases';
import { SearchInstrumentsRequestDto } from '../dto';

@ApiTags('instruments')
@Controller('instruments')
export class InstrumentsController {
  constructor(
    private readonly searchInstrumentsUseCase: SearchInstrumentsUseCase,
  ) {}

  @Get('search')
  @ApiOperation({
    summary: 'Buscar instrumentos financieros',
    description: `
      Busca instrumentos por ticker o nombre (case-insensitive).
      
      Soporta búsqueda parcial. Ejemplo:
      - "YPF" encontrará "YPFD" y "Y.P.F. S.A."
      - "Banco" encontrará "Banco Macro", "Banco Frances", etc.
    `,
  })
  @ApiQuery({
    name: 'search',
    description: 'Texto de búsqueda (ticker o nombre)',
    example: 'YPF',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de instrumentos que coinciden con la búsqueda',
    schema: {
      example: [
        {
          id: 50,
          ticker: 'YPFD',
          name: 'Y.P.F. S.A.',
          type: 'ACCIONES',
        },
      ],
    },
  })
  async search(
    @Query(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
    dto: SearchInstrumentsRequestDto,
  ) {
    return await this.searchInstrumentsUseCase.execute(dto.search);
  }
}
