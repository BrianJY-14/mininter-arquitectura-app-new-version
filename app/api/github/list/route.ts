import { NextResponse } from "next/server";
import { listGithubContents, normalizeRepoPath } from "@/lib/github";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const path = normalizeRepoPath(searchParams.get("path") || "");
    const items = await listGithubContents(path);
    const visibleItems = items.filter((item) => {
      if (path.includes("_Backups")) return true;
      return item.name !== "_Backups";
    });
    visibleItems.sort((a, b) => {
      if (a.type !== b.type) return a.type === "dir" ? -1 : 1;
      return a.name.localeCompare(b.name, "es");
    });
    return NextResponse.json({ path, items: visibleItems });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error al listar archivos." },
      { status: 500 }
    );
  }
}
