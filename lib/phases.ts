export type RepositorySection = {
  id: string;
  title: string;
  shortTitle: string;
  path: string;
  description: string;
};

export const REPOSITORY_SECTIONS: RepositorySection[] = [
  {
    id: "gestion-trabajo",
    title: "00_Gestion_Trabajo",
    shortTitle: "00 Gestión",
    path: "00_Gestion_Trabajo",
    description: "Administración de la entrega: plan de trabajo, roles, bitácora, glosario, índice maestro y control general."
  },
  {
    id: "bmm-motivacion",
    title: "01_BMM_Motivacion",
    shortTitle: "01 BMM",
    path: "01_BMM_Motivacion",
    description: "Motivación pública: influenciadores, drivers, objetivos, estrategias, tácticas, políticas, reglas y trazabilidad BMM."
  },
  {
    id: "metamodel",
    title: "02_Architecture_Metamodel",
    shortTitle: "02 Metamodel",
    path: "02_Architecture_Metamodel",
    description: "Método ADM adaptado, metamodelo, taxonomía de entregables, convenciones ArchiMate y catálogo de vistas."
  },
  {
    id: "capability",
    title: "03_Architecture_Capability",
    shortTitle: "03 Capability",
    path: "03_Architecture_Capability",
    description: "Capacidad de arquitectura: modelo organizacional, roles, Architecture Board, RACI, gobierno, herramientas y principios."
  },
  {
    id: "landscape",
    title: "04_Architecture_Landscape",
    shortTitle: "04 Landscape",
    path: "04_Architecture_Landscape",
    description: "Arquitecturas base, objetivo y transición: dominios B/C/D, modelos, brechas, building blocks y vistas."
  },
  {
    id: "standards",
    title: "05_Standards_Information_Base",
    shortTitle: "05 Standards",
    path: "05_Standards_Information_Base",
    description: "Estándares de negocio, datos, aplicaciones, tecnología, seguridad, interoperabilidad y ciclo de vida."
  },
  {
    id: "reference",
    title: "06_Reference_Library",
    shortTitle: "06 Reference",
    path: "06_Reference_Library",
    description: "Plantillas, patrones, modelos de referencia, guías, checklists, vistas ArchiMate y documentos normativos."
  },
  {
    id: "governance",
    title: "07_Governance_Log",
    shortTitle: "07 Governance",
    path: "07_Governance_Log",
    description: "Decision log, evaluaciones de conformidad, change requests, calendario, riesgos, métricas y evidencias de gobierno."
  },
  {
    id: "requirements",
    title: "08_Requirements_Repository",
    shortTitle: "08 Requirements",
    path: "08_Requirements_Repository",
    description: "Requisitos de arquitectura, estados, prioridad, trazabilidad, impacto, cambios, conflictos y versionado."
  },
  {
    id: "roadmap",
    title: "09_Roadmap_Migracion",
    shortTitle: "09 Roadmap",
    path: "09_Roadmap_Migracion",
    description: "Oportunidades, soluciones, work packages, arquitecturas de transición, roadmap y plan de migración."
  },
  {
    id: "informe",
    title: "10_Informe_Ejecutivo",
    shortTitle: "10 Informe",
    path: "10_Informe_Ejecutivo",
    description: "Informe ejecutivo final, anexos, referencias, índice de figuras y matriz de trazabilidad usada."
  },
  {
    id: "system",
    title: "_system",
    shortTitle: "_system",
    path: "_system",
    description: "Datos técnicos de soporte para la app: catálogo de componentes, índice de búsqueda y trazabilidad generada."
  }
];
