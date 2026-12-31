import { Invoice, InvoiceNumber, LineItem, Money } from "@facturalista/domain";
import { ApplicationError } from "./errors.js";
import type { Clock, DraftRepository, IdGenerator, InvoiceRepository } from "./ports.js";
import { SubmitInvoice } from "./submit-invoice.js";

export class ConfirmDraft {
  constructor(
    private readonly drafts: DraftRepository,
    private readonly invoices: InvoiceRepository,
    private readonly submitInvoice: SubmitInvoice,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(draftId: string): Promise<Invoice> {
    const alreadyConfirmed = await this.drafts.findConfirmedInvoiceId(draftId);
    if (alreadyConfirmed) {
      const existing = await this.invoices.findById(alreadyConfirmed);
      if (existing) {
        return existing;
      }
    }

    const draft = await this.drafts.findById(draftId);
    if (!draft) {
      throw new ApplicationError("No encontré ese borrador.", "draft_not_found", 404);
    }

    if (!draft.canConfirm()) {
      throw new ApplicationError(
        draft.blockingIssues()[0]?.message ?? "El borrador todavía no se puede confirmar.",
        "draft_incomplete",
      );
    }

    const sequence = await this.invoices.nextSequence();
    const invoice = Invoice.issue({
      id: this.ids.next(),
      number: InvoiceNumber.fromSequence(sequence),
      customerName: draft.customerName,
      lines: draft.lines.map((line) =>
        LineItem.create({
          description: line.description,
          quantity: line.quantity,
          unitPrice: Money.fromPesos(line.unitPricePesos),
          kind: line.kind,
        }),
      ),
      taxMode: draft.taxMode,
      discountPercent: draft.discountPercent,
      originalText: draft.originalText,
      now: this.clock.now(),
    });

    await this.invoices.save(invoice);
    await this.drafts.markConfirmed(draft.id, invoice.id);
    return this.submitInvoice.execute(invoice);
  }
}
