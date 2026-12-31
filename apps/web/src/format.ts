export function money(value: number): string {
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
    minimumFractionDigits: 2,
  }).format(value);
}

export function statusLabel(status: string): string {
  switch (status) {
    case "accepted":
      return "Aceptada";
    case "rejected":
      return "Rechazada";
    case "awaiting_retry":
      return "Sin respuesta";
    default:
      return "Pendiente de envío";
  }
}
