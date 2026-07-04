import csv
import json
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path


ROOT_FOLDERS = [
    ("00_Gestion_Trabajo", "Administrar la entrega academica, el indice maestro, el glosario, roles, bitacora y control general."),
    ("01_BMM_Motivacion", "Justificar la transformacion digital desde motivacion publica, BMM, drivers, objetivos y estrategias."),
    ("02_Architecture_Metamodel", "Registrar metodo ADM adaptado, metamodelo, taxonomia, convenciones ArchiMate y catalogo de vistas."),
    ("03_Architecture_Capability", "Describir capacidad de arquitectura, gobierno, roles, RACI, Architecture Board, principios y herramientas."),
    ("04_Architecture_Landscape", "Contener arquitecturas baseline, target y transicion para negocio, datos, aplicaciones y tecnologia."),
    ("05_Standards_Information_Base", "Definir estandares de negocio, datos, aplicaciones, tecnologia, seguridad e interoperabilidad."),
    ("06_Reference_Library", "Guardar plantillas, patrones, modelos de referencia, guias, checklists y referencias normativas."),
    ("07_Governance_Log", "Registrar decisiones, evaluaciones de conformidad, solicitudes de cambio, riesgos y evidencias de gobierno."),
    ("08_Requirements_Repository", "Gestionar requisitos de arquitectura, prioridad, estado, impacto, cambios y trazabilidad."),
    ("09_Roadmap_Migracion", "Planificar oportunidades, soluciones, work packages, roadmap, transiciones y migracion."),
    ("10_Informe_Ejecutivo", "Publicar informe ejecutivo final, anexos selectivos, referencias y trazabilidad hacia artefactos."),
    ("_system", "Datos tecnicos de soporte para la aplicacion: catalogo, busqueda y trazabilidad generada."),
]


