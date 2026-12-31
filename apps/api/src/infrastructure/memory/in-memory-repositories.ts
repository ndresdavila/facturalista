import { InvoiceDraft, type Invoice } from "@facturalista/domain";
import type { DraftRepository, InvoiceRepository } from "../../application/ports.js";

export class InMemoryDraftRepository implements DraftRepository {
  private readonly drafts = new Map<string, InvoiceDraft>();
  private readonly confirmed = new Map<string, string>();

  async save(draft: InvoiceDraft): Promise<void> {
    this.drafts.set(draft.id, draft);
  }

  async findById(id: string): Promise<InvoiceDraft | null> {
    return this.drafts.get(id) ?? null;
  }

  async markConfirmed(draftId: string, invoiceId: string): Promise<void> {
    this.confirmed.set(draftId, invoiceId);
  }

  async findConfirmedInvoiceId(draftId: string): Promise<string | null> {
    return this.confirmed.get(draftId) ?? null;
  }
}

export class InMemoryInvoiceRepository implements InvoiceRepository {
  private readonly invoices = new Map<string, Invoice>();
  private sequence = 0;

  async save(invoice: Invoice): Promise<void> {
    this.invoices.set(invoice.id, invoice);
  }

  async findById(id: string): Promise<Invoice | null> {
    return this.invoices.get(id) ?? null;
  }

  async list(): Promise<Invoice[]> {
    return [...this.invoices.values()].sort(
      (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
    );
  }

  async nextSequence(): Promise<number> {
    this.sequence += 1;
    return this.sequence;
  }
}
