import { NextResponse } from "next/server";
import { getRepositoryComponents } from "@/lib/github";

export const runtime = "nodejs";

export async function GET() {
  try {
    const components = await getRepositoryComponents();
    return NextResponse.json({ components });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error al obtener catálogo." },
      { status: 500 }
    );
  }
}
