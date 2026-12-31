import { describe, expect, it } from "vitest";
import { InvoiceDraft } from "../src/invoice/draft.js";

describe("InvoiceDraft", () => {
  it("blocks confirmation when the order is incomplete", () => {
    const draft = new InvoiceDraft({
      id: "draft-1",
      originalText: "klk, mándale la factura a Juan por lo de siempre",
      customerName: "Juan",
      lines: [],
      taxMode: "plus_itbis",
      discountPercent: 0,
      issues: [
        {
          code: "ambiguous_request",
          message: "El pedido no indica productos ni montos.",
        },
      ],
    });

    expect(draft.canConfirm()).toBe(false);
    expect(draft.blockingIssues().map((issue) => issue.code)).toContain("missing_items");
  });

  it("previews ITBIS for a complete draft", () => {
    const draft = new InvoiceDraft({
      id: "draft-2",
      originalText: "Factúrale a Muebles Sol 2 sillas...",
      customerName: "Muebles Sol",
      lines: [
        { description: "sillas", quantity: 2, unitPricePesos: 1500, kind: "good" },
        { description: "mesa", quantity: 1, unitPricePesos: 4000, kind: "good" },
      ],
      taxMode: "plus_itbis",
      discountPercent: 0,
      issues: [],
    });

    expect(draft.canConfirm()).toBe(true);
    expect(draft.previewTotals()?.total.toPesos()).toBe(8260);
  });
});
