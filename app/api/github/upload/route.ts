import { NextResponse } from "next/server";
import { normalizeRepoPath, uploadGithubFileWithBackup } from "@/lib/github";

export const runtime = "nodejs";

function cleanFileName(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._ -]/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .trim();
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const targetPath = normalizeRepoPath(String(formData.get("path") || ""));

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Archivo no recibido." }, { status: 400 });
    }

    if (!targetPath) {
      return NextResponse.json({ error: "Ruta destino no recibida." }, { status: 400 });
    }

    const safeName = cleanFileName(file.name);
    if (!safeName) {
      return NextResponse.json({ error: "Nombre de archivo inválido." }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const contentBase64 = bytes.toString("base64");
    const fullPath = normalizeRepoPath(`${targetPath}/${safeName}`);

    const { result, backupPath } = await uploadGithubFileWithBackup({
      path: fullPath,
      contentBase64,
      message: `Subir artefacto ${safeName}`
    });

    return NextResponse.json({ ok: true, path: fullPath, backupPath, result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error al subir archivo." },
      { status: 500 }
    );
  }
}
