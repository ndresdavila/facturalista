import { describe, expect, it } from "vitest";
import { InvoiceDraft } from "../src/invoice/draft.js";

describe("discounted drafts", () => {
  it("applies a 10% discount before adding ITBIS", () => {
    const draft = new InvoiceDraft({
      id: "draft-discount",
      originalText: "Cóbrale a Librería Nube 4 cajas de papel...",
      customerName: "Librería Nube",
      lines: [{ description: "cajas de papel", quantity: 4, unitPricePesos: 1250, kind: "good" }],
      taxMode: "plus_itbis",
      discountPercent: 10,
      issues: [],
    });

    const totals = draft.previewTotals();
    expect(totals?.subtotal.toPesos()).toBe(4500);
    expect(totals?.itbis.toPesos()).toBe(810);
    expect(totals?.total.toPesos()).toBe(5310);
  });
});
