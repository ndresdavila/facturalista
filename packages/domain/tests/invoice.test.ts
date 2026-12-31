import { describe, expect, it } from "vitest";
import { Invoice } from "../src/invoice/invoice.js";
import { InvoiceNumber } from "../src/invoice/invoice-number.js";
import { LineItem } from "../src/invoice/line-item.js";
import { Money } from "../src/shared/money.js";

const now = new Date("2026-12-31T12:00:00.000Z");

function sampleInvoice() {
  return Invoice.issue({
    id: "inv-1",
    number: InvoiceNumber.fromSequence(1),
    customerName: "Colmado Brisa",
    lines: [
      LineItem.create({
        description: "cajas de vasos",
        quantity: 10,
        unitPrice: Money.fromPesos(325.5),
        kind: "good",
      }),
    ],
    taxMode: "plus_itbis",
    discountPercent: 0,
    originalText: "Factúrale a Colmado Brisa...",
    now,
  });
}

describe("Invoice", () => {
  it("assigns totals and starts pending submission", () => {
    const invoice = sampleInvoice();

    expect(invoice.number.value).toBe("0001");
    expect(invoice.subtotal.toPesos()).toBe(3255);
    expect(invoice.itbis.toPesos()).toBe(585.9);
    expect(invoice.total.toPesos()).toBe(3840.9);
    expect(invoice.status).toBe("pending_submission");
  });

  it("keeps the same number after a timeout so a retry cannot duplicate it", () => {
    const invoice = sampleInvoice();
    invoice.markAwaitingRetry(now);

    expect(invoice.number.value).toBe("0001");
    expect(invoice.canRetry()).toBe(true);
    expect(invoice.submissionAttempts).toBe(1);
  });

  it("allows correcting a rejected invoice without issuing a new number", () => {
    const invoice = sampleInvoice();
    invoice.markRejected("Falta describir el servicio", now);
    invoice.replaceLines(
      [
        LineItem.create({
          description: "Reparación de motor",
          quantity: 3,
          unitPrice: Money.fromPesos(1200),
          kind: "service",
        }),
      ],
      now,
    );

    expect(invoice.number.value).toBe("0001");
    expect(invoice.status).toBe("pending_submission");
    expect(invoice.lines[0]?.description).toBe("Reparación de motor");
  });
});
