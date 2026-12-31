import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { InvoiceDraft } from "@facturalista/domain";
import { afterEach, describe, expect, it } from "vitest";
import { openDatabase } from "../src/infrastructure/sqlite/database.js";
import {
  SqliteDraftRepository,
  SqliteInvoiceRepository,
} from "../src/infrastructure/sqlite/sqlite-repositories.js";

const files: string[] = [];

afterEach(() => {
  for (const file of files) {
    fs.rmSync(file, { force: true });
  }
  files.length = 0;
});

describe("SQLite repositories", () => {
  it("persists a draft and assigns consecutive invoice numbers", async () => {
    const file = path.join(os.tmpdir(), `facturalista-${Date.now()}.sqlite`);
    files.push(file);
    const db = openDatabase(file);
    const drafts = new SqliteDraftRepository(db);
    const invoices = new SqliteInvoiceRepository(db);

    await drafts.save(
      new InvoiceDraft({
        id: "draft-1",
        originalText: "pedido",
        customerName: "Muebles Sol",
        lines: [],
        taxMode: "plus_itbis",
        discountPercent: 0,
        issues: [],
      }),
    );

    expect((await drafts.findById("draft-1"))?.customerName).toBe("Muebles Sol");
    expect(await invoices.nextSequence()).toBe(1);
    expect(await invoices.nextSequence()).toBe(2);
    db.close();
  });
});
