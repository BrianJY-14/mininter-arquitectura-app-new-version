import { NextResponse } from "next/server";
import { getSearchDocuments } from "@/lib/github";
import type { SearchDocument, SearchResult } from "@/types/github";

export const runtime = "nodejs";

const STOP_WORDS = new Set([
  "de", "la", "el", "en", "y", "a", "los", "las", "un", "una", "del", "al", "se", "por", "con", "es", "su", "para", "que",
  "the", "and", "of", "to", "in", "is", "this", "that"
]);

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s_-]/g, " ");
}

function tokenize(value: string) {
  return normalize(value)
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

function documentText(document: SearchDocument) {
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

function buildSnippet(document: SearchDocument, terms: string[]) {
  const candidates = [document.text || "", ...(document.snippets || [])].filter(Boolean);
  const candidate = candidates.find((item) => {
    const normalized = normalize(item);
    return terms.some((term) => normalized.includes(term));
  }) || document.name;

  const compact = candidate.replace(/\s+/g, " ").trim();
  return compact.length > 260 ? `${compact.slice(0, 260)}...` : compact;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || "";
    const terms = tokenize(q);
    if (terms.length === 0) {
      return NextResponse.json({ query: q, results: [], message: "Escribe una palabra clave para buscar en el índice documental." });
    }

    const documents = await getSearchDocuments();
    if (documents.length === 0) {
      return NextResponse.json({
        query: q,
        results: [],
        message: "No existe todavía _system/search/index.json en el repositorio documental."
      });
    }

    const results: SearchResult[] = documents
      .map((document) => {
        const text = normalize(documentText(document));
        const hits = terms.filter((term) => text.includes(term));
        if (hits.length === 0) return null;
        const exactBoost = hits.length === terms.length ? 10 : 0;
        const pathBoost = hits.some((term) => normalize(document.path).includes(term)) ? 3 : 0;
        return {
          ...document,
          score: hits.length * 5 + exactBoost + pathBoost,
          snippet: buildSnippet(document, terms)
        };
      })
      .filter((result): result is SearchResult => result !== null)
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "es"))
      .slice(0, 25);

    return NextResponse.json({ query: q, results });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error al buscar en el repositorio." },
      { status: 500 }
    );
  }
}
