export type PreviewKind = "pdf" | "bpmn" | "archimate" | "image" | "text" | "mermaid" | "download-only";

const imageExtensions = ["png", "jpg", "jpeg", "gif", "webp", "svg"];
const textExtensions = ["md", "txt", "json", "xml", "mmd", "csv"];

export function getExtension(fileName: string): string {
  const clean = fileName.split("?")[0].split("#")[0];
  const parts = clean.split(".");
  return parts.length > 1 ? parts.pop()!.toLowerCase() : "";
}

export function getPreviewKind(fileName: string): PreviewKind {
  const ext = getExtension(fileName);
  if (ext === "pdf") return "pdf";
  if (ext === "bpmn") return "bpmn";
  if (ext === "archimate") return "archimate";
  if (ext === "mmd") return "mermaid";
  if (imageExtensions.includes(ext)) return "image";
  if (textExtensions.includes(ext)) return "text";
  return "download-only";
}

export function getMimeType(fileName: string): string {
  const ext = getExtension(fileName);
  const map: Record<string, string> = {
    pdf: "application/pdf",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    webp: "image/webp",
    svg: "image/svg+xml",
    bpmn: "application/xml; charset=utf-8",
    archimate: "application/xml; charset=utf-8",
    xml: "application/xml; charset=utf-8",
    md: "text/markdown; charset=utf-8",
    txt: "text/plain; charset=utf-8",
    json: "application/json; charset=utf-8",
    csv: "text/csv; charset=utf-8",
    ppt: "application/vnd.ms-powerpoint",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    xls: "application/vnd.ms-excel",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    oom: "application/octet-stream",
    bpm: "application/octet-stream"
  };
  return map[ext] ?? "application/octet-stream";
}

export function isLikelyBpmnXml(fileName: string, content: string): boolean {
  const ext = getExtension(fileName);
  return ext === "bpmn" || content.includes("bpmn:definitions") || content.includes("definitions") && content.includes("BPMNDiagram");
}

export function formatBytes(bytes?: number): string {
  if (!bytes && bytes !== 0) return "-";
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}
