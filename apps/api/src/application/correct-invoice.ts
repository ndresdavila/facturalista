import { LineItem, Money, type DraftLineInput, type Invoice } from "@facturalista/domain";
import { ApplicationError } from "./errors.js";
import type { Clock, InvoiceRepository } from "./ports.js";
import { SubmitInvoice } from "./submit-invoice.js";

export class CorrectInvoice {
  constructor(
    private readonly invoices: InvoiceRepository,
    private readonly submitInvoice: SubmitInvoice,
    private readonly clock: Clock,
  ) {}

  async execute(invoiceId: string, lines: DraftLineInput[]): Promise<Invoice> {
    const invoice = await this.invoices.findById(invoiceId);
    if (!invoice) {
      throw new ApplicationError("No encontré esa factura.", "invoice_not_found", 404);
    }
    if (invoice.status !== "rejected") {
      throw new ApplicationError(
        "Solo se puede corregir una factura rechazada.",
        "correction_not_allowed",
      );
    }

    invoice.replaceLines(
      lines.map((line) =>
        LineItem.create({
          description: line.description,
          quantity: line.quantity,
          unitPrice: Money.fromPesos(line.unitPricePesos),
          kind: line.kind,
        }),
      ),
      this.clock.now(),
    );

    await this.invoices.save(invoice);
    return this.submitInvoice.execute(invoice);
  }
}
