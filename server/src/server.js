import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";

try {
  await connectDB();
  app.listen(env.port, () => console.log(`Emblic Plus API listening on :${env.port} (${env.isProd ? "production" : "development"})`));
} catch (err) {
  console.error("Could not start server:", err.message);
  process.exit(1);
}
