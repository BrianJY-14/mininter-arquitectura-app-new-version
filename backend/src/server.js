import "dotenv/config";
import Busboy from "busboy";
import cors from "cors";
import express from "express";
import { Readable } from "node:stream";
import { getMimeType } from "./fileTypes.js";

const API_VERSION = "2022-11-28";
const DEFAULT_MAX_UPLOAD_MB = 95;

function getGithubConfig() {
  const token = process.env.GITHUB_TOKEN;
  const owner = process.env.GITHUB_OWNER;
  const repo = process.env.GITHUB_REPO;
  const branch = process.env.GITHUB_BRANCH || "main";

  if (!token || !owner || !repo) {
    throw new Error("Faltan variables de entorno: GITHUB_TOKEN, GITHUB_OWNER o GITHUB_REPO.");
  }

  return { token, owner, repo, branch };
}

function githubHeaders(token, accept = "application/vnd.github+json") {
  return {
    Accept: accept,
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": API_VERSION,
    "User-Agent": "mininter-arquitectura-render-api"
  };
}

function normalizeRepoPath(value) {
  return String(value || "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/\.\./g, "")
    .trim();
}

function encodePath(value) {
  return normalizeRepoPath(value)
    .split("/")
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function splitPath(value) {
  const safePath = normalizeRepoPath(value);
  const parts = safePath.split("/").filter(Boolean);
  const name = parts.pop() || "";
  return { dir: parts.join("/"), name };
}

function stripExtension(fileName) {
  const index = fileName.lastIndexOf(".");
  return index > 0 ? fileName.slice(0, index) : fileName;
}

function getExtensionWithDot(fileName) {
  const index = fileName.lastIndexOf(".");
  return index > 0 ? fileName.slice(index) : "";
}

function timestampForFileName(date = new Date()) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}-${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}`;
}

function cleanFileName(name) {
  return String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._ -]/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .trim();
}

async function githubJson(url, init = {}) {
  const response = await fetch(url, init);
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub error ${response.status}: ${text}`);
  }
  return response.json();
}

async function listGithubContents(path = "") {
  const { token, owner, repo, branch } = getGithubConfig();
  const safePath = normalizeRepoPath(path);
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodePath(safePath)}?ref=${encodeURIComponent(branch)}`;
  const response = await fetch(url, { headers: githubHeaders(token), cache: "no-store" });

  if (response.status === 404) return [];
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub list error ${response.status}: ${text}`);
  }

  const data = await response.json();
  const items = Array.isArray(data) ? data : [data];
  return items.map((item) => ({
    name: item.name,
    path: item.path,
    sha: item.sha,
    size: item.size ?? 0,
    type: item.type,
    download_url: item.download_url ?? null,
    html_url: item.html_url
  }));
}

async function fetchGithubRawResponse(path, ref) {
  const { token, owner, repo, branch } = getGithubConfig();
  const safePath = normalizeRepoPath(path);
  const safeRef = ref || branch;
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodePath(safePath)}?ref=${encodeURIComponent(safeRef)}`;
  const response = await fetch(url, {
    headers: githubHeaders(token, "application/vnd.github.raw"),
    cache: "no-store"
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub raw error ${response.status}: ${text}`);
  }

  return response;
}

async function fetchGithubRawBuffer(path, ref) {
  const response = await fetchGithubRawResponse(path, ref);
  return Buffer.from(await response.arrayBuffer());
}

async function fetchGithubJsonFile(path, fallback) {
  try {
    const buffer = await fetchGithubRawBuffer(path);
    return JSON.parse(buffer.toString("utf-8"));
  } catch {
    return fallback;
  }
}

async function getGithubFileSha(path) {
  const { token, owner, repo, branch } = getGithubConfig();
  const safePath = normalizeRepoPath(path);
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodePath(safePath)}?ref=${encodeURIComponent(branch)}`;
  const response = await fetch(url, { headers: githubHeaders(token), cache: "no-store" });

  if (response.status === 404) return null;
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub sha error ${response.status}: ${text}`);
  }

  const data = await response.json();
  return data.sha ?? null;
}

