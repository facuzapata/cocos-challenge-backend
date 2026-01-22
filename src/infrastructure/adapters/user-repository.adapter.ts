import { Injectable } from '@nestjs/common';
import { User } from '@domain/entities';
import { UserRepositoryPort } from '@domain/ports';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class UserRepositoryAdapter implements UserRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: number): Promise<User | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    return user ? this.toDomain(user) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const user = await this.prisma.user.findFirst({
      where: { email },
    });

    return user ? this.toDomain(user) : null;
  }

  async save(user: User): Promise<User> {
    const created = await this.prisma.user.create({
      data: {
        email: user.email,
        accountNumber: user.accountNumber,
      },
    });

    return this.toDomain(created);
  }

  async getNextAccountNumber(): Promise<string> {
    // Obtener el último usuario por accountNumber
    const lastUser = await this.prisma.user.findFirst({
      orderBy: { accountNumber: 'desc' },
    });

    if (!lastUser || !lastUser.accountNumber) {
      return '10001'; // Primer usuario
    }

    // Incrementar el número de cuenta
    const nextNumber = parseInt(lastUser.accountNumber) + 1;
    return nextNumber.toString();
  }

  private toDomain(model: any): User {
    return User.create({
      id: model.id,
      email: model.email || '',
      accountNumber: model.accountNumber || '',
    });
  }
}
