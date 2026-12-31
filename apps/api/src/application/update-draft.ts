import { InvoiceDraft, type DraftLineInput, type TaxMode } from "@facturalista/domain";
import { ApplicationError } from "./errors.js";
import type { DraftRepository } from "./ports.js";

export type UpdateDraftInput = {
  draftId: string;
  customerName: string;
  lines: DraftLineInput[];
  taxMode: TaxMode;
  discountPercent: number;
};

export class UpdateDraft {
  constructor(private readonly drafts: DraftRepository) {}

  async execute(input: UpdateDraftInput): Promise<InvoiceDraft> {
    const current = await this.drafts.findById(input.draftId);
    if (!current) {
      throw new ApplicationError("No encontré ese borrador.", "draft_not_found", 404);
    }

    if (current.issues.some((issue) => issue.code === "unsafe_instruction")) {
      throw new ApplicationError(
        "Este mensaje no se puede convertir en factura.",
        "unsafe_instruction",
      );
    }

    const updated = new InvoiceDraft({
      id: current.id,
      originalText: current.originalText,
      customerName: input.customerName,
      lines: input.lines,
      taxMode: input.taxMode,
      discountPercent: input.discountPercent,
      issues: [],
    });

    await this.drafts.save(updated);
    return updated;
  }
}