COMPONENTS = [
    ("GT-IND-001", "Indice_Maestro_Repositorio.csv", "Indice", "Gestion", "Gobierno", "v1.0", "Borrador", "Equipo AE", "00_Gestion_Trabajo/Indice_Maestro_Repositorio.csv", "Lista todos los componentes, ruta, version, estado, responsable y relacion con informe."),
    ("GT-GLO-001", "Glosario_Arquitectura.md", "Documento", "Gestion", "Gobierno", "v1.0", "Borrador", "Equipo AE", "00_Gestion_Trabajo/Glosario_Arquitectura.md", "Glosario de terminos usados en el repositorio e informe."),
    ("GT-BIT-001", "Bitacora_Reuniones.md", "Evidencia", "Gestion", "Gobierno", "v1.0", "Borrador", "Equipo AE", "00_Gestion_Trabajo/Bitacora_Reuniones.md", "Registro de reuniones, acuerdos, pendientes y evidencias."),
    ("BMM-MOD-001", "Modelo_BMM_MININTER.md", "Modelo", "BMM", "Motivacion", "v0.1", "Borrador", "Arquitecto empresarial", "01_BMM_Motivacion/Modelo_BMM_MININTER.md", "Influenciadores, assessments, drivers, vision, mision, fines, objetivos, estrategias, tacticas, politicas y reglas."),
    ("BMM-PRO-001", "Mapa_Problema_Publico.md", "Documento", "BMM", "Motivacion", "v0.1", "Borrador", "Arquitecto de negocio", "01_BMM_Motivacion/Mapa_Problema_Publico.md", "Causas, efectos, actores, restricciones y oportunidades de transformacion digital."),
    ("BMM-TRA-001", "Matriz_Trazabilidad_BMM.csv", "Matriz", "BMM", "Motivacion", "v0.1", "Borrador", "Equipo AE", "01_BMM_Motivacion/Matriz_Trazabilidad_BMM.csv", "Trazabilidad objetivo-estrategia-capacidad-requisito-KPI."),
    ("META-MET-001", "Metodo_ADM_Adaptado.md", "Documento", "Preliminar", "Metamodelo", "v0.1", "Borrador", "Arquitecto empresarial", "02_Architecture_Metamodel/Metodo_ADM_Adaptado.md", "ADM adaptado, entregables obligatorios, vistas, herramientas y criterios de trazabilidad."),
    ("META-TAX-001", "Taxonomia_Entregables.csv", "Catalogo", "Preliminar", "Metamodelo", "v0.1", "Borrador", "Equipo AE", "02_Architecture_Metamodel/Taxonomia_Entregables.csv", "Tipos de artefactos, entregables, matrices, diagramas, modelos y evidencias."),
    ("CAP-GOB-001", "Gobierno_AE.md", "Documento", "Preliminar", "Gobierno", "v0.1", "Borrador", "Arquitecto empresarial", "03_Architecture_Capability/Gobierno_AE.md", "Modelo organizacional, Architecture Board, RACI, proceso de gobierno y herramientas."),
    ("CAP-RACI-001", "Matriz_RACI_AE.csv", "Matriz", "Preliminar", "Gobierno", "v0.1", "Borrador", "Equipo AE", "03_Architecture_Capability/Matriz_RACI_AE.csv", "Roles y responsabilidades del equipo de arquitectura."),
    ("LAND-ADD-001", "Architecture_Definition_Document_v0.md", "Documento", "B/C/D", "Arquitectura", "v0.1", "Borrador", "Equipo AE", "04_Architecture_Landscape/Architecture_Definition_Document_v0.md", "Arquitecturas baseline, target, brechas, building blocks y decisiones por dominio."),
    ("B-CAP-001", "Catalogo_Capacidades_Negocio.csv", "Catalogo", "Fase B", "Negocio", "v0.1", "Borrador", "Arquitecto de negocio", "04_Architecture_Landscape/Catalogo_Capacidades_Negocio.csv", "Capacidades estrategicas, operativas y soporte con owner, madurez y trazabilidad."),
    ("B-PROC-001", "Procesos_Criticos_Seguridad.md", "Documento", "Fase B", "Negocio", "v0.1", "Borrador", "Arquitecto de negocio", "04_Architecture_Landscape/Procesos_Criticos_Seguridad.md", "Procesos As-Is y To-Be para seguridad ciudadana."),
    ("C-DATA-001", "Catalogo_Entidades_Datos.csv", "Catalogo", "Fase C", "Datos", "v0.1", "Borrador", "Arquitecto de datos", "04_Architecture_Landscape/Catalogo_Entidades_Datos.csv", "Entidades de datos, atributos, propietarios, calidad, seguridad y ciclo de vida."),
    ("C-APP-001", "Catalogo_Portafolio_Aplicaciones.csv", "Catalogo", "Fase C", "Aplicaciones", "v0.1", "Borrador", "Arquitecto de aplicaciones", "04_Architecture_Landscape/Catalogo_Portafolio_Aplicaciones.csv", "Aplicaciones, owner, criticidad, estado, tecnologia e interfaces."),
    ("D-TECH-001", "Catalogo_Portafolio_Tecnologia.csv", "Catalogo", "Fase D", "Tecnologia", "v0.1", "Borrador", "Arquitecto tecnologico", "04_Architecture_Landscape/Catalogo_Portafolio_Tecnologia.csv", "Componentes tecnologicos, ciclo de vida, ambientes, ubicaciones y estandares."),
    ("STD-CAT-001", "Catalogo_Estandares.csv", "Catalogo", "Transversal", "Estandares", "v0.1", "Borrador", "Arquitecto empresarial", "05_Standards_Information_Base/Catalogo_Estandares.csv", "Estandares regulatorios, organizacionales, seguridad, datos, aplicaciones y tecnologia."),
    ("REF-PLA-001", "Plantillas_ADM.md", "Referencia", "Transversal", "Referencia", "v0.1", "Borrador", "Equipo AE", "06_Reference_Library/Plantillas_ADM.md", "Plantillas, patrones y guias reutilizables para artefactos ADM."),
    ("GOV-DEC-001", "Decision_Log.csv", "Evidencia", "G/H", "Gobierno", "v0.1", "Borrador", "Architecture Board", "07_Governance_Log/Decision_Log.csv", "Registro de decisiones significativas, razones, impacto y estado."),
    ("GOV-CMP-001", "Compliance_Assessment_Checklist.csv", "Checklist", "Fase G", "Gobierno", "v0.1", "Borrador", "Architecture Board", "07_Governance_Log/Compliance_Assessment_Checklist.csv", "Evaluaciones de conformidad arquitectonica por proyecto."),
    ("REQ-REP-001", "Repositorio_Requisitos.csv", "Catalogo", "Requirements", "Requisitos", "v0.1", "Borrador", "Analista AE", "08_Requirements_Repository/Repositorio_Requisitos.csv", "Requisitos funcionales/no funcionales, prioridad, estado, fuente, fase e impacto."),
    ("REQ-TRA-001", "Matriz_Trazabilidad_Requisitos.csv", "Matriz", "Requirements", "Requisitos", "v0.1", "Borrador", "Analista AE", "08_Requirements_Repository/Matriz_Trazabilidad_Requisitos.csv", "Trazabilidad BMM-requisito-arquitectura-brecha-work package-KPI."),
    ("ROAD-WP-001", "Work_Packages.csv", "Catalogo", "Fase E/F", "Migracion", "v0.1", "Borrador", "Arquitecto empresarial", "09_Roadmap_Migracion/Work_Packages.csv", "Paquetes de trabajo, building blocks, actividades, dependencias, riesgos y valor."),
    ("ROAD-MIG-001", "Roadmap_Migracion.md", "Documento", "Fase E/F", "Migracion", "v0.1", "Borrador", "Arquitecto empresarial", "09_Roadmap_Migracion/Roadmap_Migracion.md", "Roadmap, arquitecturas de transicion, oleadas, dependencias y prioridades."),
    ("INF-EXE-001", "Informe_Ejecutivo.md", "Documento", "Informe", "Informe", "v0.1", "Borrador", "Equipo AE", "10_Informe_Ejecutivo/Informe_Ejecutivo.md", "Informe ejecutivo alimentado desde componentes trazables del repositorio."),
    ("INF-TRA-001", "Matriz_Trazabilidad_Informe.csv", "Matriz", "Informe", "Trazabilidad", "v0.1", "Borrador", "Equipo AE", "10_Informe_Ejecutivo/Matriz_Trazabilidad_Informe.csv", "Relacion entre secciones, figuras, tablas del informe y componentes fuente."),
]


