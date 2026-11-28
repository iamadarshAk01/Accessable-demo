import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { scanUrl } from "./scanner.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(cors());
app.use(express.json());

// serves your test pages at http://localhost:5000/test-pages/bad.html
app.use("/test-pages", express.static(path.join(__dirname, "..", "test-pages")));

// localhost is allowed only while developing, so you can scan your test pages
const ALLOW_LOCAL = process.env.NODE_ENV !== "production";

function isSafeUrl(value) {
  try {
    const u = new URL(value);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const h = u.hostname;
    const isPrivate =
      h === "localhost" || h === "127.0.0.1" || h === "0.0.0.0" ||
      /^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h);
    return ALLOW_LOCAL || !isPrivate;
  } catch {
    return false;
  }
}

app.post("/api/scan", async (req, res) => {
  const { url } = req.body;
  if (!isSafeUrl(url)) {
    return res.status(400).json({ error: "Enter a valid public http/https URL" });
  }
  try {
    res.json(await scanUrl(url));
  } catch (err) {
    res.status(500).json({ error: "Could not scan this page: " + err.message });
  }
});

app.listen(5000, () => console.log("API running on http://localhost:5000"));