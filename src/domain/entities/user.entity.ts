export class User {
  constructor(
    public readonly id: number,
    public readonly email: string,
    public readonly accountNumber: string,
  ) {}

  static create(params: {
    id: number;
    email: string;
    accountNumber: string;
  }): User {
    return new User(params.id, params.email, params.accountNumber);
  }
}
