import type { Metadata } from "next";
import "bpmn-js/dist/assets/diagram-js.css";
import "bpmn-js/dist/assets/bpmn-js.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Repositorio AE MININTER",
  description: "Repositorio y visualizador de artefactos de arquitectura empresarial MININTER basado en TOGAF ADM."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
