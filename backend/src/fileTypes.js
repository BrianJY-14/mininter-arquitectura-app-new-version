const imageExtensions = ["png", "jpg", "jpeg", "gif", "webp", "svg"];

export function getExtension(fileName) {
  const clean = String(fileName || "").split("?")[0].split("#")[0];
  const parts = clean.split(".");
  return parts.length > 1 ? parts.pop().toLowerCase() : "";
}

export function getMimeType(fileName) {
  const ext = getExtension(fileName);
  const map = {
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

  return map[ext] || (imageExtensions.includes(ext) ? `image/${ext}` : "application/octet-stream");
}
