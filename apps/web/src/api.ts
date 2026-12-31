import type { Draft, DraftLine, Invoice, TaxMode } from "./types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  const text = await response.text();
  const payload = (text ? JSON.parse(text) : {}) as T & { error?: string };
  if (!response.ok) {
    throw new Error(payload.error ?? "No se pudo completar la operación.");
  }
  return payload;
}

export const api = {
  createDraft: (text: string) =>
    request<Draft>("/api/drafts", { method: "POST", body: JSON.stringify({ text }) }),
  updateDraft: (
    id: string,
    body: {
      customerName: string;
      lines: DraftLine[];
      taxMode: TaxMode;
      discountPercent: number;
    },
  ) => request<Draft>(`/api/drafts/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  confirmDraft: (id: string) => request<Invoice>(`/api/drafts/${id}/confirm`, { method: "POST" }),
  listInvoices: () => request<Invoice[]>("/api/invoices"),
  getInvoice: (id: string) => request<Invoice>(`/api/invoices/${id}`),
  retryInvoice: (id: string) => request<Invoice>(`/api/invoices/${id}/retry`, { method: "POST" }),
  correctInvoice: (id: string, lines: DraftLine[]) =>
    request<Invoice>(`/api/invoices/${id}/correct`, {
      method: "POST",
      body: JSON.stringify({ lines }),
    }),
  setMockOutcome: (nextOutcome: "accepted" | "rejected" | "timeout" | null) =>
    request<{ nextOutcome: string | null }>("/api/mock-fiscal", {
      method: "POST",
      body: JSON.stringify({ nextOutcome }),
    }),
};
