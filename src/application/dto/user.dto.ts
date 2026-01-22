import { User } from '@domain/entities';

export class UserDto {
  constructor(
    public readonly id: number,
    public readonly email: string,
    public readonly accountNumber: string,
  ) {}

  static fromDomain(user: User): UserDto {
    return new UserDto(user.id, user.email, user.accountNumber);
  }
}
