const path = require("node:path");
const express = require("express");

const app = express();
const projectRoot = __dirname;
const bodyParser = express.json({ limit: "4.2mb" });
const privateDirectories = new Set(["api", "node_modules", "tests", "scripts", "src", ".git"]);
const privateFiles = new Set([
  "package.json",
  "package-lock.json",
  "server.js",
  "deployment.md",
  "supabase-schema.sql",
  "firestore.rules",
  "firestore.indexes.json",
  "firebase.json"
]);

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "microphone=(self), camera=(), geolocation=()");
  next();
});

app.use("/api", bodyParser);
app.all("/api/study", require("./api/study"));
app.all("/api/score-pronunciation", require("./api/score-pronunciation"));

app.use((req, res, next) => {
  const pathname = decodeURIComponent(req.path).replace(/\\/g, "/").toLowerCase();
  const firstSegment = pathname.split("/")[1];
  const publicPocketBaseClient = pathname === "/src/services/pocketbaseclient.js";

  if ((privateDirectories.has(firstSegment)
      && !(firstSegment === "src" && publicPocketBaseClient))
    || privateFiles.has(pathname.slice(1))) {
    return res.sendStatus(404);
  }
  return next();
});

app.use(express.static(projectRoot));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  if (error.type === "entity.too.large") {
    return res.status(413).json({ error: "Nội dung yêu cầu vượt quá giới hạn." });
  }
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ error: "Dữ liệu JSON không hợp lệ." });
  }

  console.error("Lỗi xử lý yêu cầu:", error);
  return res.status(500).json({ error: "Không thể hoàn tất yêu cầu lúc này." });
});

app.use((req, res) => {
  res.status(404).send("Không tìm thấy trang.");
});

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "127.0.0.1", () => {
    console.log(`StudyMap đang chạy tại http://127.0.0.1:${port}`);
  });
}

module.exports = app;
