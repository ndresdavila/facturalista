export type TaxMode = "plus_itbis" | "itbis_included";
export type LineKind = "good" | "service";
export type InvoiceStatus = "pending_submission" | "accepted" | "rejected" | "awaiting_retry";

export type DraftLine = {
  description: string;
  quantity: number;
  unitPricePesos: number;
  kind: LineKind;
};

export type Draft = {
  id: string;
  originalText: string;
  customerName: string;
  lines: DraftLine[];
  taxMode: TaxMode;
  discountPercent: number;
  issues: Array<{ code: string; message: string }>;
  canConfirm: boolean;
  totals: { subtotal: number; itbis: number; total: number } | null;
};

export type Invoice = {
  id: string;
  number: string;
  customerName: string;
  lines: DraftLine[];
  taxMode: TaxMode;
  discountPercent: number;
  subtotal: number;
  itbis: number;
  total: number;
  status: InvoiceStatus;
  confirmationCode: string | null;
  rejectionReason: string | null;
  submissionAttempts: number;
  originalText: string;
};
