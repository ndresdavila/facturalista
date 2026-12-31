import {
  Invoice,
  InvoiceDraft,
  InvoiceNumber,
  LineItem,
  Money,
  type DraftIssue,
  type DraftLineInput,
  type InvoiceStatus,
  type TaxMode,
} from "@facturalista/domain";
import type Database from "better-sqlite3";
import type { DraftRepository, InvoiceRepository } from "../../application/ports.js";

type DraftRow = {
  id: string;
  payload: string;
  confirmed_invoice_id: string | null;
};

type InvoiceRow = {
  id: string;
  payload: string;
};

type StoredDraft = {
  id: string;
  originalText: string;
  customerName: string;
  lines: DraftLineInput[];
  taxMode: TaxMode;
  discountPercent: number;
  issues: DraftIssue[];
};

type StoredInvoice = {
  id: string;
  number: string;
  customerName: string;
  lines: Array<{
    description: string;
    quantity: number;
    unitPricePesos: number;
    kind: "good" | "service";
  }>;
  taxMode: TaxMode;
  discountPercent: number;
  subtotalPesos: number;
  itbisPesos: number;
  totalPesos: number;
  status: InvoiceStatus;
  confirmationCode: string | null;
  rejectionReason: string | null;
  submissionAttempts: number;
  originalText: string;
  createdAt: string;
  updatedAt: string;
};

export class SqliteDraftRepository implements DraftRepository {
  constructor(private readonly db: Database.Database) {}

  async save(draft: InvoiceDraft): Promise<void> {
    const payload: StoredDraft = {
      id: draft.id,
      originalText: draft.originalText,
      customerName: draft.customerName,
      lines: draft.lines,
      taxMode: draft.taxMode,
      discountPercent: draft.discountPercent,
      issues: draft.issues,
    };

    this.db
      .prepare(
        `INSERT INTO drafts (id, payload, confirmed_invoice_id)
         VALUES (@id, @payload, NULL)
         ON CONFLICT(id) DO UPDATE SET payload = excluded.payload`,
      )
      .run({ id: draft.id, payload: JSON.stringify(payload) });
  }

  async findById(id: string): Promise<InvoiceDraft | null> {
    const row = this.db.prepare("SELECT id, payload, confirmed_invoice_id FROM drafts WHERE id = ?").get(id) as
      | DraftRow
      | undefined;
    if (!row) {
      return null;
    }
    const stored = JSON.parse(row.payload) as StoredDraft;
    return new InvoiceDraft(stored);
  }

  async markConfirmed(draftId: string, invoiceId: string): Promise<void> {
    this.db.prepare("UPDATE drafts SET confirmed_invoice_id = ? WHERE id = ?").run(invoiceId, draftId);
  }

  async findConfirmedInvoiceId(draftId: string): Promise<string | null> {
    const row = this.db.prepare("SELECT confirmed_invoice_id FROM drafts WHERE id = ?").get(draftId) as
      | { confirmed_invoice_id: string | null }
      | undefined;
    return row?.confirmed_invoice_id ?? null;
  }
}

export class SqliteInvoiceRepository implements InvoiceRepository {
  constructor(private readonly db: Database.Database) {}

  async save(invoice: Invoice): Promise<void> {
    const payload: StoredInvoice = {
      id: invoice.id,
      number: invoice.number.value,
      customerName: invoice.customerName,
      lines: invoice.snapshotLines(),
      taxMode: invoice.taxMode,
      discountPercent: invoice.discountPercent,
      subtotalPesos: invoice.subtotal.toPesos(),
      itbisPesos: invoice.itbis.toPesos(),
      totalPesos: invoice.total.toPesos(),
      status: invoice.status,
      confirmationCode: invoice.confirmationCode,
      rejectionReason: invoice.rejectionReason,
      submissionAttempts: invoice.submissionAttempts,
      originalText: invoice.originalText,
      createdAt: invoice.createdAt.toISOString(),
      updatedAt: invoice.updatedAt.toISOString(),
    };

    this.db
      .prepare(
        `INSERT INTO invoices (id, number, payload, created_at)
         VALUES (@id, @number, @payload, @createdAt)
         ON CONFLICT(id) DO UPDATE SET payload = excluded.payload`,
      )
      .run({
        id: invoice.id,
        number: invoice.number.value,
        payload: JSON.stringify(payload),
        createdAt: payload.createdAt,
      });
  }

  async findById(id: string): Promise<Invoice | null> {
    const row = this.db.prepare("SELECT id, payload FROM invoices WHERE id = ?").get(id) as InvoiceRow | undefined;
    return row ? rehydrate(JSON.parse(row.payload) as StoredInvoice) : null;
  }

  async list(): Promise<Invoice[]> {
    const rows = this.db
      .prepare("SELECT id, payload FROM invoices ORDER BY created_at DESC")
      .all() as InvoiceRow[];
    return rows.map((row) => rehydrate(JSON.parse(row.payload) as StoredInvoice));
  }

  async nextSequence(): Promise<number> {
    const next = this.db.transaction(() => {
      this.db.prepare("UPDATE sequences SET value = value + 1 WHERE name = 'invoice'").run();
      const row = this.db.prepare("SELECT value FROM sequences WHERE name = 'invoice'").get() as { value: number };
      return row.value;
    });
    return next();
  }
}

function rehydrate(stored: StoredInvoice): Invoice {
  return Invoice.rehydrate({
    id: stored.id,
    number: InvoiceNumber.fromValue(stored.number),
    customerName: stored.customerName,
    lines: stored.lines.map((line) =>
      LineItem.create({
        description: line.description,
        quantity: line.quantity,
        unitPrice: Money.fromPesos(line.unitPricePesos),
        kind: line.kind,
      }),
    ),
    taxMode: stored.taxMode,
    discountPercent: stored.discountPercent,
    subtotal: Money.fromPesos(stored.subtotalPesos),
    itbis: Money.fromPesos(stored.itbisPesos),
    total: Money.fromPesos(stored.totalPesos),
    status: stored.status,
    confirmationCode: stored.confirmationCode,
    rejectionReason: stored.rejectionReason,
    submissionAttempts: stored.submissionAttempts,
    originalText: stored.originalText,
    createdAt: new Date(stored.createdAt),
    updatedAt: new Date(stored.updatedAt),
  });
}
