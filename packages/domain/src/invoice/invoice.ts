import { Money } from "../shared/money.js";
import { InvoiceNumber } from "./invoice-number.js";
import { LineItem, type LineItemKind } from "./line-item.js";
import { calculateTax, type TaxMode } from "./tax.js";

export type InvoiceStatus =
  | "pending_submission"
  | "accepted"
  | "rejected"
  | "awaiting_retry";

export type InvoiceLineSnapshot = {
  description: string;
  quantity: number;
  unitPricePesos: number;
  kind: LineItemKind;
};

export type InvoiceProps = {
  id: string;
  number: InvoiceNumber;
  customerName: string;
  lines: LineItem[];
  taxMode: TaxMode;
  discountPercent: number;
  subtotal: Money;
  itbis: Money;
  total: Money;
  status: InvoiceStatus;
  confirmationCode: string | null;
  rejectionReason: string | null;
  submissionAttempts: number;
  originalText: string;
  createdAt: Date;
  updatedAt: Date;
};

export class Invoice {
  readonly id: string;
  readonly number: InvoiceNumber;
  readonly customerName: string;
  readonly taxMode: TaxMode;
  readonly discountPercent: number;
  readonly originalText: string;
  readonly createdAt: Date;

  lines: LineItem[];
  subtotal: Money;
  itbis: Money;
  total: Money;

  status: InvoiceStatus;
  confirmationCode: string | null;
  rejectionReason: string | null;
  submissionAttempts: number;
  updatedAt: Date;

  private constructor(props: InvoiceProps) {
    this.id = props.id;
    this.number = props.number;
    this.customerName = props.customerName;
    this.lines = props.lines;
    this.taxMode = props.taxMode;
    this.discountPercent = props.discountPercent;
    this.subtotal = props.subtotal;
    this.itbis = props.itbis;
    this.total = props.total;
    this.status = props.status;
    this.confirmationCode = props.confirmationCode;
    this.rejectionReason = props.rejectionReason;
    this.submissionAttempts = props.submissionAttempts;
    this.originalText = props.originalText;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static issue(props: {
    id: string;
    number: InvoiceNumber;
    customerName: string;
    lines: LineItem[];
    taxMode: TaxMode;
    discountPercent: number;
    originalText: string;
    now: Date;
  }): Invoice {
    if (!props.customerName.trim()) {
      throw new Error("Customer name is required.");
    }
    if (props.lines.length === 0) {
      throw new Error("At least one line item is required.");
    }

    const gross = props.lines.reduce((sum, line) => sum.add(line.lineTotal()), Money.zero());
    const discounted = gross.multiply(1 - props.discountPercent / 100);
    const tax = calculateTax(discounted, props.taxMode);

    return new Invoice({
      id: props.id,
      number: props.number,
      customerName: props.customerName.trim(),
      lines: props.lines,
      taxMode: props.taxMode,
      discountPercent: props.discountPercent,
      subtotal: tax.subtotal,
      itbis: tax.itbis,
      total: tax.total,
      status: "pending_submission",
      confirmationCode: null,
      rejectionReason: null,
      submissionAttempts: 0,
      originalText: props.originalText,
      createdAt: props.now,
      updatedAt: props.now,
    });
  }

  static rehydrate(props: InvoiceProps): Invoice {
    return new Invoice(props);
  }

  markAccepted(confirmationCode: string, now: Date): void {
    this.status = "accepted";
    this.confirmationCode = confirmationCode;
    this.rejectionReason = null;
    this.submissionAttempts += 1;
    this.updatedAt = now;
  }

  markRejected(reason: string, now: Date): void {
    this.status = "rejected";
    this.confirmationCode = null;
    this.rejectionReason = reason;
    this.submissionAttempts += 1;
    this.updatedAt = now;
  }

  markAwaitingRetry(now: Date): void {
    this.status = "awaiting_retry";
    this.confirmationCode = null;
    this.rejectionReason = null;
    this.submissionAttempts += 1;
    this.updatedAt = now;
  }

  replaceLines(lines: LineItem[], now: Date): void {
    if (this.status !== "rejected") {
      throw new Error("Only a rejected invoice can be corrected.");
    }
    if (lines.length === 0) {
      throw new Error("At least one line item is required.");
    }

    const gross = lines.reduce((sum, line) => sum.add(line.lineTotal()), Money.zero());
    const discounted = gross.multiply(1 - this.discountPercent / 100);
    const tax = calculateTax(discounted, this.taxMode);

    this.lines = lines;
    this.subtotal = tax.subtotal;
    this.itbis = tax.itbis;
    this.total = tax.total;
    this.status = "pending_submission";
    this.rejectionReason = null;
    this.updatedAt = now;
  }

  canRetry(): boolean {
    return this.status === "awaiting_retry" || this.status === "pending_submission";
  }

  snapshotLines(): InvoiceLineSnapshot[] {
    return this.lines.map((line) => ({
      description: line.description,
      quantity: line.quantity,
      unitPricePesos: line.unitPrice.toPesos(),
      kind: line.kind,
    }));
  }
}
