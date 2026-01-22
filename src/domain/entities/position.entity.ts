export class Position {
  constructor(
    public readonly ticker: string,
    public readonly instrumentName: string,
    public readonly quantity: number,
    public readonly marketValue: number,
    public readonly dailyReturn: number,
  ) {}
}
