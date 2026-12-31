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

  it("reads thousands separated by dots, as people often write them in WhatsApp", () => {
    expect(parseDominicanAmount("1.500")).toBe(1500);
    expect(parseDominicanAmount("5.900,00")).toBe(5900);
    expect(parseDominicanAmount("25.000,50")).toBe(25000.5);
    expect(parseDominicanAmount("4,000,")).toBe(4000);
  });
});
