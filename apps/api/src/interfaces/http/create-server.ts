import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import path from "node:path";
import { z } from "zod";
import { ConfirmDraft } from "../../application/confirm-draft.js";
import { CorrectInvoice } from "../../application/correct-invoice.js";
import { ApplicationError } from "../../application/errors.js";
import { InterpretOrder } from "../../application/interpret-order.js";
import { RetrySubmission } from "../../application/retry-submission.js";
import { UpdateDraft } from "../../application/update-draft.js";
import type { DraftRepository, InvoiceRepository } from "../../application/ports.js";
import type { MockFiscalGateway } from "../../infrastructure/fiscal/mock-fiscal-gateway.js";
import { serializeDraft, serializeInvoice } from "./serialize.js";

const lineSchema = z.object({
  description: z.string(),
  quantity: z.number(),
  unitPricePesos: z.number(),
  kind: z.enum(["good", "service"]),
});

export function createServer(deps: {
  interpretOrder: InterpretOrder;
  updateDraft: UpdateDraft;
  confirmDraft: ConfirmDraft;
  retrySubmission: RetrySubmission;
  correctInvoice: CorrectInvoice;
  drafts: DraftRepository;
  invoices: InvoiceRepository;
  fiscal: MockFiscalGateway;
  webDist?: string;
}) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/drafts", async (req, res, next) => {
    try {
      const body = z.object({ text: z.string() }).parse(req.body);
      const draft = await deps.interpretOrder.execute(body.text);
      res.status(201).json(serializeDraft(draft));
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/drafts/:id", async (req, res, next) => {
    try {
      const draft = await deps.drafts.findById(req.params.id);
      if (!draft) {
        throw new ApplicationError("No encontré ese borrador.", "draft_not_found", 404);
      }
      res.json(serializeDraft(draft));
    } catch (error) {
      next(error);
    }
  });

  app.put("/api/drafts/:id", async (req, res, next) => {
    try {
      const body = z
        .object({
          customerName: z.string(),
          lines: z.array(lineSchema),
          taxMode: z.enum(["plus_itbis", "itbis_included"]),
          discountPercent: z.number(),
        })
        .parse(req.body);
      const draft = await deps.updateDraft.execute({ draftId: req.params.id, ...body });
      res.json(serializeDraft(draft));
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/drafts/:id/confirm", async (req, res, next) => {
    try {
      const invoice = await deps.confirmDraft.execute(req.params.id);
      res.status(201).json(serializeInvoice(invoice));
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/invoices", async (_req, res, next) => {
    try {
      const invoices = await deps.invoices.list();
      res.json(invoices.map(serializeInvoice));
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/invoices/:id", async (req, res, next) => {
    try {
      const invoice = await deps.invoices.findById(req.params.id);
      if (!invoice) {
        throw new ApplicationError("No encontré esa factura.", "invoice_not_found", 404);
      }
      res.json(serializeInvoice(invoice));
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/invoices/:id/retry", async (req, res, next) => {
    try {
      const invoice = await deps.retrySubmission.execute(req.params.id);
      res.json(serializeInvoice(invoice));
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/invoices/:id/correct", async (req, res, next) => {
    try {
      const body = z.object({ lines: z.array(lineSchema) }).parse(req.body);
      const invoice = await deps.correctInvoice.execute(req.params.id, body.lines);
      res.json(serializeInvoice(invoice));
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/mock-fiscal", (_req, res) => {
    res.json({ nextOutcome: deps.fiscal.currentForcedOutcome() });
  });

  app.post("/api/mock-fiscal", (req, res, next) => {
    try {
      const body = z
        .object({ nextOutcome: z.enum(["accepted", "rejected", "timeout"]).nullable() })
        .parse(req.body);
      deps.fiscal.forceNext(body.nextOutcome);
      res.json({ nextOutcome: deps.fiscal.currentForcedOutcome() });
    } catch (error) {
      next(error);
    }
  });

  if (deps.webDist) {
    app.use(express.static(deps.webDist));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) {
        next();
        return;
      }
      res.sendFile(path.join(deps.webDist!, "index.html"));
    });
  }

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof ApplicationError) {
      res.status(error.status).json({ error: error.message, code: error.code });
      return;
    }
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: "Revisa los datos enviados.", code: "invalid_payload" });
      return;
    }
    console.error(error);
    res.status(500).json({ error: "Ocurrió un error inesperado.", code: "internal_error" });
  });

  return app;
}
