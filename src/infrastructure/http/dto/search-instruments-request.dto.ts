import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SearchInstrumentsRequestDto {
  @ApiProperty({
    description: 'Texto de búsqueda (ticker o nombre del instrumento)',
    example: 'YPF',
    minLength: 1,
  })
  @IsString()
  @MinLength(1)
  search: string;
}
