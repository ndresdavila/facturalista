import type { Invoice, InvoiceDraft } from "@facturalista/domain";

export function serializeDraft(draft: InvoiceDraft) {
  const totals = draft.previewTotals();
  return {
    id: draft.id,
    originalText: draft.originalText,
    customerName: draft.customerName,
    lines: draft.lines,
    taxMode: draft.taxMode,
    discountPercent: draft.discountPercent,
    issues: draft.blockingIssues(),
    canConfirm: draft.canConfirm(),
    totals: totals
      ? {
          subtotal: totals.subtotal.toPesos(),
          itbis: totals.itbis.toPesos(),
          total: totals.total.toPesos(),
        }
      : null,
  };
}

export function serializeInvoice(invoice: Invoice) {
  return {
    id: invoice.id,
    number: invoice.number.value,
    customerName: invoice.customerName,
    lines: invoice.snapshotLines(),
    taxMode: invoice.taxMode,
    discountPercent: invoice.discountPercent,
    subtotal: invoice.subtotal.toPesos(),
    itbis: invoice.itbis.toPesos(),
    total: invoice.total.toPesos(),
    status: invoice.status,
    confirmationCode: invoice.confirmationCode,
    rejectionReason: invoice.rejectionReason,
    submissionAttempts: invoice.submissionAttempts,
    originalText: invoice.originalText,
    createdAt: invoice.createdAt.toISOString(),
    updatedAt: invoice.updatedAt.toISOString(),
  };
}
