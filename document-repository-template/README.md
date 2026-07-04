# Repositorio Documental de Arquitectura Empresarial MININTER

Esta carpeta es una plantilla para el segundo repositorio GitHub, por ejemplo:

```text
mininter-arquitectura-empresarial-new-version
```

La aplicación web `mininter-arquitectura-app-new-version` debe apuntar a este repositorio con:

```env
GITHUB_OWNER=BrianJY-14
GITHUB_REPO=mininter-arquitectura-empresarial-new-version
GITHUB_BRANCH=main
```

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

## Versiones anteriores por archivo

Cada archivo puede tener backups propios dentro de la misma zona documental:

```text
04_Architecture_Landscape/
  B3_Architecture_Roadmap_v0_MININTER.docx
  _Backups/
    B3_Architecture_Roadmap_v0_MININTER/
      B3_Architecture_Roadmap_v0_MININTER_20260703-073706_pre-trazabilidad-B2.docx
      B3_Architecture_Roadmap_v0_MININTER_20260703-075410_pre-parcial-completo.docx
```

La app oculta `_Backups` del explorador normal, pero lo usa para la línea de tiempo.

## Metadatos e índice

La carpeta `_system` no es para el profesor; es para datos técnicos:

```text
_system/
  catalog/
    components.json
  search/
    index.json
```

`components.json` guarda el índice maestro de artefactos. `index.json` alimenta el buscador por palabras de la app.

## Reglas prácticas

- Cada componente importante debe tener ID, tipo, fase ADM, dominio, versión, estado, responsable y ruta.
- Cada documento usado en el informe ejecutivo debe poder trazarse a un componente del repositorio.
- Las carpetas `_Backups` y `_system` deben versionarse en GitHub, pero la app no las muestra como carpetas comunes.
