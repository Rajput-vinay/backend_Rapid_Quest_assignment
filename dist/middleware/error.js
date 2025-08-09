"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
const zod_1 = require("zod");
const http_js_1 = require("../utils/http.js");
function errorHandler(err, _req, res, _next) {
    if (process.env.NODE_ENV !== "production") {
        console.error(err);
    }
    if (err instanceof zod_1.ZodError) {
        return res.status(400).json((0, http_js_1.fail)(err.issues.map(e => e.message).join("; ")));
    }
    const status = err.statusCode || 500;
    const msg = err.message || "Internal Server Error";
    return res.status(status).json((0, http_js_1.fail)(msg));
}
