import { Money } from "../shared/money.js";
import { LineItem, type LineItemKind } from "./line-item.js";
import { calculateTax, type TaxBreakdown, type TaxMode } from "./tax.js";

export type DraftIssueCode =
  | "missing_customer"
  | "missing_items"
  | "missing_description"
  | "ambiguous_request"
  | "unsafe_instruction"
  | "invalid_amount";

export type DraftIssue = {
  code: DraftIssueCode;
  message: string;
};

export type DraftLineInput = {
  description: string;
  quantity: number;
  unitPricePesos: number;
  kind: LineItemKind;
};

export type InvoiceDraftProps = {
  id: string;
  originalText: string;
  customerName: string;
  lines: DraftLineInput[];
  taxMode: TaxMode;
  discountPercent: number;
  issues: DraftIssue[];
};

export class InvoiceDraft {
  readonly id: string;
  readonly originalText: string;
  readonly customerName: string;
  readonly lines: DraftLineInput[];
  readonly taxMode: TaxMode;
  readonly discountPercent: number;
  readonly issues: DraftIssue[];

  constructor(props: InvoiceDraftProps) {
    this.id = props.id;
    this.originalText = props.originalText;
    this.customerName = props.customerName.trim();
    this.lines = props.lines;
    this.taxMode = props.taxMode;
    this.discountPercent = props.discountPercent;
    this.issues = props.issues;
  }

  canConfirm(): boolean {
    return this.blockingIssues().length === 0;
  }

  blockingIssues(): DraftIssue[] {
    const issues = [...this.issues];

    if (!this.customerName) {
      issues.push({
        code: "missing_customer",
        message: "Falta el nombre del cliente.",
      });
    }

    if (this.lines.length === 0) {
      issues.push({
        code: "missing_items",
        message: "Faltan productos, cantidades o montos.",
      });
    }

    for (const line of this.lines) {
      if (!line.description.trim()) {
        issues.push({
          code: "missing_description",
          message: "Cada línea necesita una descripción.",
        });
      }
      if (line.quantity <= 0 || line.unitPricePesos <= 0) {
        issues.push({
          code: "invalid_amount",
          message: "Las cantidades y los precios deben ser mayores que cero.",
        });
      }
    }

    if (this.discountPercent < 0 || this.discountPercent >= 100) {
      issues.push({
        code: "invalid_amount",
        message: "El descuento debe estar entre 0 y 99.99%.",
      });
    }

    return uniqueIssues(issues);
  }

  previewTotals(): TaxBreakdown | null {
    if (this.lines.length === 0) {
      return null;
    }

    try {
      const items = this.lines.map((line) =>
        LineItem.create({
          description: line.description || "Pendiente",
          quantity: line.quantity,
          unitPrice: Money.fromPesos(line.unitPricePesos),
          kind: line.kind,
        }),
      );
      const gross = items.reduce((sum, item) => sum.add(item.lineTotal()), Money.zero());
      const discounted = gross.multiply(1 - this.discountPercent / 100);
      return calculateTax(discounted, this.taxMode);
    } catch {
      return null;
    }
  }
}

function uniqueIssues(issues: DraftIssue[]): DraftIssue[] {
  const seen = new Set<string>();
  return issues.filter((issue) => {
    const key = `${issue.code}:${issue.message}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}
