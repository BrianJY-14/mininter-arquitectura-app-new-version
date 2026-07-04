"use client";

import { useEffect, useMemo, useState } from "react";

type ArchimateNode = {
  id: string;
  name: string;
  type: string;
  x: number;
  y: number;
};

type ArchimateLink = {
  id: string;
  source: string;
  target: string;
  type: string;
};

function parseArchimate(xmlText: string) {
  const parser = new DOMParser();
  const xml = parser.parseFromString(xmlText, "text/xml");
  const parserError = xml.querySelector("parsererror");
  if (parserError) throw new Error("El archivo ArchiMate no contiene XML válido.");

  const rawNodes = Array.from(xml.querySelectorAll('model > folder:not([type="relations"],[type="diagrams"]) element'));
  const rawLinks = Array.from(xml.querySelectorAll('folder[type="relations"] element'));
  const radius = 250;
  const nodes: ArchimateNode[] = rawNodes.slice(0, 180).map((element, index) => {
    const angle = (index / Math.max(rawNodes.length, 1)) * Math.PI * 2;
    return {
      id: element.getAttribute("id") || `node-${index}`,
      name: element.getAttribute("name") || "Elemento sin nombre",
      type: (element.getAttribute("xsi:type") || "archimate:Element").replace("archimate:", ""),
      x: 360 + Math.cos(angle) * radius,
      y: 310 + Math.sin(angle) * radius
    };
  });

  const nodeIds = new Set(nodes.map((node) => node.id));
  const links: ArchimateLink[] = rawLinks
    .map((element, index) => ({
      id: element.getAttribute("id") || `link-${index}`,
      source: element.getAttribute("source") || "",
      target: element.getAttribute("target") || "",
      type: (element.getAttribute("xsi:type") || "archimate:Relationship").replace("archimate:", "").replace("Relationship", "")
    }))
    .filter((link) => nodeIds.has(link.source) && nodeIds.has(link.target))
    .slice(0, 260);

  return { nodes, links, totalNodes: rawNodes.length, totalLinks: rawLinks.length };
}

export default function ArchimatePreview({ fileUrl }: { fileUrl: string }) {
  const [xmlText, setXmlText] = useState("");
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setError("");
    setXmlText("");

    fetch(fileUrl, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(await response.text());
        return response.text();
      })
      .then((content) => {
        if (active) setXmlText(content);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "No se pudo leer el modelo ArchiMate.");
      });

    return () => {
      active = false;
    };
  }, [fileUrl]);

  const graph = useMemo(() => {
    if (!xmlText) return null;
    try {
      return parseArchimate(xmlText);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo parsear el modelo ArchiMate.");
      return null;
    }
  }, [xmlText]);

  const selectedNode = graph?.nodes.find((node) => node.id === selectedId);

  if (error) {
    return <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>;
  }

  if (!graph) {
    return (
      <div className="flex min-h-[420px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-500">
        Cargando modelo ArchiMate...
      </div>
    );
  }

  const nodeMap = new Map(graph.nodes.map((node) => [node.id, node]));

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div>
          <p className="text-sm font-bold text-slate-900">Grafo ArchiMate</p>
          <p className="text-xs text-slate-500">
            {graph.totalNodes} elementos, {graph.totalLinks} relaciones. Vista preliminar client-side.
          </p>
        </div>
        {selectedNode ? (
          <div className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700">
            <span className="font-bold">{selectedNode.type}</span> · {selectedNode.name}
          </div>
        ) : null}
      </div>

      <div className="h-[620px] overflow-auto bg-slate-50">
        <svg viewBox="0 0 720 620" className="h-full min-h-[620px] w-full min-w-[900px]">
          <defs>
            <marker id="archimate-arrow" markerHeight="7" markerWidth="7" orient="auto" refX="7" refY="3.5">
              <path d="M0,0 L7,3.5 L0,7 Z" fill="#64748b" />
            </marker>
          </defs>
          {graph.links.map((link) => {
            const source = nodeMap.get(link.source);
            const target = nodeMap.get(link.target);
            if (!source || !target) return null;
            return (
              <line
                key={link.id}
                x1={source.x}
                y1={source.y}
                x2={target.x}
                y2={target.y}
                stroke="#94a3b8"
                strokeWidth="1"
                markerEnd="url(#archimate-arrow)"
              />
            );
          })}
          {graph.nodes.map((node) => {
            const active = selectedId === node.id;
            return (
              <g key={node.id} onClick={() => setSelectedId(node.id)} className="cursor-pointer">
                <circle cx={node.x} cy={node.y} r={active ? 24 : 19} fill={active ? "#11315c" : "#f8fafc"} stroke={active ? "#11315c" : "#475569"} strokeWidth="2" />
                <text x={node.x} y={node.y + 38} textAnchor="middle" className="select-none fill-slate-700 text-[10px] font-semibold">
                  {node.name.length > 24 ? `${node.name.slice(0, 24)}...` : node.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
