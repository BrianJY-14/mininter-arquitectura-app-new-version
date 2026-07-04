import { fetchGithubRawFile, normalizeRepoPath } from "@/lib/github";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const path = normalizeRepoPath(searchParams.get("path") || "");
    const ref = searchParams.get("ref") || undefined;
    if (!path) return new Response("Ruta requerida", { status: 400 });

    const file = await fetchGithubRawFile(path, ref);
    const disposition = searchParams.get("download") === "1" ? "attachment" : "inline";

    return new Response(file.buffer, {
      headers: {
        "Content-Type": file.mime,
        "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(file.name)}`,
        "Cache-Control": "no-store"
      }
    });
  } catch (error) {
    return new Response(error instanceof Error ? error.message : "Error al obtener archivo", { status: 500 });
  }
}
