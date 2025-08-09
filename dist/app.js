"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const morgan_1 = __importDefault(require("morgan"));
const envSchema_1 = __importDefault(require("./zodSchemas/envSchema"));
const messages_routes_1 = __importDefault(require("./routes/messages.routes"));
const webhook_routes_1 = __importDefault(require("./routes/webhook.routes"));
const error_1 = require("./middleware/error");
const contacts_routes_1 = __importDefault(require("./routes/contacts.routes"));
const app = (0, express_1.default)();
app.use(express_1.default.json({ limit: "1mb" }));
app.use((0, cors_1.default)({ origin: envSchema_1.default.corsOrigin }));
app.use((0, morgan_1.default)("dev"));
// Health
app.get("/api/health", (_req, res) => res.json({ ok: true }));
// Routes
app.use("/api", messages_routes_1.default);
app.use("/api", webhook_routes_1.default);
app.use("/api", contacts_routes_1.default);
// Error handler
app.use(error_1.errorHandler);
exports.default = app;
