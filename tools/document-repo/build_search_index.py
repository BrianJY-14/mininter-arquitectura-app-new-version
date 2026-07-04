import json
import re
import sys
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from xml.etree import ElementTree as ET

SUPPORTED = {".txt", ".md", ".csv", ".json", ".xml", ".bpmn", ".archimate", ".docx", ".xlsx"}
SKIP_PARTS = {"_Backups", ".git", "node_modules"}


def normalize_space(value: str) -> str:
    return re.sub(r"\s+", " ", value).strip()


def read_text_file(path: Path) -> str:
    for encoding in ("utf-8", "cp1252", "latin-1"):
        try:
            return path.read_text(encoding=encoding, errors="ignore")
        except UnicodeDecodeError:
            continue
    return ""


def read_docx(path: Path) -> str:
    ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
    with zipfile.ZipFile(path) as archive:
        xml = archive.read("word/document.xml")
    root = ET.fromstring(xml)
    paragraphs = []
    for para in root.iter(ns + "p"):
        text = "".join(node.text or "" for node in para.iter(ns + "t"))
        if text.strip():
            paragraphs.append(text.strip())
    return "\n".join(paragraphs)


def read_xlsx(path: Path) -> str:
    values = []
    with zipfile.ZipFile(path) as archive:
        for name in archive.namelist():
            if name.startswith("xl/sharedStrings") or name.startswith("xl/worksheets/"):
                try:
                    xml = archive.read(name)
                    root = ET.fromstring(xml)
                    for node in root.iter():
                        if node.tag.endswith("}t") and node.text:
                            values.append(node.text)
                except Exception:
                    continue
    return "\n".join(values)


def extract_text(path: Path) -> str:
    suffix = path.suffix.lower()
    try:
        if suffix == ".docx":
            return read_docx(path)
        if suffix == ".xlsx":
            return read_xlsx(path)
        return read_text_file(path)
    except Exception:
        return ""


def infer_phase(path: Path) -> str:
    first = path.parts[0] if path.parts else ""
    mapping = {
        "01_BMM_Motivacion": "BMM",
        "03_Architecture_Capability": "Preliminar",
        "08_Requirements_Repository": "Requirements",
        "09_Roadmap_Migracion": "Fases E/F",
    }
    if "B_Business_Architecture" in path.parts:
        return "Fase B"
    if "C_Information_Systems_Architecture" in path.parts:
        return "Fase C"
    if "D_Technology_Architecture" in path.parts:
        return "Fase D"
    return mapping.get(first, "")


def infer_domain(path: Path) -> str:
    joined = "/".join(path.parts).lower()
    for key, label in [
        ("business", "Negocio"),
        ("datos", "Datos"),
        ("data", "Datos"),
        ("application", "Aplicaciones"),
        ("technology", "Tecnología"),
        ("requirements", "Requisitos"),
        ("governance", "Gobierno"),
        ("roadmap", "Migración"),
    ]:
        if key in joined:
            return label
    return ""


def build_index(root: Path) -> dict:
    documents = []
    for path in root.rglob("*"):
        if not path.is_file() or path.suffix.lower() not in SUPPORTED:
            continue
        relative = path.relative_to(root)
        if any(part in SKIP_PARTS for part in relative.parts):
            continue
        if relative.parts and relative.parts[0] == "_system":
            continue

        text = normalize_space(extract_text(path))
        snippets = []
        if text:
            snippets = [text[:800]]
        documents.append({
            "id": re.sub(r"[^A-Za-z0-9_-]+", "-", str(relative)).strip("-"),
            "name": path.name,
            "path": str(relative).replace("\\", "/"),
            "type": path.suffix.lower().replace(".", "").upper(),
            "admPhase": infer_phase(relative),
            "domain": infer_domain(relative),
            "text": text[:12000],
            "snippets": snippets
        })

    return {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "documents": documents
    }


def main() -> int:
    if len(sys.argv) < 2:
        print("Uso: python build_search_index.py RUTA_REPO_DOCUMENTAL")
        return 2
    root = Path(sys.argv[1]).resolve()
    output = root / "_system" / "search" / "index.json"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(build_index(root), ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Índice generado: {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
