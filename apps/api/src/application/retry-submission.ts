import type { Invoice } from "@facturalista/domain";
import { ApplicationError } from "./errors.js";
import type { InvoiceRepository } from "./ports.js";
import { SubmitInvoice } from "./submit-invoice.js";

export class RetrySubmission {
  constructor(
    private readonly invoices: InvoiceRepository,
    private readonly submitInvoice: SubmitInvoice,
  ) {}

  async execute(invoiceId: string): Promise<Invoice> {
    const invoice = await this.invoices.findById(invoiceId);
    if (!invoice) {
      throw new ApplicationError("No encontré esa factura.", "invoice_not_found", 404);
    }
    if (!invoice.canRetry()) {
      throw new ApplicationError(
        "Solo se puede reintentar una factura que no recibió respuesta.",
        "retry_not_allowed",
      );
    }
    return this.submitInvoice.execute(invoice);
  }
}
