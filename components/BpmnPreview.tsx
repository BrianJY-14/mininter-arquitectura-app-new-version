"use client";

import { useEffect, useRef, useState } from "react";
import { apiUrl } from "@/lib/api";

export default function BpmnPreview({ path, fileUrl }: { path: string; fileUrl?: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<any>(null);
  const [status, setStatus] = useState("Cargando BPMN...");

  useEffect(() => {
    let active = true;

    async function render() {
      try {
        setStatus("Leyendo archivo BPMN...");

        // Limpia el visor anterior si se cambia de archivo BPMN.
        if (viewerRef.current) {
          viewerRef.current.destroy();
          viewerRef.current = null;
        }

        if (containerRef.current) {
          containerRef.current.innerHTML = "";
        }

        const fileResponse = await fetch(fileUrl || apiUrl("/api/github/file", { path }), { cache: "no-store" });

        if (!fileResponse.ok) {
          throw new Error(await fileResponse.text());
        }

        const xml = await fileResponse.text();

        setStatus("Renderizando diagrama...");

        // NavigatedViewer permite mover el lienzo y hacer zoom con el mouse.
        const module = await import(
          "bpmn-js/dist/bpmn-navigated-viewer.production.min.js"
        );

        if (!active || !containerRef.current) return;

        const BpmnViewer = module.default ?? module;

        const viewer = new BpmnViewer({
          container: containerRef.current,
        });

        viewerRef.current = viewer;

        await viewer.importXML(xml);

        const canvas = viewer.get("canvas");

        // Recalcula el tamaño real del contenedor.
        canvas.resized();

        // Ajusta y centra el diagrama dentro del visor.
        canvas.zoom("fit-viewport", "auto");

        // Evita que algunos diagramas queden demasiado pequeños.
        const currentZoom = canvas.zoom();

        if (typeof currentZoom === "number" && currentZoom < 0.75) {
          canvas.zoom(0.85, "auto");
        }

        window.requestAnimationFrame(() => {
          if (!active || !viewerRef.current) return;

          const updatedCanvas = viewerRef.current.get("canvas");
          updatedCanvas.resized();
          updatedCanvas.zoom("fit-viewport", "auto");

          const zoom = updatedCanvas.zoom();

          if (typeof zoom === "number" && zoom < 0.75) {
            updatedCanvas.zoom(0.85, "auto");
          }
        });

        setStatus("");
      } catch (error) {
        setStatus(
          error instanceof Error
            ? error.message
            : "No se pudo renderizar el BPMN."
        );
      }
    }

    render();

    return () => {
      active = false;

      if (viewerRef.current) {
        viewerRef.current.destroy();
        viewerRef.current = null;
      }
    };
  }, [fileUrl, path]);

  // Funciones de los botones de zoom
  function ajustar() {
    const viewer = viewerRef.current;
    if (viewer) viewer.get("canvas").zoom("fit-viewport");
  }

  function acercar() {
    const viewer = viewerRef.current;
    if (!viewer) return;
    const canvas = viewer.get("canvas");
    canvas.zoom(canvas.zoom() * 1.2);
  }

  function alejar() {
    const viewer = viewerRef.current;
    if (!viewer) return;
    const canvas = viewer.get("canvas");
    canvas.zoom(canvas.zoom() / 1.2);
  }

  function pantallaCompleta() {
    const contenedor = containerRef.current?.parentElement;
    if (!contenedor) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      contenedor.requestFullscreen();
    }
  }

  return (
    <div className="relative h-[650px] min-h-[650px] w-full overflow-hidden rounded-xl border border-slate-200 bg-white">
      {status ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-white px-6 text-center text-sm text-slate-500">
          {status}
        </div>
      ) : null}

      {/* Botones de zoom, solo cuando el diagrama ya cargo */}
      {!status ? (
        <div className="absolute right-3 top-3 z-20 flex gap-2">
          <button
            onClick={acercar}
            className="rounded-md border border-slate-300 bg-white px-3 py-1 text-sm shadow-sm hover:bg-slate-50"
          >
            +
          </button>
          <button
            onClick={alejar}
            className="rounded-md border border-slate-300 bg-white px-3 py-1 text-sm shadow-sm hover:bg-slate-50"
          >
            −
          </button>
          <button
            onClick={ajustar}
            className="rounded-md border border-slate-300 bg-white px-3 py-1 text-sm shadow-sm hover:bg-slate-50"
          >
            Ajustar
          </button>
          <button
            onClick={pantallaCompleta}
            className="rounded-md border border-slate-300 bg-white px-3 py-1 text-sm shadow-sm hover:bg-slate-50"
            title="Pantalla completa"
          >
            ⛶
          </button>
        </div>
      ) : null}

      <div
        ref={containerRef}
        className="bpmn-container h-full min-h-[650px] w-full"
      />
    </div>
  );
}