async function uploadGithubFile({ path, contentBase64, message }) {
  const { token, owner, repo, branch } = getGithubConfig();
  const safePath = normalizeRepoPath(path);
  const sha = await getGithubFileSha(safePath);
  const body = { message, content: contentBase64, branch };
  if (sha) body.sha = sha;

  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodePath(safePath)}`;
  return githubJson(url, {
    method: "PUT",
    headers: { ...githubHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

async function uploadGithubFileWithBackup({ path, contentBase64, message }) {
  const safePath = normalizeRepoPath(path);
  const { dir, name } = splitPath(safePath);
  const shouldBackup = !safePath.includes("/_Backups/") && !safePath.startsWith("_Backups/") && !safePath.startsWith("_system/");
  let backupPath = null;

  if (shouldBackup) {
    const existingSha = await getGithubFileSha(safePath);
    if (existingSha) {
      const existing = await fetchGithubRawBuffer(safePath);
      const baseName = stripExtension(name);
      const ext = getExtensionWithDot(name);
      backupPath = normalizeRepoPath(`${dir}/_Backups/${baseName}/${baseName}_${timestampForFileName()}_pre-upload${ext}`);
      await uploadGithubFile({
        path: backupPath,
        contentBase64: existing.toString("base64"),
        message: `Backup automatico de ${name}`
      });
    }
  }

  const result = await uploadGithubFile({ path: safePath, contentBase64, message });
  return { result, backupPath };
}

async function listGithubFileHistory(path, limit = 8) {
  const { token, owner, repo, branch } = getGithubConfig();
  const safePath = normalizeRepoPath(path);
  const perPage = Math.min(Math.max(limit, 1), 20);
  const url = `https://api.github.com/repos/${owner}/${repo}/commits?sha=${encodeURIComponent(branch)}&path=${encodeURIComponent(safePath)}&per_page=${perPage}`;
  const response = await fetch(url, { headers: githubHeaders(token), cache: "no-store" });

  if (response.status === 404) return [];
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub history error ${response.status}: ${text}`);
  }

  const commits = await response.json();
  if (!Array.isArray(commits)) return [];
  return commits.map((item, index) => ({
    id: `commit:${item.sha}`,
    source: index === 0 ? "current" : "commit",
    label: index === 0 ? "Actual GitHub" : `Commit anterior ${index}`,
    ref: item.sha,
    shortSha: String(item.sha || "").slice(0, 7),
    message: String(item.commit?.message || "Cambio sin descripcion").split("\n")[0],
    author: item.commit?.author?.name || item.author?.login || "Autor no disponible",
    html_url: item.html_url
  }));
}

async function listGithubFileBackups(path) {
  const safePath = normalizeRepoPath(path);
  const { dir, name } = splitPath(safePath);
  const baseName = stripExtension(name);
  const candidateDirs = [
    normalizeRepoPath(`${dir}/_Backups/${baseName}`),
    normalizeRepoPath(`_Backups/${baseName}`)
  ];

  const backups = [];
  for (const candidateDir of candidateDirs) {
    const items = await listGithubContents(candidateDir);
    backups.push(...items.filter((item) => item.type === "file"));
  }

  const unique = new Map();
  backups.forEach((item) => unique.set(item.path, item));

  return Array.from(unique.values())
    .sort((a, b) => b.name.localeCompare(a.name, "es"))
    .map((item, index) => ({
      id: `backup:${item.path}`,
      source: "backup",
      label: `Backup ${index + 1}`,
      path: item.path,
      message: item.name.replace(baseName, "").replace(/^[_ -]+/, "").replace(/\.[^.]+$/, "") || item.name,
      html_url: item.html_url,
      size: item.size
    }));
}

async function listGithubFileVersions(path) {
  const safePath = normalizeRepoPath(path);
  const { name } = splitPath(safePath);
  const current = {
    id: `current:${safePath}`,
    source: "current",
    label: "Actual",
    path: safePath,
    message: name
  };

  const [backups, commits] = await Promise.all([
    listGithubFileBackups(safePath),
    listGithubFileHistory(safePath).catch(() => [])
  ]);

  const commitVersions = commits
    .filter((commit) => commit.source === "commit")
    .map((commit, index) => ({ ...commit, label: `Historial GitHub ${index + 1}` }));

  return [current, ...backups, ...commitVersions];
}

function parseMultipartUpload(req) {
  const maxUploadMb = Number(process.env.MAX_UPLOAD_MB || DEFAULT_MAX_UPLOAD_MB);
  const maxFileSize = Math.max(1, maxUploadMb) * 1024 * 1024;

  return new Promise((resolve, reject) => {
    const busboy = Busboy({ headers: req.headers, limits: { files: 1, fileSize: maxFileSize } });
    const chunks = [];
    const fields = {};
    let fileName = "";
    let fileTruncated = false;

    busboy.on("field", (name, value) => {
      fields[name] = value;
    });

    busboy.on("file", (_name, file, info) => {
      fileName = cleanFileName(info.filename);
      file.on("data", (chunk) => chunks.push(chunk));
      file.on("limit", () => {
        fileTruncated = true;
      });
    });

    busboy.on("error", reject);
    busboy.on("finish", () => {
      if (fileTruncated) {
        reject(new Error(`El archivo supera el limite configurado de ${maxUploadMb} MB.`));
        return;
      }

      resolve({
        fileName,
        targetPath: normalizeRepoPath(fields.path || ""),
        buffer: Buffer.concat(chunks)
      });
    });

    req.pipe(busboy);
  });
}

function documentText(document) {
  return [
    document.name,
    document.path,
    document.type,
    document.admPhase,
    document.domain,
    document.version,
    document.status,
    document.text,
    ...(document.snippets || [])
  ].filter(Boolean).join(" ");
}

const STOP_WORDS = new Set([
  "de", "la", "el", "en", "y", "a", "los", "las", "un", "una", "del", "al", "se", "por", "con", "es", "su", "para", "que",
  "the", "and", "of", "to", "in", "is", "this", "that"
]);

function normalizeSearchValue(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s_-]/g, " ");
}

function tokenize(value) {
  return normalizeSearchValue(value)
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

function buildSnippet(document, terms) {
  const candidates = [document.text || "", ...(document.snippets || [])].filter(Boolean);
  const candidate = candidates.find((item) => {
    const normalized = normalizeSearchValue(item);
    return terms.some((term) => normalized.includes(term));
  }) || document.name;

  const compact = candidate.replace(/\s+/g, " ").trim();
  return compact.length > 260 ? `${compact.slice(0, 260)}...` : compact;
}

const app = express();
const corsOrigin = process.env.CORS_ORIGIN || "*";

app.use(cors({ origin: corsOrigin === "*" ? true : corsOrigin.split(",").map((item) => item.trim()) }));
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/github/list", async (req, res) => {
  try {
    const path = normalizeRepoPath(req.query.path);
    const items = await listGithubContents(path);
    const visibleItems = items.filter((item) => path.includes("_Backups") || item.name !== "_Backups");
    visibleItems.sort((a, b) => {
      if (a.type !== b.type) return a.type === "dir" ? -1 : 1;
      return a.name.localeCompare(b.name, "es");
    });
    res.json({ path, items: visibleItems });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : "Error al listar archivos." });
  }
});

app.get("/api/github/catalog", async (_req, res) => {
  try {
    const components = await fetchGithubJsonFile("_system/catalog/components.json", []);
    res.json({ components: Array.isArray(components) ? components : [] });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : "Error al obtener catalogo." });
  }
});

app.get("/api/github/search", async (req, res) => {
  try {
    const q = String(req.query.q || "");
    const terms = tokenize(q);
    if (terms.length === 0) {
      res.json({ query: q, results: [], message: "Escribe una palabra clave para buscar en el indice documental." });
      return;
    }

    const direct = await fetchGithubJsonFile("_system/search/index.json", []);
    const documents = Array.isArray(direct) ? direct : Array.isArray(direct.documents) ? direct.documents : [];
    if (documents.length === 0) {
      res.json({ query: q, results: [], message: "No existe todavia _system/search/index.json en el repositorio documental." });
      return;
    }

    const results = documents
      .map((document) => {
        const text = normalizeSearchValue(documentText(document));
        const hits = terms.filter((term) => text.includes(term));
        if (hits.length === 0) return null;
        const exactBoost = hits.length === terms.length ? 10 : 0;
        const pathBoost = hits.some((term) => normalizeSearchValue(document.path).includes(term)) ? 3 : 0;
        return {
          ...document,
          score: hits.length * 5 + exactBoost + pathBoost,
          snippet: buildSnippet(document, terms)
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "es"))
      .slice(0, 25);

    res.json({ query: q, results });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : "Error al buscar en el repositorio." });
  }
});

app.get("/api/github/history", async (req, res) => {
  try {
    const path = normalizeRepoPath(req.query.path);
    if (!path) {
      res.status(400).json({ error: "Ruta requerida." });
      return;
    }

    const versions = await listGithubFileVersions(path);
    res.json({ path, versions });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : "Error al obtener historial." });
  }
});

async function streamGithubFile(req, res, asDownload) {
  const path = normalizeRepoPath(req.query.path);
  const ref = req.query.ref ? String(req.query.ref) : undefined;

  if (!path) {
    res.status(400).send("Ruta requerida");
    return;
  }

  const fileResponse = await fetchGithubRawResponse(path, ref);
  const fileName = path.split("/").pop() || "archivo";
  const disposition = asDownload ? "attachment" : "inline";

  res.setHeader("Content-Type", fileResponse.headers.get("content-type") || getMimeType(path));
  res.setHeader("Content-Disposition", `${disposition}; filename*=UTF-8''${encodeURIComponent(fileName)}`);
  res.setHeader("Cache-Control", "no-store");

  if (fileResponse.headers.get("content-length")) {
    res.setHeader("Content-Length", fileResponse.headers.get("content-length"));
  }

  Readable.fromWeb(fileResponse.body).pipe(res);
}

app.get("/api/github/file", async (req, res) => {
  try {
    await streamGithubFile(req, res, false);
  } catch (error) {
    res.status(500).send(error instanceof Error ? error.message : "Error al obtener archivo");
  }
});

app.get("/api/github/download", async (req, res) => {
  try {
    await streamGithubFile(req, res, true);
  } catch (error) {
    res.status(500).send(error instanceof Error ? error.message : "Error al descargar archivo");
  }
});

app.post("/api/github/upload", async (req, res) => {
  try {
    const { fileName, targetPath, buffer } = await parseMultipartUpload(req);

    if (!fileName) {
      res.status(400).json({ error: "Archivo no recibido." });
      return;
    }

    if (!targetPath) {
      res.status(400).json({ error: "Ruta destino no recibida." });
      return;
    }

    const fullPath = normalizeRepoPath(`${targetPath}/${fileName}`);
    const { result, backupPath } = await uploadGithubFileWithBackup({
      path: fullPath,
      contentBase64: buffer.toString("base64"),
      message: `Subir artefacto ${fileName}`
    });

    res.json({ ok: true, path: fullPath, backupPath, result });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : "Error al subir archivo." });
  }
});

const port = Number(process.env.PORT || 10000);

app.listen(port, "0.0.0.0", () => {
  console.log(`MININTER backend listening on ${port}`);
});
