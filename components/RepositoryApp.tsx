"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import FilePreview from "@/components/FilePreview";
import { apiUrl } from "@/lib/api";
import { formatBytes, getExtension, getPreviewKind } from "@/lib/fileTypes";
import { REPOSITORY_SECTIONS } from "@/lib/phases";
import type { GitHubContentItem, SearchResult } from "@/types/github";

function getParentPath(path: string) {
  const parts = path.split("/").filter(Boolean);
  parts.pop();
  return parts.join("/");
}

function buildBreadcrumb(path: string) {
  const parts = path.split("/").filter(Boolean);
  return parts.map((part, index) => ({
    name: part,
    path: parts.slice(0, index + 1).join("/")
  }));
}

export default function RepositoryApp() {
  const [currentPath, setCurrentPath] = useState(REPOSITORY_SECTIONS[0].path);
  const [items, setItems] = useState<GitHubContentItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<GitHubContentItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [query, setQuery] = useState("");
  const [globalQuery, setGlobalQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchMessage, setSearchMessage] = useState("");
  const [searching, setSearching] = useState(false);

  const currentArea = useMemo(
    () => REPOSITORY_SECTIONS.find((section) => currentPath.startsWith(section.path)) ?? REPOSITORY_SECTIONS[0],
    [currentPath]
  );

  const breadcrumbs = useMemo(() => buildBreadcrumb(currentPath), [currentPath]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => item.name.toLowerCase().includes(q) || item.path.toLowerCase().includes(q));
  }, [items, query]);

  async function loadItems(path = currentPath) {
    setLoading(true);
    setError("");
    setSelectedItem(null);
    try {
      const response = await fetch(apiUrl("/api/github/list", { path }));
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo listar el repositorio.");
      setItems(data.items || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadItems(currentPath);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPath]);

  function goToSection(path: string) {
    setCurrentPath(path);
  }

  async function searchRepository(event?: FormEvent) {
    event?.preventDefault();
    const q = globalQuery.trim();
    if (!q) return;
    setSearching(true);
    setSearchMessage("");
    setSearchResults([]);

    try {
      const response = await fetch(apiUrl("/api/github/search", { q }));
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo buscar.");
      setSearchResults(data.results || []);
      setSearchMessage(data.message || "");
    } catch (err) {
      setSearchMessage(err instanceof Error ? err.message : "Error al buscar.");
    } finally {
      setSearching(false);
    }
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setFile(selected);
    setUploadMessage("");
  }

  async function uploadFile(event: FormEvent) {
    event.preventDefault();
    if (!file) return;

    setUploading(true);
    setUploadMessage("");
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("path", currentPath);
      const response = await fetch(apiUrl("/api/github/upload"), {
        method: "POST",
        body: formData
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo subir el archivo.");
      const backupText = data.backupPath ? ` Backup creado: ${data.backupPath}` : "";
      setUploadMessage(`Archivo subido correctamente: ${data.path}.${backupText}`);
      setFile(null);
      const input = document.getElementById("file-upload") as HTMLInputElement | null;
      if (input) input.value = "";
      await loadItems(currentPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al subir.");
    } finally {
      setUploading(false);
    }
  }

  function openItem(item: GitHubContentItem) {
    if (item.type === "dir") {
      setCurrentPath(item.path);
      return;
    }
    setSelectedItem(item);
  }

  function openSearchResult(result: SearchResult) {
    const parts = result.path.split("/").filter(Boolean);
    const name = parts.pop() || result.name;
    const parent = parts.join("/");
    setCurrentPath(parent);
    setSelectedItem({
      name,
      path: result.path,
      sha: result.id || result.path,
      size: 0,
      type: "file",
      download_url: null,
      html_url: ""
    });
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-mininter-700">MININTER · Repositorio AE</p>
            <h1 className="mt-1 text-2xl font-black text-slate-950">Repositorio de Arquitectura Empresarial</h1>
            <p className="mt-1 text-sm text-slate-500">
              Estructura documental oficial con metadatos, búsqueda, versionado y trazabilidad.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-right">
            <p className="text-xs text-slate-500">Repositorio documental conectado</p>
            <p className="text-sm font-bold text-slate-800">BrianJY-14 / mininter-arquitectura-empresarial-new-version</p>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-6 px-6 py-6 lg:grid-cols-[340px_1fr]">
        <aside className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="px-2 text-sm font-bold uppercase tracking-wide text-slate-500">Estructura requerida</h2>
          <nav className="mt-3 space-y-1">
            {REPOSITORY_SECTIONS.map((section) => {
              const active = currentPath.startsWith(section.path);
              return (
                <button
                  key={section.id}
                  onClick={() => goToSection(section.path)}
                  className={`w-full rounded-lg px-3 py-3 text-left text-sm transition ${
                    active ? "bg-mininter-900 text-white" : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span className="block font-bold">{section.shortTitle}</span>
                  <span className={`mt-1 block break-all text-xs ${active ? "text-blue-100" : "text-slate-500"}`}>
                    {section.title}
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        <section className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <form onSubmit={searchRepository} className="flex flex-col gap-3 lg:flex-row">
              <div className="flex-1">
                <label htmlFor="global-search" className="text-xs font-bold uppercase tracking-wide text-mininter-700">
                  Búsqueda documental
                </label>
                <input
                  id="global-search"
                  type="search"
                  placeholder="Buscar palabras dentro de documentos indexados..."
                  value={globalQuery}
                  onChange={(event) => setGlobalQuery(event.target.value)}
                  className="mt-2 w-full rounded-xl border-slate-300 text-sm"
                />
              </div>
              <button
                disabled={searching || !globalQuery.trim()}
                className="rounded-xl bg-mininter-800 px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-300 lg:self-end"
              >
                {searching ? "Buscando..." : "Buscar"}
              </button>
            </form>
            {searchMessage ? <p className="mt-3 text-sm text-amber-700">{searchMessage}</p> : null}
            {searchResults.length > 0 ? (
              <div className="mt-4 grid gap-3">
                {searchResults.map((result) => (
                  <button
                    key={`${result.id}-${result.path}`}
                    onClick={() => openSearchResult(result)}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-mininter-600 hover:bg-white"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-950">{result.name}</span>
                      {result.admPhase ? <span className="rounded-full bg-mininter-700 px-2 py-1 text-xs font-bold text-white">{result.admPhase}</span> : null}
                      {result.domain ? <span className="rounded-full bg-slate-200 px-2 py-1 text-xs font-bold text-slate-700">{result.domain}</span> : null}
                    </div>
                    <p className="mt-1 break-all text-xs text-slate-500">{result.path}</p>
                    <p className="mt-2 text-sm text-slate-700">{result.snippet}</p>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-mininter-700">Carpeta actual</p>
                <h2 className="mt-1 text-2xl font-black text-slate-950">{currentArea.title}</h2>
                <p className="mt-2 max-w-3xl text-sm text-slate-600">{currentArea.description}</p>
              </div>
              <button
                onClick={() => loadItems(currentPath)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Actualizar
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-slate-500">
              <span>Ruta:</span>
              {breadcrumbs.map((crumb, index) => (
                <span key={crumb.path} className="inline-flex items-center gap-2">
                  {index > 0 ? <span>/</span> : null}
                  <button className="font-semibold text-mininter-700 hover:underline" onClick={() => setCurrentPath(crumb.path)}>
                    {crumb.name}
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_480px]">
            <div className="space-y-6">
              <form onSubmit={uploadFile} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-lg font-black text-slate-950">Subir artefacto</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Si reemplazas un archivo existente, la app crea un backup automático en la carpeta técnica del artefacto.
                </p>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <input
                    id="file-upload"
                    type="file"
                    onChange={onFileChange}
                    className="block w-full rounded-xl border border-slate-300 text-sm file:mr-4 file:border-0 file:bg-mininter-800 file:px-4 file:py-3 file:text-sm file:font-semibold file:text-white hover:file:bg-mininter-700"
                  />
                  <button
                    disabled={!file || uploading}
                    className="rounded-xl bg-mininter-800 px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {uploading ? "Subiendo..." : "Subir a GitHub"}
                  </button>
                </div>
                {uploadMessage ? <p className="mt-3 break-all text-sm font-semibold text-emerald-700">{uploadMessage}</p> : null}
              </form>

              <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
                  <div>
                    <h3 className="text-lg font-black text-slate-950">Explorador de artefactos</h3>
                    <p className="mt-1 text-sm text-slate-500">Selecciona un archivo para previsualizarlo o una carpeta para abrirla.</p>
                  </div>
                  <input
                    type="search"
                    placeholder="Buscar archivo..."
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    className="w-full rounded-xl border-slate-300 text-sm sm:w-72"
                  />
                </div>

                {error ? (
                  <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
                ) : null}

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Nombre</th>
                        <th className="px-5 py-3">Tipo</th>
                        <th className="px-5 py-3">Tamaño</th>
                        <th className="px-5 py-3">Vista</th>
                        <th className="px-5 py-3">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {currentPath !== currentArea.path ? (
                        <tr>
                          <td className="px-5 py-4" colSpan={5}>
                            <button onClick={() => setCurrentPath(getParentPath(currentPath))} className="font-semibold text-mininter-700 hover:underline">
                              ← Volver a carpeta anterior
                            </button>
                          </td>
                        </tr>
                      ) : null}

                      {loading ? (
                        <tr>
                          <td className="px-5 py-8 text-center text-slate-500" colSpan={5}>Cargando archivos...</td>
                        </tr>
                      ) : null}

                      {!loading && filteredItems.length === 0 ? (
                        <tr>
                          <td className="px-5 py-8 text-center text-slate-500" colSpan={5}>No hay archivos en esta ruta.</td>
                        </tr>
                      ) : null}

                      {!loading && filteredItems.map((item) => {
                        const ext = item.type === "dir" ? "CARPETA" : (getExtension(item.name).toUpperCase() || "ARCHIVO");
                        const preview = item.type === "dir" ? "Navegable" : getPreviewKind(item.name);
                        return (
                          <tr key={item.sha + item.path} className="hover:bg-slate-50">
                            <td className="max-w-[320px] px-5 py-4">
                              <button onClick={() => openItem(item)} className="break-all text-left font-semibold text-slate-900 hover:text-mininter-700">
                                {item.type === "dir" ? "📁 " : "📄 "}{item.name}
                              </button>
                              <p className="mt-1 break-all text-xs text-slate-500">{item.path}</p>
                            </td>
                            <td className="px-5 py-4"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600">{ext}</span></td>
                            <td className="px-5 py-4 text-slate-600">{item.type === "dir" ? "-" : formatBytes(item.size)}</td>
                            <td className="px-5 py-4 text-slate-600">{preview}</td>
                            <td className="px-5 py-4">
                              {item.type === "file" ? (
                                <a
                                  href={apiUrl("/api/github/download", { path: item.path })}
                                  className="font-semibold text-mininter-700 hover:underline"
                                >
                                  Descargar
                                </a>
                              ) : (
                                <button onClick={() => setCurrentPath(item.path)} className="font-semibold text-mininter-700 hover:underline">
                                  Abrir
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <FilePreview item={selectedItem} />
          </div>
        </section>
      </div>
    </main>
  );
}
