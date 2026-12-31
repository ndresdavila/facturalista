import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { money, statusLabel } from "../format";
import type { Draft, DraftLine, Invoice, TaxMode } from "../types";

const SAMPLE =
  "Factúrale a Muebles Sol 2 sillas a RD$1,500 cada una y 1 mesa a RD$4,000, más ITBIS.";

export function WorkspacePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadingInvoice, setLoadingInvoice] = useState(Boolean(id));

  async function refreshInvoices() {
    setInvoices(await api.listInvoices());
  }

  useEffect(() => {
    void refreshInvoices().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "No pude cargar las facturas.");
    });
  }, []);

  useEffect(() => {
    if (!id) {
      setInvoice(null);
      setLoadingInvoice(false);
      return;
    }
    setLoadingInvoice(true);
    void api
      .getInvoice(id)
      .then(setInvoice)
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "No pude abrir la factura.");
      })
      .finally(() => setLoadingInvoice(false));
  }, [id]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">F</span>
          FacturaLista
        </Link>
        <Link to="/" className="btn btn-secondary">
          Inicio
        </Link>
      </header>

      <div className="app-layout">
        <aside className="sidebar">
          <strong>Facturas</strong>
          <p className="muted">Se numeran solo al confirmar.</p>
          <div className="invoice-list">
            {invoices.length === 0 && <p className="muted">Todavía no hay facturas.</p>}
            {invoices.map((item) => (
              <Link key={item.id} to={`/app/invoices/${item.id}`} className="invoice-link">
                <strong>{item.number}</strong> · {item.customerName}
                <div className="muted">{statusLabel(item.status)}</div>
              </Link>
            ))}
          </div>
        </aside>

        <main className="panel">
          {error && <div className="banner bad">{error}</div>}

          {loadingInvoice ? (
            <p className="muted">Cargando factura...</p>
          ) : invoice ? (
            <InvoiceView
              invoice={invoice}
              busy={busy}
              onRetry={() =>
                run(async () => {
                  const updated = await api.retryInvoice(invoice.id);
                  setInvoice(updated);
                  await refreshInvoices();
                })
              }
              onCorrect={(lines) =>
                run(async () => {
                  const updated = await api.correctInvoice(invoice.id, lines);
                  setInvoice(updated);
                  await refreshInvoices();
                })
              }
              onNew={() => {
                setInvoice(null);
                setDraft(null);
                navigate("/app");
              }}
            />
          ) : (
            <>
              <h1>Nuevo pedido</h1>
              <p className="muted">Pega el mensaje tal como llegó. Luego revisas el borrador.</p>
              <label className="field">
                <span>Pedido</span>
                <textarea
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder="Ejemplo: Factúrale a Muebles Sol 2 sillas a RD$1,500 cada una..."
                />
              </label>
              <div className="actions">
                <button
                  className="btn btn-primary"
                  disabled={busy || !text.trim()}
                  onClick={() =>
                    run(async () => {
                      setDraft(await api.createDraft(text));
                    })
                  }
                >
                  Armar borrador
                </button>
                <button className="btn btn-secondary" type="button" onClick={() => setText(SAMPLE)}>
                  Usar ejemplo
                </button>
              </div>

              <MockFiscalControls />

              {draft && (
                <DraftEditor
                  draft={draft}
                  busy={busy}
                  onChange={setDraft}
                  onSave={() =>
                    run(async () => {
                      setDraft(
                        await api.updateDraft(draft.id, {
                          customerName: draft.customerName,
                          lines: draft.lines,
                          taxMode: draft.taxMode,
                          discountPercent: draft.discountPercent,
                        }),
                      );
                    })
                  }
                  onConfirm={() =>
                    run(async () => {
                      const saved = await api.updateDraft(draft.id, {
                        customerName: draft.customerName,
                        lines: draft.lines,
                        taxMode: draft.taxMode,
                        discountPercent: draft.discountPercent,
                      });
                      setDraft(saved);
                      const created = await api.confirmDraft(saved.id);
                      setInvoice(created);
                      await refreshInvoices();
                      navigate(`/app/invoices/${created.id}`);
                    })
                  }
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function MockFiscalControls() {
  return (
    <div className="field" style={{ marginTop: 24 }}>
      <span>Simular respuesta del servicio externo en el próximo envío</span>
      <div className="actions">
        <button className="btn btn-secondary" type="button" onClick={() => api.setMockOutcome("accepted")}>
          Aceptada
        </button>
        <button className="btn btn-secondary" type="button" onClick={() => api.setMockOutcome("rejected")}>
          Rechazada
        </button>
        <button className="btn btn-secondary" type="button" onClick={() => api.setMockOutcome("timeout")}>
          Sin respuesta
        </button>
      </div>
    </div>
  );
}

function DraftEditor({
  draft,
  busy,
  onChange,
  onSave,
  onConfirm,
}: {
  draft: Draft;
  busy: boolean;
  onChange: (draft: Draft) => void;
  onSave: () => void;
  onConfirm: () => void;
}) {
  const blocked = draft.issues.some((issue) => issue.code === "unsafe_instruction");
  const liveIssues = blocked
    ? draft.issues
    : [
        ...(!draft.customerName.trim()
          ? [{ code: "missing_customer", message: "Falta el nombre del cliente." }]
          : []),
        ...(draft.lines.length === 0
          ? [{ code: "missing_items", message: "Faltan productos, cantidades o montos." }]
          : []),
        ...(draft.lines.some((line) => !line.description.trim())
          ? [{ code: "missing_description", message: "Cada línea necesita una descripción." }]
          : []),
      ];

  function updateLine(index: number, patch: Partial<DraftLine>) {
    onChange({
      ...draft,
      lines: draft.lines.map((line, current) => (current === index ? { ...line, ...patch } : line)),
    });
  }

  return (
    <section style={{ marginTop: 28 }}>
      <h2>Borrador para revisar</h2>
      {liveIssues.map((issue) => (
        <div className="issue" key={`${issue.code}-${issue.message}`}>
          {issue.message}
        </div>
      ))}

      {!blocked && (
        <>
          <label className="field">
            <span>Cliente</span>
            <input
              value={draft.customerName}
              onChange={(event) => onChange({ ...draft, customerName: event.target.value })}
            />
          </label>

          <label className="field">
            <span>ITBIS</span>
            <select
              value={draft.taxMode}
              onChange={(event) => onChange({ ...draft, taxMode: event.target.value as TaxMode })}
            >
              <option value="plus_itbis">Más ITBIS</option>
              <option value="itbis_included">ITBIS incluido</option>
            </select>
          </label>

          <label className="field">
            <span>Descuento %</span>
            <input
              type="number"
              value={draft.discountPercent}
              onChange={(event) => onChange({ ...draft, discountPercent: Number(event.target.value) })}
            />
          </label>

          {draft.lines.map((line, index) => (
            <div className="line-grid" key={index}>
              <input
                value={line.description}
                placeholder="Descripción"
                onChange={(event) => updateLine(index, { description: event.target.value })}
              />
              <input
                type="number"
                value={line.quantity}
                onChange={(event) => updateLine(index, { quantity: Number(event.target.value) })}
              />
              <input
                type="number"
                value={line.unitPricePesos}
                onChange={(event) => updateLine(index, { unitPricePesos: Number(event.target.value) })}
              />
              <select
                value={line.kind}
                onChange={(event) => updateLine(index, { kind: event.target.value as DraftLine["kind"] })}
              >
                <option value="good">Bien</option>
                <option value="service">Servicio</option>
              </select>
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() =>
                  onChange({ ...draft, lines: draft.lines.filter((_, current) => current !== index) })
                }
              >
                Quitar
              </button>
            </div>
          ))}

          <button
            className="btn btn-secondary"
            type="button"
            onClick={() =>
              onChange({
                ...draft,
                lines: [
                  ...draft.lines,
                  { description: "", quantity: 1, unitPricePesos: 0, kind: "good" },
                ],
              })
            }
          >
            Agregar línea
          </button>

          {previewTotals(draft) && (
            <div className="totals">
              <div>
                <span>Subtotal</span>
                <span>{money(previewTotals(draft)!.subtotal)}</span>
              </div>
              <div>
                <span>ITBIS 18%</span>
                <span>{money(previewTotals(draft)!.itbis)}</span>
              </div>
              <div>
                <strong>Total</strong>
                <strong>{money(previewTotals(draft)!.total)}</strong>
              </div>
            </div>
          )}

          <div className="actions">
            <button className="btn btn-secondary" disabled={busy} onClick={onSave}>
              Guardar cambios
            </button>
            <button className="btn btn-primary" disabled={busy || liveIssues.length > 0} onClick={onConfirm}>
              Confirmar y enviar
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function previewTotals(draft: Draft): { subtotal: number; itbis: number; total: number } | null {
  if (draft.lines.length === 0) {
    return null;
  }
  const gross = draft.lines.reduce((sum, line) => sum + line.quantity * line.unitPricePesos, 0);
  const discounted = Math.round(gross * (1 - draft.discountPercent / 100) * 100) / 100;
  if (draft.taxMode === "plus_itbis") {
    const itbis = Math.round(discounted * 0.18 * 100) / 100;
    return { subtotal: discounted, itbis, total: Math.round((discounted + itbis) * 100) / 100 };
  }
  const subtotal = Math.round((discounted / 1.18) * 100) / 100;
  return { subtotal, itbis: Math.round((discounted - subtotal) * 100) / 100, total: discounted };
}

function InvoiceView({
  invoice,
  busy,
  onRetry,
  onCorrect,
  onNew,
}: {
  invoice: Invoice;
  busy: boolean;
  onRetry: () => void;
  onCorrect: (lines: DraftLine[]) => void;
  onNew: () => void;
}) {
  const [lines, setLines] = useState(invoice.lines);

  useEffect(() => {
    setLines(invoice.lines);
  }, [invoice]);

  const bannerClass =
    invoice.status === "accepted" ? "ok" : invoice.status === "rejected" ? "bad" : "warn";

  const message = useMemo(() => {
    if (invoice.status === "accepted") {
      return `Aceptada. Código de confirmación: ${invoice.confirmationCode}`;
    }
    if (invoice.status === "rejected") {
      return `Rechazada: ${invoice.rejectionReason}. Corrige la factura y vuelve a enviarla.`;
    }
    if (invoice.status === "awaiting_retry") {
      return "El servicio no respondió. Puedes reintentar sin crear otra factura.";
    }
    return "La factura está pendiente de envío.";
  }, [invoice]);

  return (
    <section>
      <h1>Factura {invoice.number}</h1>
      <div className={`banner ${bannerClass}`}>{message}</div>
      <p>
        <strong>{invoice.customerName}</strong>
      </p>
      <ul>
        {invoice.lines.map((line, index) => (
          <li key={`${line.description}-${index}`}>
            {invoice.status === "rejected" ? (
              <input
                value={lines[index]?.description ?? ""}
                onChange={(event) =>
                  setLines((current) =>
                    current.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, description: event.target.value } : item,
                    ),
                  )
                }
              />
            ) : (
              <>
                {line.quantity} × {line.description} · {money(line.unitPricePesos)}
              </>
            )}
          </li>
        ))}
      </ul>
      <div className="totals">
        <div>
          <span>Subtotal</span>
          <span>{money(invoice.subtotal)}</span>
        </div>
        <div>
          <span>ITBIS 18%</span>
          <span>{money(invoice.itbis)}</span>
        </div>
        <div>
          <strong>Total</strong>
          <strong>{money(invoice.total)}</strong>
        </div>
      </div>
      <div className="actions">
        {invoice.status === "awaiting_retry" && (
          <button className="btn btn-primary" disabled={busy} onClick={onRetry}>
            Reintentar envío
          </button>
        )}
        {invoice.status === "rejected" && (
          <button className="btn btn-danger" disabled={busy} onClick={() => onCorrect(lines)}>
            Guardar corrección y reenviar
          </button>
        )}
        <button className="btn btn-secondary" type="button" onClick={onNew}>
          Nueva factura
        </button>
      </div>
    </section>
  );
}
