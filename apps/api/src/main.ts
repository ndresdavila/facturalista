import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ConfirmDraft } from "./application/confirm-draft.js";
import { CorrectInvoice } from "./application/correct-invoice.js";
import { InterpretOrder } from "./application/interpret-order.js";
import { RetrySubmission } from "./application/retry-submission.js";
import { SubmitInvoice } from "./application/submit-invoice.js";
import { UpdateDraft } from "./application/update-draft.js";
import { MockFiscalGateway } from "./infrastructure/fiscal/mock-fiscal-gateway.js";
import { CompositeOrderInterpreter } from "./infrastructure/interpreter/composite-interpreter.js";
import { LlmOrderInterpreter } from "./infrastructure/interpreter/llm-interpreter.js";
import { RuleBasedOrderInterpreter } from "./infrastructure/interpreter/rule-based-interpreter.js";
import { openDatabase } from "./infrastructure/sqlite/database.js";
import {
  SqliteDraftRepository,
  SqliteInvoiceRepository,
} from "./infrastructure/sqlite/sqlite-repositories.js";
import { SystemClock, UuidGenerator } from "./infrastructure/system.js";
import { createServer } from "./interfaces/http/create-server.js";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const dbPath = process.env.DATABASE_PATH ?? path.join(rootDir, "data", "facturalista.sqlite");
const port = Number(process.env.PORT ?? 3001);
const webDist = process.env.WEB_DIST ?? path.join(rootDir, "apps", "web", "dist");

const db = openDatabase(dbPath);
const drafts = new SqliteDraftRepository(db);
const invoices = new SqliteInvoiceRepository(db);
const clock = new SystemClock();
const ids = new UuidGenerator();
const rules = new RuleBasedOrderInterpreter();
const interpreter = process.env.OPENAI_API_KEY
  ? new CompositeOrderInterpreter(
      new LlmOrderInterpreter(
        process.env.OPENAI_API_KEY,
        process.env.OPENAI_BASE_URL,
        process.env.OPENAI_MODEL,
      ),
      rules,
    )
  : rules;
const fiscal = new MockFiscalGateway();
const submitInvoice = new SubmitInvoice(invoices, fiscal, clock);

const app = createServer({
  interpretOrder: new InterpretOrder(interpreter, drafts, ids),
  updateDraft: new UpdateDraft(drafts),
  confirmDraft: new ConfirmDraft(drafts, invoices, submitInvoice, ids, clock),
  retrySubmission: new RetrySubmission(invoices, submitInvoice),
  correctInvoice: new CorrectInvoice(invoices, submitInvoice, clock),
  drafts,
  invoices,
  fiscal,
  ...(fs.existsSync(path.join(webDist, "index.html")) ? { webDist } : {}),
});

app.listen(port, "0.0.0.0", () => {
  console.log(`FacturaLista API listening on http://localhost:${port}`);
});
