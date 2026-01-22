import { User } from '@domain/entities';
import { UserRepositoryPort } from '@domain/ports';
import { UserAlreadyExistsException } from '@domain/exceptions';
import { CreateUserCommand } from '../commands';
import { UserDto } from '../dto';

export class CreateUserUseCase {
  constructor(private readonly userRepository: UserRepositoryPort) {}

  async execute(command: CreateUserCommand): Promise<UserDto> {
    // Validar que el email no exista
    const existingUser = await this.userRepository.findByEmail(command.email);
    if (existingUser) {
      throw new UserAlreadyExistsException(command.email);
    }

    // Generar el siguiente número de cuenta (formato: 10001, 10002, etc.)
    const accountNumber = await this.userRepository.getNextAccountNumber();

    // Crear usuario
    const user = User.create({
      id: 0, // Se asignará en DB
      email: command.email,
      accountNumber: accountNumber,
    });

    const savedUser = await this.userRepository.save(user);

    return UserDto.fromDomain(savedUser);
  }
}
