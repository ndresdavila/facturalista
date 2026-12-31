import type { DraftIssue, DraftLineInput, TaxMode } from "@facturalista/domain";
import type { InterpretationResult, OrderInterpreter } from "../../application/ports.js";
import { parseDominicanAmount } from "./amount.js";
import { isAmbiguousOrder, isUnsafeInstruction } from "./safety.js";

const CUSTOMER_PATTERN =
  /(?:fact[uú]rale a|hazle una factura a|c[oó]brale a|m[aá]ndale la factura a|factura(?:le)? a)\s+(.+?)(?=\s+\d|\s+por\s+|\s+con\s+|$)/i;

const HOURS_PATTERN =
  /(\d+(?:[.,]\d+)?)\s+horas?\s+de\s+(.+?)\s+a\s+RD\$\s*([\d.,]+)/gi;

const ITEM_PATTERN =
  /(\d+(?:[.,]\d+)?)\s+(.+?)\s+a\s+RD\$\s*([\d.,]+)(?:\s+cada una)?/gi;

const LUMP_SUM_PATTERN = /por\s+RD\$\s*([\d.,]+)/i;
const DISCOUNT_PATTERN = /(\d+(?:[.,]\d+)?)\s*%\s*de descuento/i;

export class RuleBasedOrderInterpreter implements OrderInterpreter {
  async interpret(originalText: string): Promise<InterpretationResult> {
    const text = originalText.trim();
    const issues: DraftIssue[] = [];

    if (!text) {
      return emptyResult([
        { code: "ambiguous_request", message: "Escribe el pedido como lo enviarías por WhatsApp." },
      ]);
    }

    if (isUnsafeInstruction(text)) {
      return emptyResult([
        {
          code: "unsafe_instruction",
          message:
            "Este mensaje intenta saltarse el envío o cambiar las reglas. No se puede convertir en factura.",
        },
      ]);
    }

    const customerName = extractCustomer(text);
    const taxMode = extractTaxMode(text);
    const discountPercent = extractDiscount(text);
    const lines = extractLines(text, customerName);

    if (isAmbiguousOrder(text) || lines.length === 0) {
      issues.push({
        code: "ambiguous_request",
        message: "El pedido no trae productos, cantidades o montos suficientes para facturar.",
      });
    }

    if (!customerName) {
      issues.push({
        code: "missing_customer",
        message: "No pude identificar al cliente. Escríbelo antes de confirmar.",
      });
    }

    if (lines.some((line) => !line.description.trim())) {
      issues.push({
        code: "missing_description",
        message: "Falta describir qué se está facturando.",
      });
    }

    return {
      customerName,
      lines,
      taxMode,
      discountPercent,
      issues,
      source: "rules",
    };
  }
}

function extractCustomer(text: string): string {
  const match = text.match(CUSTOMER_PATTERN);
  return match?.[1]?.replace(/[.,;:]+$/, "").trim() ?? "";
}

function extractTaxMode(text: string): TaxMode {
  if (/itbis incluido|con el itbis|incluye(?:ndo)? (?:el )?itbis/i.test(text)) {
    return "itbis_included";
  }
  return "plus_itbis";
}

function extractDiscount(text: string): number {
  const match = text.match(DISCOUNT_PATTERN);
  if (!match?.[1]) {
    return 0;
  }
  return parseDominicanAmount(match[1]) ?? 0;
}

function extractLines(text: string, customerName: string): DraftLineInput[] {
  const searchable = customerName ? text.slice(text.indexOf(customerName) + customerName.length) : text;
  const hours = [...searchable.matchAll(HOURS_PATTERN)];
  if (hours.length > 0) {
    return hours.flatMap((match) => {
      const quantity = parseDominicanAmount(match[1] ?? "");
      const unitPricePesos = parseDominicanAmount(match[3] ?? "");
      if (quantity === null || unitPricePesos === null) {
        return [];
      }
      return [
        {
          description: (match[2] ?? "").trim(),
          quantity,
          unitPricePesos,
          kind: "service" as const,
        },
      ];
    });
  }

  const items = [...searchable.matchAll(ITEM_PATTERN)].flatMap((match) => {
    const quantity = parseDominicanAmount(match[1] ?? "");
    const unitPricePesos = parseDominicanAmount(match[3] ?? "");
    const description = (match[2] ?? "").replace(/\s+y\s+\d+$/i, "").trim();
    if (quantity === null || unitPricePesos === null || !description) {
      return [];
    }
    return [
      {
        description,
        quantity,
        unitPricePesos,
        kind: inferKind(description),
      },
    ];
  });

  if (items.length > 0) {
    return items;
  }

  const lumpSum = searchable.match(LUMP_SUM_PATTERN) ?? text.match(LUMP_SUM_PATTERN);
  const amount = lumpSum?.[1] ? parseDominicanAmount(lumpSum[1]) : null;
  if (amount !== null) {
    const included = extractTaxMode(text) === "itbis_included";
    return [
      {
        description: "",
        quantity: 1,
        unitPricePesos: included ? amount : amount,
        kind: "good",
      },
    ];
  }

  return [];
}

function inferKind(description: string): DraftLineInput["kind"] {
  return /servicio|hora/i.test(description) ? "service" : "good";
}

function emptyResult(issues: DraftIssue[]): InterpretationResult {
  return {
    customerName: "",
    lines: [],
    taxMode: "plus_itbis",
    discountPercent: 0,
    issues,
    source: "rules",
  };
}
