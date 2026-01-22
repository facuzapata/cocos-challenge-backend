import { User } from '../entities';

export interface UserRepositoryPort {
  findById(id: number): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  save(user: User): Promise<User>;
  getNextAccountNumber(): Promise<string>;
}
