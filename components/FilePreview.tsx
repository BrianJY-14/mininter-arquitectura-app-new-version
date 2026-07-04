"use client";

import { useEffect, useMemo, useState } from "react";
import ArchimatePreview from "@/components/ArchimatePreview";
import BpmnPreview from "@/components/BpmnPreview";
import { getExtension, getPreviewKind } from "@/lib/fileTypes";
import type { GitHubContentItem, GitHubFileVersion } from "@/types/github";

type Props = {
  item: GitHubContentItem | null;
};

export default function FilePreview({ item }: Props) {
  const [textContent, setTextContent] = useState<string>("");
  const [textError, setTextError] = useState<string>("");
  const [versions, setVersions] = useState<GitHubFileVersion[]>([]);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [versionsError, setVersionsError] = useState("");
  const [selectedVersionSha, setSelectedVersionSha] = useState<string | null>(null);

  const previewKind = useMemo(() => (item ? getPreviewKind(item.name) : "download-only"), [item]);
  const selectedVersion = versions.find((version) => version.id === selectedVersionSha);
  const activePath = selectedVersion?.path || item?.path || "";
  const versionParam = selectedVersion?.ref ? `&ref=${encodeURIComponent(selectedVersion.ref)}` : "";
  const fileUrl = item ? `/api/github/file?path=${encodeURIComponent(activePath)}${versionParam}` : "";
  const downloadUrl = item ? `/api/github/download?path=${encodeURIComponent(activePath)}${versionParam}` : "";

  useEffect(() => {
    let active = true;
    setVersions([]);
    setVersionsError("");
    setSelectedVersionSha(null);

    if (!item) return;

    setVersionsLoading(true);
    fetch(`/api/github/history?path=${encodeURIComponent(item.path)}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "No se pudo cargar el historial.");
        return data.versions as GitHubFileVersion[];
      })
      .then((nextVersions) => {
        if (active) setVersions(nextVersions || []);
      })
      .catch((error) => {
        if (active) setVersionsError(error instanceof Error ? error.message : "No se pudo cargar el historial.");
      })
      .finally(() => {
        if (active) setVersionsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [item]);

  useEffect(() => {
    let active = true;
    setTextContent("");
    setTextError("");

    if (!item || (previewKind !== "text" && previewKind !== "mermaid")) return;

    fetch(fileUrl)
      .then(async (response) => {
        if (!response.ok) throw new Error(await response.text());
        return response.text();
      })
      .then((content) => {
        if (active) setTextContent(content);
      })
      .catch((error) => {
        if (active) setTextError(error instanceof Error ? error.message : "No se pudo cargar el texto.");
      });

    return () => {
      active = false;
    };
  }, [fileUrl, item, previewKind]);

  if (!item) {
    return (
      <section className="flex min-h-[520px] items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <div>
          <p className="text-lg font-semibold text-slate-800">Selecciona un artefacto</p>
          <p className="mt-2 max-w-md text-sm text-slate-500">
            El profesor podrá ver una previsualización cuando el formato lo permita y descargar el archivo original.
          </p>
        </div>
      </section>
    );
  }

  const ext = getExtension(item.name).toUpperCase() || "ARCHIVO";

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-mininter-700">Artefacto seleccionado</p>
          <h2 className="mt-1 break-all text-xl font-bold text-slate-950">{item.name}</h2>
          <p className="mt-1 break-all text-sm text-slate-500">{item.path}</p>
        </div>
        <a
          href={downloadUrl}
          className="rounded-xl bg-mininter-800 px-4 py-2 text-sm font-semibold text-white hover:bg-mininter-700"
        >
          {selectedVersionSha ? "Descargar versión" : "Descargar original"}
        </a>
      </div>

      <div className="p-5">
        <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Trazabilidad de versiones</p>
              <p className="mt-1 text-sm text-slate-700">
                {selectedVersion ? `Previsualizando ${selectedVersion.label}: ${selectedVersion.message}` : "Previsualizando la versión actual del repositorio."}
              </p>
            </div>
            {selectedVersionSha ? (
              <button
                onClick={() => setSelectedVersionSha(null)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-white"
              >
                Volver a actual
              </button>
            ) : null}
          </div>

          {versionsLoading ? <p className="mt-4 text-sm text-slate-500">Cargando versiones...</p> : null}
          {versionsError ? <p className="mt-4 text-sm text-red-700">{versionsError}</p> : null}

          {!versionsLoading && !versionsError && versions.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">Este archivo todavía no tiene historial visible en GitHub.</p>
          ) : null}

          {versions.length > 0 ? (
            <div className="mt-4 overflow-x-auto pb-1">
              <div className="flex min-w-max items-start gap-3">
                {versions.map((version, index) => {
                  const ref = index === 0 ? null : version.id;
                  const active = index === 0 ? !selectedVersionSha : selectedVersionSha === version.id;
                  return (
                    <button
                      key={version.id}
                      onClick={() => setSelectedVersionSha(ref)}
                      className={`relative w-44 rounded-xl border p-3 text-left transition ${
                        active ? "border-mininter-700 bg-white shadow-sm" : "border-slate-200 bg-white/70 hover:border-slate-300"
                      }`}
                    >
                      <span className={`mb-3 flex h-9 w-9 items-center justify-center rounded-full text-xs font-black ${
                        active ? "bg-mininter-800 text-white" : "bg-slate-200 text-slate-700"
                      }`}>
                        {index + 1}
                      </span>
                      <span className="block text-xs font-bold uppercase tracking-wide text-slate-500">
                        {version.label}
                      </span>
                      <span className="mt-1 block break-words text-sm font-semibold leading-5 text-slate-900">{version.message}</span>
                      <span className="mt-2 block text-xs text-slate-500">
                        {[version.shortSha, version.author, version.source].filter(Boolean).join(" · ")}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        {previewKind === "pdf" ? (
          <iframe title={item.name} src={fileUrl} className="h-[620px] w-full rounded-xl border border-slate-200" />
        ) : null}

        {previewKind === "bpmn" ? <BpmnPreview path={item.path} fileUrl={fileUrl} /> : null}

        {previewKind === "archimate" ? <ArchimatePreview fileUrl={fileUrl} /> : null}

        {previewKind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={fileUrl} alt={item.name} className="max-h-[620px] w-full rounded-xl border border-slate-200 object-contain" />
        ) : null}

        {(previewKind === "text" || previewKind === "mermaid") ? (
          <div className="rounded-xl border border-slate-200 bg-slate-950 p-4">
            {textError ? <p className="text-sm text-red-200">{textError}</p> : null}
            <pre className="max-h-[620px] overflow-auto whitespace-pre-wrap text-sm leading-6 text-slate-100">
              {textContent || "Cargando contenido..."}
            </pre>
          </div>
        ) : null}

        {previewKind === "download-only" ? (
          <div className="flex min-h-[420px] items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
            <div>
              <span className="inline-flex rounded-full bg-slate-200 px-3 py-1 text-xs font-bold text-slate-700">{ext}</span>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">Previsualización limitada</h3>
              <p className="mt-2 max-w-lg text-sm text-slate-600">
                Este formato se conserva intacto en GitHub. Para revisarlo en su herramienta nativa, descarga el original.
              </p>
              <a
                href={downloadUrl}
                className="mt-5 inline-flex rounded-xl bg-mininter-800 px-4 py-2 text-sm font-semibold text-white hover:bg-mininter-700"
              >
                {selectedVersionSha ? "Descargar versión" : "Descargar original"}
              </a>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
