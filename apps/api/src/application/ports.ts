import type { Invoice, InvoiceDraft } from "@facturalista/domain";

export type InterpretationResult = {
  customerName: string;
  lines: InvoiceDraft["lines"];
  taxMode: InvoiceDraft["taxMode"];
  discountPercent: number;
  issues: InvoiceDraft["issues"];
  source: "rules" | "llm";
};

export interface OrderInterpreter {
  interpret(originalText: string): Promise<InterpretationResult>;
}

export interface DraftRepository {
  save(draft: InvoiceDraft): Promise<void>;
  findById(id: string): Promise<InvoiceDraft | null>;
  markConfirmed(draftId: string, invoiceId: string): Promise<void>;
  findConfirmedInvoiceId(draftId: string): Promise<string | null>;
}

export interface InvoiceRepository {
  save(invoice: Invoice): Promise<void>;
  findById(id: string): Promise<Invoice | null>;
  list(): Promise<Invoice[]>;
  nextSequence(): Promise<number>;
}

export type FiscalSubmission = {
  invoiceId: string;
  invoiceNumber: string;
  customerName: string;
  lines: Array<{ description: string; quantity: number; kind: "good" | "service" }>;
  subtotalPesos: number;
  itbisPesos: number;
  totalPesos: number;
};

export type FiscalResponse =
  | { outcome: "accepted"; confirmationCode: string }
  | { outcome: "rejected"; reason: string }
  | { outcome: "timeout" };

export interface FiscalGateway {
  submit(payload: FiscalSubmission): Promise<FiscalResponse>;
}

export interface Clock {
  now(): Date;
}

export interface IdGenerator {
  next(): string;
}
