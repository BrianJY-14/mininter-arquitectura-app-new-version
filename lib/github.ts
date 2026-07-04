import { getMimeType } from "@/lib/fileTypes";
import type { GitHubContentItem, GitHubFileVersion, RepositoryComponent, SearchDocument } from "@/types/github";
import { promises as fs } from "fs";
import path from "path";

const API_VERSION = "2022-11-28";

function getOptionalGithubConfig() {
  const token = process.env.GITHUB_TOKEN;
  const owner = process.env.GITHUB_OWNER;
  const repo = process.env.GITHUB_REPO;
  const branch = process.env.GITHUB_BRANCH || "main";

  if (!token || !owner || !repo) return null;

  return { token, owner, repo, branch };
}

export function getGithubConfig() {
  const config = getOptionalGithubConfig();

  if (!config) {
    throw new Error("Faltan variables de entorno: GITHUB_TOKEN, GITHUB_OWNER o GITHUB_REPO.");
  }

  return config;
}

function githubHeaders(token: string, accept = "application/vnd.github+json") {
  return {
    Accept: accept,
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": API_VERSION,
    "User-Agent": "mininter-arquitectura-mvp"
  };
}

function encodePath(path: string) {
  return path
    .split("/")
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

export function normalizeRepoPath(path: string) {
  return path
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/\.\./g, "")
    .trim();
}

function localRepositoryRoot() {
  return path.resolve(process.env.LOCAL_DOCUMENT_REPO_PATH || path.join(process.cwd(), "document-repository-ready"));
}

function resolveLocalPath(repoPath: string) {
  const root = localRepositoryRoot();
  const target = path.resolve(root, normalizeRepoPath(repoPath));

  if (target !== root && !target.startsWith(`${root}${path.sep}`)) {
    throw new Error("Ruta local fuera del repositorio documental.");
  }

  return target;
}

async function listLocalContents(repoPath = ""): Promise<GitHubContentItem[]> {
  const safePath = normalizeRepoPath(repoPath);
  const target = safePath ? resolveLocalPath(safePath) : localRepositoryRoot();

  try {
    const stat = await fs.stat(target);
    if (stat.isFile()) {
      const name = path.basename(target);
      return [{
        name,
        path: safePath,
        sha: `local-${stat.mtimeMs}`,
        size: stat.size,
        type: "file",
        download_url: null,
        html_url: ""
      }];
    }

    const entries = await fs.readdir(target, { withFileTypes: true });
    const items = await Promise.all(entries.map(async (entry) => {
      const entryPath = normalizeRepoPath(`${safePath}/${entry.name}`);
      const entryFullPath = resolveLocalPath(entryPath);
      const entryStat = await fs.stat(entryFullPath);
      return {
        name: entry.name,
        path: entryPath,
        sha: `local-${entryStat.mtimeMs}`,
        size: entryStat.size,
        type: entry.isDirectory() ? "dir" : "file",
        download_url: null,
        html_url: ""
      } satisfies GitHubContentItem;
    }));

    return items.sort((a, b) => {
      if (a.type !== b.type) return a.type === "dir" ? -1 : 1;
      return a.name.localeCompare(b.name, "es");
    });
  } catch (error: any) {
    if (error?.code === "ENOENT") return [];
    throw error;
  }
}

function splitPath(path: string) {
  const safePath = normalizeRepoPath(path);
  const parts = safePath.split("/").filter(Boolean);
  const name = parts.pop() || "";
  const dir = parts.join("/");
  return { dir, name };
}

function stripExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index > 0 ? fileName.slice(0, index) : fileName;
}

function getExtensionWithDot(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index > 0 ? fileName.slice(index) : "";
}

