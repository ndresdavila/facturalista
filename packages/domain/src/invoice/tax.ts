import { Money } from "../shared/money.js";

export const ITBIS_RATE = 0.18;

export type TaxMode = "plus_itbis" | "itbis_included";

export type TaxBreakdown = {
  subtotal: Money;
  itbis: Money;
  total: Money;
};

export function calculateTax(netOrGross: Money, mode: TaxMode): TaxBreakdown {
  if (netOrGross.isNegative()) {
    throw new Error("Tax cannot be calculated on a negative amount.");
  }

  if (mode === "plus_itbis") {
    const subtotal = netOrGross;
    const itbis = subtotal.multiply(ITBIS_RATE);
    return {
      subtotal,
      itbis,
      total: subtotal.add(itbis),
    };
  }

  const total = netOrGross;
  const subtotal = Money.fromCents(Math.round(total.cents / (1 + ITBIS_RATE)));
  const itbis = total.subtract(subtotal);
  return { subtotal, itbis, total };
}
