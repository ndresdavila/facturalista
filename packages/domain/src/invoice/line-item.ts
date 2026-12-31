import { Money } from "../shared/money.js";

export type LineItemKind = "good" | "service";

export type LineItemProps = {
  description: string;
  quantity: number;
  unitPrice: Money;
  kind: LineItemKind;
};

export class LineItem {
  readonly description: string;
  readonly quantity: number;
  readonly unitPrice: Money;
  readonly kind: LineItemKind;

  private constructor(props: LineItemProps) {
    this.description = props.description.trim();
    this.quantity = props.quantity;
    this.unitPrice = props.unitPrice;
    this.kind = props.kind;
  }

  static create(props: LineItemProps): LineItem {
    if (!Number.isFinite(props.quantity) || props.quantity <= 0) {
      throw new Error("Quantity must be greater than zero.");
    }
    if (props.unitPrice.isNegative() || props.unitPrice.isZero()) {
      throw new Error("Unit price must be greater than zero.");
    }
    return new LineItem(props);
  }

  lineTotal(): Money {
    return this.unitPrice.multiply(this.quantity);
  }

  hasDescription(): boolean {
    return this.description.length > 0;
  }
}
