const INVOICE_NUMBER_WIDTH = 4;

export class InvoiceNumber {
  private constructor(readonly value: string) {}

  static fromSequence(sequence: number): InvoiceNumber {
    if (!Number.isInteger(sequence) || sequence < 1) {
      throw new Error("Invoice sequence must be a positive integer.");
    }
    return new InvoiceNumber(String(sequence).padStart(INVOICE_NUMBER_WIDTH, "0"));
  }

  static fromValue(value: string): InvoiceNumber {
    if (!/^\d{4,}$/.test(value)) {
      throw new Error("Invoice number must be a zero-padded numeric string.");
    }
    return new InvoiceNumber(value);
  }

  toString(): string {
    return this.value;
  }
}
