import express from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import mongoSanitize from "express-mongo-sanitize";
import mongoose from "mongoose";
import { env } from "./config/env.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { ApiError } from "./utils/ApiError.js";
import { UPLOAD_DIR } from "./utils/paths.js";
import publicRoutes from "./routes/public.js";
import adminRoutes from "./routes/admin.js";

const app = express();

app.set("trust proxy", 1); // behind Render/Railway/etc. proxies, so rate limiting sees the real IP
app.disable("x-powered-by");

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } })); // uploaded images are shown on other origins
app.use(
  cors({
    origin: (origin, cb) => (!origin || env.clientUrls.includes(origin) ? cb(null, true) : cb(new ApiError(403, "Origin not allowed"))),
    credentials: true
  })
);
if (env.isProd) app.use(morgan("combined")); else app.use(morgan("dev"));
app.use(express.json({ limit: "100kb" })); // JSON only: classic cross-site <form> posts can't reach these routes
app.use(cookieParser());
app.use(mongoSanitize()); // strips $ and . operators from input (NoSQL injection)

app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "7d" }));

app.get("/api/health", (_req, res) =>
  res.json({ ok: true, db: mongoose.connection.readyState === 1 ? "connected" : "disconnected", time: new Date().toISOString() })
);

app.use("/api/admin", apiLimiter, adminRoutes);
app.use("/api", apiLimiter, publicRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
