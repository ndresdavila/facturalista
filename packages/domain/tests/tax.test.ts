import { describe, expect, it } from "vitest";
import { Money } from "../src/shared/money.js";
import { calculateTax } from "../src/invoice/tax.js";

describe("calculateTax", () => {
  it("adds 18% ITBIS when prices are quoted without tax", () => {
    const result = calculateTax(Money.fromPesos(7000), "plus_itbis");

    expect(result.subtotal.toPesos()).toBe(7000);
    expect(result.itbis.toPesos()).toBe(1260);
    expect(result.total.toPesos()).toBe(8260);
  });

  it("extracts ITBIS when the quoted amount already includes tax", () => {
    const result = calculateTax(Money.fromPesos(5900), "itbis_included");

    expect(result.subtotal.toPesos()).toBe(5000);
    expect(result.itbis.toPesos()).toBe(900);
    expect(result.total.toPesos()).toBe(5900);
  });

  it("rounds ITBIS to cents for fractional unit prices", () => {
    const result = calculateTax(Money.fromPesos(3255), "plus_itbis");

    expect(result.subtotal.toPesos()).toBe(3255);
    expect(result.itbis.toPesos()).toBe(585.9);
    expect(result.total.toPesos()).toBe(3840.9);
  });
});
