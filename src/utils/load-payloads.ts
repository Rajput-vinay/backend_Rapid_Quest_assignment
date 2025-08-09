import { readdirSync, readFileSync, statSync } from "fs";
import path from "path";

import { WebhookEnvelopeSchema } from "../zodSchemas/whatsappSchema";
import { connectDB } from "../db";
import { upsertInboundOrOutboundMessage, applyStatusUpdate } from "../service/messages.service";

/**
 * Reads all JSON files from the given directory, parses them, and returns an array
 * of objects containing the file path and parsed JSON.
 */
function readJsonFiles(dir: string) {
  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => path.join(dir, f))
    .sort();

  return files.map((f) => ({ file: f, json: JSON.parse(readFileSync(f, "utf-8")) }));
}

/**
 * Processes a webhook envelope by validating it against the schema,
 * then iterating over each entry and change to upsert messages and apply status updates.
 */
async function processEnvelope(envelope: any) {
  const parsed = WebhookEnvelopeSchema.parse(envelope);
  const entries = parsed.metaData.entry || [];

  for (const entry of entries) {
    for (const change of entry.changes) {
      const cv = change.value;

      if (cv.messages) {
        for (const msg of cv.messages) {
          await upsertInboundOrOutboundMessage({ changeValue: cv, msg });
        }
      }

      if (cv.statuses) {
        for (const st of cv.statuses) {
          await applyStatusUpdate(cv, st);
        }
      }
    }
  }
}

/**
 * Main function that reads JSON webhook payload files from a directory,
 * connects to the database, processes each file, and logs the results.
 */
async function main() {
  const dirArgIdx = process.argv.indexOf("--dir");
  const dir = dirArgIdx !== -1 ? process.argv[dirArgIdx + 1] : "./payloads";

  const abs = path.resolve(process.cwd(), dir);
  if (!statSync(abs).isDirectory()) {
    throw new Error(`Not a directory: ${abs}`);
  }

  await connectDB();

  const files = readJsonFiles(abs);
  console.log(`Processing ${files.length} files from ${abs}...`);

  for (const { file, json } of files) {
    try {
      await processEnvelope(json);
      console.log(`OK: ${path.basename(file)}`);
    } catch (e: any) {
      console.error(`FAIL: ${path.basename(file)} -> ${e.message}`);
    }
  }

  process.exit(0);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
