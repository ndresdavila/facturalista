export function parseDominicanAmount(raw: string): number | null {
  const cleaned = raw.replace(/\s/g, "").replace(/^RD\$/i, "").replace(/[.,]+$/, "");
  if (!cleaned) {
    return null;
  }

  const hasComma = cleaned.includes(",");
  const hasDot = cleaned.includes(".");
  let normalized = cleaned;

  if (hasComma && hasDot) {
    const lastComma = cleaned.lastIndexOf(",");
    const lastDot = cleaned.lastIndexOf(".");
    normalized =
      lastComma > lastDot
        ? cleaned.replace(/\./g, "").replace(",", ".")
        : cleaned.replace(/,/g, "");
  } else if (hasComma) {
    normalized = usesThousandsSeparator(cleaned, ",")
      ? cleaned.replace(/,/g, "")
      : cleaned.replace(",", ".");
  } else if (hasDot) {
    normalized = usesThousandsSeparator(cleaned, ".") ? cleaned.replace(/\./g, "") : cleaned;
  }

  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

function usesThousandsSeparator(value: string, separator: "," | "."): boolean {
  const parts = value.split(separator);
  if (parts.length < 2) {
    return false;
  }
  const last = parts.at(-1) ?? "";
  return last.length === 3 && parts.slice(1).every((part) => part.length === 3);
}
