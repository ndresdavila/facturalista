export function parseDominicanAmount(raw: string): number | null {
  const cleaned = raw.replace(/\s/g, "").replace(/^RD\$/i, "");
  if (!cleaned) {
    return null;
  }

  let normalized = cleaned;
  const hasComma = cleaned.includes(",");
  const hasDot = cleaned.includes(".");

  if (hasComma && hasDot) {
    normalized = cleaned.replace(/,/g, "");
  } else if (hasComma) {
    const parts = cleaned.split(",");
    const fraction = parts[1] ?? "";
    normalized = fraction.length === 3 ? parts.join("") : cleaned.replace(",", ".");
  }

  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}
