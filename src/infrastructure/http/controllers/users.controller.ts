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
import { CreateUserUseCase } from '@application/use-cases';
import { CreateUserCommand } from '@application/commands';
import { CreateUserRequestDto } from '../dto';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly createUserUseCase: CreateUserUseCase) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Crear nuevo usuario',
    description: `
      Crea un nuevo usuario en el sistema y le asigna automáticamente un número de cuenta.
      
      El número de cuenta es auto-incremental empezando desde 10001.
      Cada nuevo usuario recibe el siguiente número disponible.
    `,
  })
  @ApiBody({ type: CreateUserRequestDto })
  @ApiResponse({
    status: 201,
    description: 'Usuario creado exitosamente',
    schema: {
      example: {
        id: 5,
        email: 'nuevo@example.com',
        accountNumber: '10005',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Email inválido',
  })
  @ApiResponse({
    status: 409,
    description: 'El email ya existe',
    schema: {
      example: {
        statusCode: 409,
        message: 'Ya existe un usuario con el email: usuario@example.com',
        error: 'UserAlreadyExistsException',
      },
    },
  })
  async create(
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
    dto: CreateUserRequestDto,
  ) {
    const command = new CreateUserCommand(dto.email);
    return await this.createUserUseCase.execute(command);
  }
}
