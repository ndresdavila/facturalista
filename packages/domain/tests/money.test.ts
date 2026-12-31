import { describe, expect, it } from "vitest";
import { Money } from "../src/shared/money.js";

describe("Money", () => {
  it("stores pesos as integer cents", () => {
    expect(Money.fromPesos(325.5).cents).toBe(32550);
  });

  it("adds and multiplies without floating point drift", () => {
    const unit = Money.fromPesos(325.5);
    expect(unit.multiply(10).toPesos()).toBe(3255);
  });

  it("calculates a percentage rounded to the nearest cent", () => {
    expect(Money.fromPesos(3255).percentage(18).toPesos()).toBe(585.9);
  });
});
