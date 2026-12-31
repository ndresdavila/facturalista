import { describe, expect, it } from "vitest";
import { MockFiscalGateway } from "../src/infrastructure/fiscal/mock-fiscal-gateway.js";

const payload = {
  invoiceId: "inv-1",
  invoiceNumber: "0001",
  customerName: "Casa Ejemplo",
  lines: [{ description: "lámpara", quantity: 1, kind: "good" as const }],
  subtotalPesos: 1000,
  itbisPesos: 180,
  totalPesos: 1180,
};

describe("MockFiscalGateway", () => {
  it("accepts a valid invoice and reuses the same confirmation code", async () => {
    const gateway = new MockFiscalGateway();
    const first = await gateway.submit(payload);
    const second = await gateway.submit(payload);

    expect(first.outcome).toBe("accepted");
    expect(second).toEqual(first);
  });

  it("can simulate a timeout and then accept the retry", async () => {
    const gateway = new MockFiscalGateway();
    gateway.forceNext("timeout");

    expect(await gateway.submit(payload)).toEqual({ outcome: "timeout" });
    expect((await gateway.submit(payload)).outcome).toBe("accepted");
  });
});
