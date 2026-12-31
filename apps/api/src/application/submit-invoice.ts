import type { Invoice } from "@facturalista/domain";
import type { Clock, FiscalGateway, InvoiceRepository } from "./ports.js";

export class SubmitInvoice {
  constructor(
    private readonly invoices: InvoiceRepository,
    private readonly fiscal: FiscalGateway,
    private readonly clock: Clock,
  ) {}

  async execute(invoice: Invoice): Promise<Invoice> {
    const response = await this.fiscal.submit({
      invoiceId: invoice.id,
      invoiceNumber: invoice.number.value,
      customerName: invoice.customerName,
      lines: invoice.lines.map((line) => ({
        description: line.description,
        quantity: line.quantity,
        kind: line.kind,
      })),
      subtotalPesos: invoice.subtotal.toPesos(),
      itbisPesos: invoice.itbis.toPesos(),
      totalPesos: invoice.total.toPesos(),
    });

    const now = this.clock.now();
    if (response.outcome === "accepted") {
      invoice.markAccepted(response.confirmationCode, now);
    } else if (response.outcome === "rejected") {
      invoice.markRejected(response.reason, now);
    } else {
      invoice.markAwaitingRetry(now);
    }

    await this.invoices.save(invoice);
    return invoice;
  }
}