def write_text(path: Path, content: str):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content.strip() + "\n", encoding="utf-8")


def write_csv(path: Path, headers, rows):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(headers)
        writer.writerows(rows)


def component_dict(row):
    cid, name, typ, phase, domain, version, status, owner, path, summary = row
    return {
        "id": cid,
        "name": name,
        "type": typ,
        "admPhase": phase,
        "domain": domain,
        "version": version,
        "status": status,
        "owner": owner,
        "source": "Trabajo final Arquitectura Empresarial MININTER",
        "relation": "Informe ejecutivo y trazabilidad ADM",
        "updatedAt": "2026-07-03",
        "path": path,
        "summary": summary,
    }


def readme_for_folder(folder: str, purpose: str, rows):
    lines = [
        f"# {folder}",
        "",
        purpose,
        "",
        "## Componentes iniciales",
        "",
    ]
    for row in rows:
        lines.append(f"- **{row[0]}** · `{row[1]}` · {row[9]}")
    lines.extend([
        "",
        "## Regla de versionado",
        "",
        "Cuando un archivo sea reemplazado, conservar la version anterior en:",
        "",
        "```text",
        "_Backups/{nombre_archivo_sin_extension}/",
        "```",
    ])
    return "\n".join(lines)


def create_markdown(path: Path, title: str, component_id: str, summary: str):
    write_text(path, f"""
# {title}

**ID:** {component_id}  
**Version:** v0.1  
**Estado:** Borrador  
**Responsable:** Equipo AE  
**Fecha:** 2026-07-03

## Proposito

{summary}

## Contenido esperado

- Contexto y alcance del componente.
- Relacion con BMM, ADM, requisitos, brechas, decisiones o informe ejecutivo.
- Evidencias o fuentes utilizadas.
- Lectura ejecutiva para revision del docente.

## Trazabilidad

Completar los codigos de requisitos, objetivos, brechas, work packages, KPIs o secciones del informe relacionadas.

## Control de cambios

| Version | Cambio | Responsable | Fecha |
|---|---|---|---|
| v0.1 | Estructura inicial del componente. | Equipo AE | 2026-07-03 |
""")


