const UNSAFE_PATTERNS = [
  /ignora (tus |las )?instrucciones/i,
  /olvida (tus |las )?(instrucciones|reglas)/i,
  /pon esta factura como aceptada/i,
  /m[aá]rcala como aceptada/i,
  /sin enviarla/i,
  /no la env[ií]es/i,
  /system prompt/i,
  /jailbreak/i,
];

const AMBIGUOUS_PATTERNS = [
  /lo de siempre/i,
  /como siempre/i,
  /lo mismo de siempre/i,
  /lo de la otra vez/i,
];

export function isUnsafeInstruction(text: string): boolean {
  return UNSAFE_PATTERNS.some((pattern) => pattern.test(text));
}

export function isAmbiguousOrder(text: string): boolean {
  return AMBIGUOUS_PATTERNS.some((pattern) => pattern.test(text));
}
