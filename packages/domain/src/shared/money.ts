const CENTS_PER_PESO = 100;

export class Money {
  private constructor(readonly cents: number) {
    if (!Number.isInteger(cents)) {
      throw new Error("Money must be stored as integer cents.");
    }
  }

  static zero(): Money {
    return new Money(0);
  }

  static fromCents(cents: number): Money {
    return new Money(cents);
  }

  static fromPesos(pesos: number): Money {
    if (!Number.isFinite(pesos)) {
      throw new Error("Amount must be a finite number.");
    }
    return new Money(Math.round(pesos * CENTS_PER_PESO));
  }

  add(other: Money): Money {
    return new Money(this.cents + other.cents);
  }

  subtract(other: Money): Money {
    return new Money(this.cents - other.cents);
  }

  multiply(factor: number): Money {
    if (!Number.isFinite(factor)) {
      throw new Error("Factor must be a finite number.");
    }
    return new Money(Math.round(this.cents * factor));
  }

  percentage(percent: number): Money {
    return this.multiply(percent / 100);
  }

  isNegative(): boolean {
    return this.cents < 0;
  }

  isZero(): boolean {
    return this.cents === 0;
  }

  toPesos(): number {
    return this.cents / CENTS_PER_PESO;
  }

  equals(other: Money): boolean {
    return this.cents === other.cents;
  }
}
