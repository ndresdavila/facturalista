import { describe, expect, it } from "vitest";
import { parseDominicanAmount } from "../src/infrastructure/interpreter/amount.js";

describe("parseDominicanAmount", () => {
  it("reads thousands separated by commas", () => {
    expect(parseDominicanAmount("1,500")).toBe(1500);
    expect(parseDominicanAmount("4,000")).toBe(4000);
  });

  it("reads decimal cents", () => {
    expect(parseDominicanAmount("325.50")).toBe(325.5);
  });
});
