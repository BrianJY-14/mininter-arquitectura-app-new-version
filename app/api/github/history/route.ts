import { NextResponse } from "next/server";
import { listGithubFileVersions, normalizeRepoPath } from "@/lib/github";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const path = normalizeRepoPath(searchParams.get("path") || "");
    if (!path) {
      return NextResponse.json({ error: "Ruta requerida." }, { status: 400 });
    }

    const versions = await listGithubFileVersions(path);
    return NextResponse.json({ path, versions });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error al obtener historial." },
      { status: 500 }
    );
  }
}
