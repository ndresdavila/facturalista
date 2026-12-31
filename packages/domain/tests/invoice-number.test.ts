import { describe, expect, it } from "vitest";
import { InvoiceNumber } from "../src/invoice/invoice-number.js";

describe("InvoiceNumber", () => {
  it("pads the first invoice as 0001", () => {
    expect(InvoiceNumber.fromSequence(1).value).toBe("0001");
  });

  it("keeps later numbers consecutive", () => {
    expect(InvoiceNumber.fromSequence(12).value).toBe("0012");
  });
});
