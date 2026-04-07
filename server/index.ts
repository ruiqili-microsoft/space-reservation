import express from "express";
import path from "path";
import apiRouter from "./routes";

const app = express();
const PORT = process.env.PORT || 8080;

// Parse JSON request bodies
app.use(express.json());

// Mount API routes first
app.use(apiRouter);

// Serve React static build from tabs/dist
const staticDir = path.join(__dirname, "..", "..", "tabs", "dist");
app.use(express.static(staticDir));

// SPA fallback: serve index.html for any non-API, non-file route
app.get("*", (_req, res) => {
  res.sendFile(path.join(staticDir, "index.html"));
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
