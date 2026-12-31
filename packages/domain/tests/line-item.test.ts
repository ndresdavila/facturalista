import { describe, expect, it } from "vitest";
import { LineItem } from "../src/invoice/line-item.js";
import { Money } from "../src/shared/money.js";

describe("LineItem", () => {
  it("rejects a zero quantity", () => {
    expect(() =>
      LineItem.create({
        description: "silla",
        quantity: 0,
        unitPrice: Money.fromPesos(1500),
        kind: "good",
      }),
    ).toThrow(/Quantity/);
  });
});
