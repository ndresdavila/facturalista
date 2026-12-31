import { InvoiceDraft } from "@facturalista/domain";
import type { DraftRepository, IdGenerator, OrderInterpreter } from "./ports.js";

export class InterpretOrder {
  constructor(
    private readonly interpreter: OrderInterpreter,
    private readonly drafts: DraftRepository,
    private readonly ids: IdGenerator,
  ) {}

  async execute(originalText: string): Promise<InvoiceDraft> {
    const interpretation = await this.interpreter.interpret(originalText);
    const draft = new InvoiceDraft({
      id: this.ids.next(),
      originalText: originalText.trim(),
      customerName: interpretation.customerName,
      lines: interpretation.lines,
      taxMode: interpretation.taxMode,
      discountPercent: interpretation.discountPercent,
      issues: interpretation.issues,
    });

    await this.drafts.save(draft);
    return draft;
  }
}
