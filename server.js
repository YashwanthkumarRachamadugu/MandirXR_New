import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import apiRouter from "./server/api.js";
import { initTemplesTable } from "./server/initTemples.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Mount complete REST API
app.use("/api", apiRouter);

// Compatibility route for /generate-info (if called directly at root)
app.use("/generate-info", (req, res, next) => {
  req.url = "/generate-info";
  apiRouter(req, res, next);
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status === 400 || err.status === 413 ? err.status : 500;
  console.error("Request failed:", err.message);
  res.status(status).json({ error: status === 500 ? "Server request failed" : "Invalid request body" });
});

app.listen(PORT, async () => {
  console.log(`=========================================`);
  console.log(`Mandir XR Backend Server running!`);
  console.log(`Local URL: http://localhost:${PORT}`);
  console.log(`Database : XAMPP MySQL (Port ${process.env.DB_PORT || 3307})`);
  try {
    await initTemplesTable();
    console.log(`Heritage Temples Database verified & synchronized.`);
  } catch (err) {
    console.warn(`Database sync notice:`, err.message);
  }
  console.log(`=========================================`);
});
