import type { FiscalGateway, FiscalResponse, FiscalSubmission } from "../../application/ports.js";

export type ForcedOutcome = "accepted" | "rejected" | "timeout" | null;

const VAGUE_SERVICE = /^(servicio|servicios|hora de servicio|horas de servicio)$/i;

export class MockFiscalGateway implements FiscalGateway {
  private forcedOutcome: ForcedOutcome = null;
  private readonly attemptsByInvoice = new Map<string, number>();
  private readonly acceptedCodes = new Map<string, string>();

  forceNext(outcome: ForcedOutcome): void {
    this.forcedOutcome = outcome;
  }

  currentForcedOutcome(): ForcedOutcome {
    return this.forcedOutcome;
  }

  async submit(payload: FiscalSubmission): Promise<FiscalResponse> {
    const previousCode = this.acceptedCodes.get(payload.invoiceId);
    if (previousCode) {
      return { outcome: "accepted", confirmationCode: previousCode };
    }

    const forced = this.forcedOutcome;
    this.forcedOutcome = null;

    if (forced === "timeout") {
      this.bumpAttempt(payload.invoiceId);
      return { outcome: "timeout" };
    }
    if (forced === "rejected") {
      this.bumpAttempt(payload.invoiceId);
      return { outcome: "rejected", reason: "El servicio externo rechazó la factura." };
    }
    if (forced === "accepted") {
      return this.accept(payload.invoiceId);
    }

    if (payload.lines.some((line) => line.kind === "service" && VAGUE_SERVICE.test(line.description.trim()))) {
      this.bumpAttempt(payload.invoiceId);
      return { outcome: "rejected", reason: "Falta describir el servicio" };
    }

    if (
      payload.customerName === "Colmado Brisa" &&
      (this.attemptsByInvoice.get(payload.invoiceId) ?? 0) === 0
    ) {
      this.bumpAttempt(payload.invoiceId);
      return { outcome: "timeout" };
    }

    return this.accept(payload.invoiceId);
  }

  private accept(invoiceId: string): FiscalResponse {
    this.bumpAttempt(invoiceId);
    const confirmationCode = `DGII-${invoiceId.slice(0, 8).toUpperCase()}`;
    this.acceptedCodes.set(invoiceId, confirmationCode);
    return { outcome: "accepted", confirmationCode };
  }

  private bumpAttempt(invoiceId: string): void {
    this.attemptsByInvoice.set(invoiceId, (this.attemptsByInvoice.get(invoiceId) ?? 0) + 1);
  }
}