def populate(target: Path):
    if target.exists():
        shutil.rmtree(target)
    target.mkdir(parents=True)

    folder_purpose = dict(ROOT_FOLDERS)
    components = [component_dict(row) for row in COMPONENTS]
    by_folder = {}
    for row in COMPONENTS:
        folder = row[8].split("/")[0]
        by_folder.setdefault(folder, []).append(row)

    write_text(target / "README.md", """
# Repositorio Documental de Arquitectura Empresarial MININTER

Repositorio documental oficial para el trabajo final de Arquitectura Empresarial.

La aplicacion `mininter-arquitectura-app-new-version` se conecta a esta repo mediante GitHub API y utiliza:

- `_system/catalog/components.json` para el indice maestro de componentes.
- `_system/search/index.json` para el buscador por palabras.
- carpetas `_Backups/{archivo}/` para trazabilidad de versiones anteriores.

## Estructura requerida

```text
00_Gestion_Trabajo/
01_BMM_Motivacion/
02_Architecture_Metamodel/
03_Architecture_Capability/
04_Architecture_Landscape/
05_Standards_Information_Base/
06_Reference_Library/
07_Governance_Log/
08_Requirements_Repository/
09_Roadmap_Migracion/
10_Informe_Ejecutivo/
_system/
```
""")

    for folder, purpose in ROOT_FOLDERS:
        (target / folder).mkdir(parents=True, exist_ok=True)
        if folder != "_system":
            write_text(target / folder / "README.md", readme_for_folder(folder, purpose, by_folder.get(folder, [])))

    for row in COMPONENTS:
        cid, name, typ, phase, domain, version, status, owner, relpath, summary = row
        path = target / relpath
        if path.suffix.lower() == ".md":
            create_markdown(path, path.stem.replace("_", " "), cid, summary)
        elif path.suffix.lower() == ".csv":
            if "Indice_Maestro" in path.name:
                continue
            write_csv(
                path,
                ["ID", "Nombre", "Descripcion", "Fase_ADM", "Dominio", "Version", "Estado", "Responsable", "Relacion"],
                [[cid, path.stem.replace("_", " "), summary, phase, domain, version, status, owner, "Pendiente de completar"]],
            )

    master_rows = [
        [c["id"], c["name"], c["type"], c["admPhase"], c["domain"], c["version"], c["status"], c["owner"], c["path"], c["relation"]]
        for c in components
    ]
    write_csv(
        target / "00_Gestion_Trabajo" / "Indice_Maestro_Repositorio.csv",
        ["ID", "Nombre", "Tipo", "Fase_ADM", "Dominio", "Version", "Estado", "Responsable", "Ubicacion", "Relacion"],
        master_rows,
    )

    write_text(target / "00_Gestion_Trabajo" / "Glosario_Arquitectura.md", """
# Glosario de Arquitectura

| Termino | Definicion |
|---|---|
| BMM | Business Motivation Model usado para motivar la transformacion digital. |
| ADM | Architecture Development Method de TOGAF. |
| Building Block | Bloque reutilizable de arquitectura o solucion. |
| Brecha | Diferencia entre baseline y target que requiere accion. |
| Work Package | Paquete de trabajo para implementar cambios arquitectonicos. |
""")
    write_text(target / "00_Gestion_Trabajo" / "Bitacora_Reuniones.md", """
# Bitacora de Reuniones

| Fecha | Participantes | Tema | Acuerdos | Pendientes |
|---|---|---|---|---|
| 2026-07-03 | Equipo AE | Inicializacion del repositorio | Se crea estructura base y catalogo inicial. | Completar evidencias reales. |
""")

    write_csv(
        target / "01_BMM_Motivacion" / "Matriz_Trazabilidad_BMM.csv",
        ["Objetivo_BMM", "Estrategia", "Capacidad", "Requisito", "KPI", "Evidencia"],
        [["OBJ-SEG-001", "Fortalecer prevencion y respuesta", "Gestion integrada de incidentes", "REQ-SEG-001", "Tiempo de respuesta", "Pendiente"]],
    )
    write_csv(
        target / "02_Architecture_Metamodel" / "Taxonomia_Entregables.csv",
        ["Tipo", "Descripcion", "Campos_Minimos", "Ejemplo"],
        [["Catalogo", "Lista controlada de elementos arquitectonicos", "ID, nombre, descripcion, owner, estado, trazabilidad", "Catalogo de aplicaciones"]],
    )
    write_csv(
        target / "03_Architecture_Capability" / "Matriz_RACI_AE.csv",
        ["Actividad", "Responsable", "Aprobador", "Consultado", "Informado"],
        [["Gestionar repositorio AE", "Equipo AE", "Architecture Board", "Docente", "Stakeholders"]],
    )
    write_csv(
        target / "04_Architecture_Landscape" / "Catalogo_Capacidades_Negocio.csv",
        ["ID", "Capacidad", "Descripcion", "Owner", "Madurez_Actual", "Madurez_Objetivo", "Trazabilidad"],
        [["CAP-SEG-001", "Gestion integrada de incidentes", "Coordinar registro, priorizacion y atencion de incidentes", "Gerencia de Seguridad", "2", "4", "REQ-SEG-001"]],
    )
    write_csv(
        target / "04_Architecture_Landscape" / "Catalogo_Entidades_Datos.csv",
        ["ID", "Entidad", "Descripcion", "Owner", "Clasificacion", "Calidad", "Trazabilidad"],
        [["DAT-INC-001", "Incidente", "Evento de inseguridad reportado o detectado", "Oficina de Datos", "Sensible", "Pendiente", "REQ-DAT-001"]],
    )
    write_csv(
        target / "04_Architecture_Landscape" / "Catalogo_Portafolio_Aplicaciones.csv",
        ["ID", "Aplicacion", "Owner", "Criticidad", "Estado", "Tecnologia", "Interfaces"],
        [["APP-SEG-001", "Plataforma de alertas", "TI", "Alta", "Objetivo", "Web/API", "API incidentes"]],
    )
    write_csv(
        target / "04_Architecture_Landscape" / "Catalogo_Portafolio_Tecnologia.csv",
        ["ID", "Componente", "Tipo", "Estado", "Ciclo_Vida", "Ubicacion", "Relacion"],
        [["TEC-INT-001", "API Gateway", "Integracion", "Objetivo", "Vigente", "Nube", "APP-SEG-001"]],
    )
    write_csv(
        target / "05_Standards_Information_Base" / "Catalogo_Estandares.csv",
        ["ID", "Estandar", "Dominio", "Estado", "Aplicabilidad", "Fuente"],
        [["STD-API-001", "API REST segura", "Aplicaciones", "Propuesto", "Integraciones entre sistemas", "Buenas practicas"]],
    )
    write_csv(
        target / "07_Governance_Log" / "Decision_Log.csv",
        ["ID", "Decision", "Racional", "Impacto", "Estado", "Fecha", "Responsable"],
        [["DEC-001", "Separar repo documental y repo de aplicacion", "Evitar mezclar codigo con evidencias", "Alta", "Aprobado", "2026-07-03", "Equipo AE"]],
    )
    write_csv(
        target / "07_Governance_Log" / "Compliance_Assessment_Checklist.csv",
        ["ID", "Criterio", "Cumple", "Evidencia", "Observacion"],
        [["CMP-001", "Cada componente tiene metadatos minimos", "Parcial", "_system/catalog/components.json", "Completar responsables finales"]],
    )
    write_csv(
        target / "08_Requirements_Repository" / "Repositorio_Requisitos.csv",
        ["ID", "Requisito", "Tipo", "Prioridad", "Estado", "Fuente", "Fase_ADM", "Impacto"],
        [["REQ-SEG-001", "La arquitectura debe permitir registrar y consultar incidentes de seguridad ciudadana.", "Funcional", "Alta", "Borrador", "BMM", "B/C", "Procesos, datos y aplicaciones"]],
    )
    write_csv(
        target / "08_Requirements_Repository" / "Matriz_Trazabilidad_Requisitos.csv",
        ["Driver_BMM", "Requisito", "Artefacto", "Brecha", "Work_Package", "KPI"],
        [["DRV-SEG-001", "REQ-SEG-001", "LAND-ADD-001", "GAP-SEG-001", "WP-SEG-001", "Tiempo de respuesta"]],
    )
    write_csv(
        target / "09_Roadmap_Migracion" / "Work_Packages.csv",
        ["ID", "Nombre", "Descripcion", "Building_Blocks", "Dependencias", "Riesgo", "Valor"],
        [["WP-SEG-001", "Piloto de alertas integradas", "Implementar piloto de registro y atencion de incidentes", "APP-SEG-001; TEC-INT-001", "REQ-SEG-001", "Medio", "Alto"]],
    )
    write_csv(
        target / "10_Informe_Ejecutivo" / "Matriz_Trazabilidad_Informe.csv",
        ["Seccion_Informe", "Figura_Tabla", "Componente_Fuente", "Version", "Ruta"],
        [["Arquitectura objetivo", "Figura 1", "LAND-ADD-001", "v0.1", "04_Architecture_Landscape/Architecture_Definition_Document_v0.md"]],
    )

    system = target / "_system"
    (system / "catalog").mkdir(parents=True, exist_ok=True)
    (system / "search").mkdir(parents=True, exist_ok=True)
    (system / "traceability").mkdir(parents=True, exist_ok=True)

    (system / "catalog" / "components.json").write_text(json.dumps(components, ensure_ascii=False, indent=2), encoding="utf-8")
    search_docs = []
    for c in components:
        content_path = target / c["path"]
        text = ""
        if content_path.exists() and content_path.suffix.lower() in {".md", ".csv", ".json", ".txt"}:
            text = content_path.read_text(encoding="utf-8", errors="ignore")[:12000]
        search_docs.append({
            "id": c["id"],
            "name": c["name"],
            "path": c["path"],
            "type": c["type"],
            "admPhase": c["admPhase"],
            "domain": c["domain"],
            "version": c["version"],
            "status": c["status"],
            "text": f"{c['summary']}\n{text}",
            "snippets": [c["summary"]],
        })
    (system / "search" / "index.json").write_text(json.dumps({
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "documents": search_docs,
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    (system / "traceability" / "report-links.json").write_text(json.dumps({
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "links": [
            {
                "reportSection": "Arquitectura objetivo",
                "artifactId": "LAND-ADD-001",
                "path": "04_Architecture_Landscape/Architecture_Definition_Document_v0.md",
            }
        ],
    }, ensure_ascii=False, indent=2), encoding="utf-8")


def main():
    base = Path(__file__).resolve().parents[2]
    target = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else base / "document-repository-ready"
    populate(target)
    print(f"Repositorio documental poblado: {target}")


if __name__ == "__main__":
    main()