function timestampForFileName(date = new Date()) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}-${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}`;
}

export async function listGithubContents(path = ""): Promise<GitHubContentItem[]> {
  const config = getOptionalGithubConfig();
  if (!config) return listLocalContents(path);

  const { token, owner, repo, branch } = config;
  const safePath = normalizeRepoPath(path);
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodePath(safePath)}?ref=${encodeURIComponent(branch)}`;

  const response = await fetch(url, {
    headers: githubHeaders(token),
    cache: "no-store"
  });

  if (response.status === 404) return [];

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub list error ${response.status}: ${text}`);
  }

  const data = await response.json();
  const items = Array.isArray(data) ? data : [data];
  return items.map((item: any) => ({
    name: item.name,
    path: item.path,
    sha: item.sha,
    size: item.size ?? 0,
    type: item.type,
    download_url: item.download_url ?? null,
    html_url: item.html_url
  }));
}

export async function fetchGithubJson<T>(path: string, fallback: T): Promise<T> {
  try {
    const file = await fetchGithubRawFile(path);
    return JSON.parse(file.buffer.toString("utf-8")) as T;
  } catch {
    return fallback;
  }
}

export async function getGithubFileSha(path: string): Promise<string | null> {
  const config = getOptionalGithubConfig();
  const safePath = normalizeRepoPath(path);

  if (!config) {
    try {
      const stat = await fs.stat(resolveLocalPath(safePath));
      return `local-${stat.mtimeMs}`;
    } catch (error: any) {
      if (error?.code === "ENOENT") return null;
      throw error;
    }
  }

  const { token, owner, repo, branch } = config;
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodePath(safePath)}?ref=${encodeURIComponent(branch)}`;

  const response = await fetch(url, {
    headers: githubHeaders(token),
    cache: "no-store"
  });

  if (response.status === 404) return null;
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub sha error ${response.status}: ${text}`);
  }

  const data = await response.json();
  return data.sha ?? null;
}

export async function uploadGithubFile(params: {
  path: string;
  contentBase64: string;
  message: string;
}) {
  const config = getOptionalGithubConfig();
  const safePath = normalizeRepoPath(params.path);

  if (!config) {
    const target = resolveLocalPath(safePath);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, Buffer.from(params.contentBase64, "base64"));
    const stat = await fs.stat(target);
    return {
      content: {
        path: safePath,
        sha: `local-${stat.mtimeMs}`
      },
      commit: {
        message: params.message
      }
    };
  }

  const { token, owner, repo, branch } = config;
  const sha = await getGithubFileSha(safePath);

  const body: Record<string, string> = {
    message: params.message,
    content: params.contentBase64,
    branch
  };

  if (sha) body.sha = sha;

  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodePath(safePath)}`;
  const response = await fetch(url, {
    method: "PUT",
    headers: {
      ...githubHeaders(token),
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub upload error ${response.status}: ${text}`);
  }

  return response.json();
}

export async function uploadGithubFileWithBackup(params: {
  path: string;
  contentBase64: string;
  message: string;
}) {
  const safePath = normalizeRepoPath(params.path);
  const { dir, name } = splitPath(safePath);
  const shouldBackup = !safePath.includes("/_Backups/") && !safePath.startsWith("_Backups/") && !safePath.startsWith("_system/");
  let backupPath: string | null = null;

  if (shouldBackup) {
    const existingSha = await getGithubFileSha(safePath);
    if (existingSha) {
      const existing = await fetchGithubRawFile(safePath);
      const baseName = stripExtension(name);
      const ext = getExtensionWithDot(name);
      backupPath = normalizeRepoPath(`${dir}/_Backups/${baseName}/${baseName}_${timestampForFileName()}_pre-upload${ext}`);
      await uploadGithubFile({
        path: backupPath,
        contentBase64: existing.buffer.toString("base64"),
        message: `Backup automático de ${name}`
      });
    }
  }

  const result = await uploadGithubFile(params);
  return { result, backupPath };
}

export async function listGithubFileHistory(path: string, limit = 8): Promise<GitHubFileVersion[]> {
  const config = getOptionalGithubConfig();
  if (!config) return [];

  const { token, owner, repo, branch } = config;
  const safePath = normalizeRepoPath(path);
  const perPage = Math.min(Math.max(limit, 1), 20);
  const url = `https://api.github.com/repos/${owner}/${repo}/commits?sha=${encodeURIComponent(branch)}&path=${encodeURIComponent(safePath)}&per_page=${perPage}`;

  const response = await fetch(url, {
    headers: githubHeaders(token),
    cache: "no-store"
  });

  if (response.status === 404) return [];

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub history error ${response.status}: ${text}`);
  }

  const commits = await response.json();
  if (!Array.isArray(commits)) return [];

  return commits.map((item: any, index: number) => ({
    id: `commit:${item.sha}`,
    source: index === 0 ? "current" : "commit",
    label: index === 0 ? "Actual GitHub" : `Commit anterior ${index}`,
    ref: item.sha,
    shortSha: String(item.sha || "").slice(0, 7),
    message: String(item.commit?.message || "Cambio sin descripción").split("\n")[0],
    author: item.commit?.author?.name || item.author?.login || "Autor no disponible",
    html_url: item.html_url
  }));
}

export async function listGithubFileBackups(path: string): Promise<GitHubFileVersion[]> {
  const safePath = normalizeRepoPath(path);
  const { dir, name } = splitPath(safePath);
  const baseName = stripExtension(name);
  const candidateDirs = [
    normalizeRepoPath(`${dir}/_Backups/${baseName}`),
    normalizeRepoPath(`_Backups/${baseName}`)
  ];

  const backups: GitHubContentItem[] = [];
  for (const candidateDir of candidateDirs) {
    const items = await listGithubContents(candidateDir);
    backups.push(...items.filter((item) => item.type === "file"));
  }

  const unique = new Map<string, GitHubContentItem>();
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

export async function listGithubFileVersions(path: string): Promise<GitHubFileVersion[]> {
  const safePath = normalizeRepoPath(path);
  const { name } = splitPath(safePath);
  const current: GitHubFileVersion = {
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

export async function getRepositoryComponents(): Promise<RepositoryComponent[]> {
  return fetchGithubJson<RepositoryComponent[]>("_system/catalog/components.json", []);
}

export async function getSearchDocuments(): Promise<SearchDocument[]> {
  const direct = await fetchGithubJson<{ documents?: SearchDocument[] } | SearchDocument[]>("_system/search/index.json", []);
  if (Array.isArray(direct)) return direct;
  if (Array.isArray(direct.documents)) return direct.documents;

  const documents = await fetchGithubJson<SearchDocument[]>("_system/search/documents.json", []);
  return Array.isArray(documents) ? documents : [];
}

export async function fetchGithubRawFile(path: string, ref?: string) {
  const config = getOptionalGithubConfig();
  const safePath = normalizeRepoPath(path);

  if (!config) {
    const buffer = await fs.readFile(resolveLocalPath(safePath));
    return {
      buffer,
      mime: getMimeType(safePath),
      name: safePath.split("/").pop() || "archivo"
    };
  }

  const { token, owner, repo, branch } = config;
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

  const arrayBuffer = await response.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    mime: getMimeType(safePath),
    name: safePath.split("/").pop() || "archivo"
  };
}
