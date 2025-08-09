"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs_1 = require("fs");
const path_1 = __importDefault(require("path"));
const whatsappSchema_1 = require("../zodSchemas/whatsappSchema");
const db_1 = require("../db");
const messages_service_1 = require("../service/messages.service");
/**
 * Reads all JSON files from the given directory, parses them, and returns an array
 * of objects containing the file path and parsed JSON.
 */
function readJsonFiles(dir) {
    const files = (0, fs_1.readdirSync)(dir)
        .filter((f) => f.endsWith(".json"))
        .map((f) => path_1.default.join(dir, f))
        .sort();
    return files.map((f) => ({ file: f, json: JSON.parse((0, fs_1.readFileSync)(f, "utf-8")) }));
}
/**
 * Processes a webhook envelope by validating it against the schema,
 * then iterating over each entry and change to upsert messages and apply status updates.
 */
function processEnvelope(envelope) {
    return __awaiter(this, void 0, void 0, function* () {
        const parsed = whatsappSchema_1.WebhookEnvelopeSchema.parse(envelope);
        const entries = parsed.metaData.entry || [];
        for (const entry of entries) {
            for (const change of entry.changes) {
                const cv = change.value;
                if (cv.messages) {
                    for (const msg of cv.messages) {
                        yield (0, messages_service_1.upsertInboundOrOutboundMessage)({ changeValue: cv, msg });
                    }
                }
                if (cv.statuses) {
                    for (const st of cv.statuses) {
                        yield (0, messages_service_1.applyStatusUpdate)(cv, st);
                    }
                }
            }
        }
    });
}
/**
 * Main function that reads JSON webhook payload files from a directory,
 * connects to the database, processes each file, and logs the results.
 */
function main() {
    return __awaiter(this, void 0, void 0, function* () {
        const dirArgIdx = process.argv.indexOf("--dir");
        const dir = dirArgIdx !== -1 ? process.argv[dirArgIdx + 1] : "./payloads";
        const abs = path_1.default.resolve(process.cwd(), dir);
        if (!(0, fs_1.statSync)(abs).isDirectory()) {
            throw new Error(`Not a directory: ${abs}`);
        }
        yield (0, db_1.connectDB)();
        const files = readJsonFiles(abs);
        console.log(`Processing ${files.length} files from ${abs}...`);
        for (const { file, json } of files) {
            try {
                yield processEnvelope(json);
                console.log(`OK: ${path_1.default.basename(file)}`);
            }
            catch (e) {
                console.error(`FAIL: ${path_1.default.basename(file)} -> ${e.message}`);
            }
        }
        process.exit(0);
    });
}
main().catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
});
