# Plataforma de Repositorio de Arquitectura Empresarial MININTER

Aplicación web para revisar, buscar, previsualizar y versionar artefactos del repositorio documental de Arquitectura Empresarial del MININTER.

La solución está pensada para dos repositorios:

```text
mininter-arquitectura-app-new-version
= código Next.js desplegable en Vercel

mininter-arquitectura-empresarial-new-version
= repositorio documental oficial conectado por GitHub API
```

## Qué hace

- Lista carpetas y archivos de un repositorio GitHub privado.
- Permite subir artefactos a GitHub desde la app.
- Crea backup automático antes de sobrescribir un archivo existente.
- Conserva el archivo original sin modificarlo.
- Permite descargar el original.
- Muestra línea de versiones usando `_Backups` por archivo y el historial de GitHub.
- Busca palabras dentro del índice documental `_system/search/index.json`.
- Lee el catálogo maestro `_system/catalog/components.json`.
- Previsualiza PDF en navegador.
- Previsualiza BPMN con `bpmn-js` cuando el archivo es BPMN 2.0 válido.
- Previsualiza modelos `.archimate` como grafo SVG client-side.
- Previsualiza imágenes y archivos de texto.
- Para `.oom`, `.bpm`, `.pptx`, `.docx` y otros formatos no compatibles, muestra descarga del original.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- GitHub REST API
- bpmn-js

## Preparación

1. Instala Node.js 20 o superior.
2. Entra a la carpeta del proyecto.
3. Instala dependencias:

```bash
npm install
```

4. Copia `.env.example` como `.env.local`:

```bash
cp .env.example .env.local
```

5. Completa tus variables:

```env
GITHUB_TOKEN=tu_token_privado
GITHUB_OWNER=BrianJY-14
GITHUB_REPO=mininter-arquitectura-empresarial-new-version
GITHUB_BRANCH=main
```

## Token de GitHub

Usa un token con permisos de lectura y escritura sobre el repositorio privado. No pegues el token en el frontend, Figma ni capturas. Solo debe estar en `.env.local` o en las variables de entorno de Vercel.

## Ejecutar localmente

```bash
npm run dev
```

Luego abre:

```text
http://localhost:3000
```

## Despliegue rápido en Vercel

Para archivos grandes, Vercel debe funcionar como frontend. Las subidas y descargas pesadas deben ir al backend de Render para evitar el limite de payload de Vercel Functions.

1. Despliega primero el backend en Render desde este mismo repo usando `backend` como Root Directory.
2. En Render configura:
   - Build Command: `npm install`
   - Start Command: `npm start`
   - `GITHUB_TOKEN`
   - `GITHUB_OWNER=BrianJY-14`
   - `GITHUB_REPO=mininter-arquitectura-empresarial-new-version`
   - `GITHUB_BRANCH=main`
   - `MAX_UPLOAD_MB=95`
   - `CORS_ORIGIN=https://tu-frontend.vercel.app`
3. Entra a Vercel e importa este repo para el frontend.
4. En Vercel configura:
   - `NEXT_PUBLIC_API_BASE_URL=https://tu-backend.onrender.com`
5. Deploy.

En local, si `NEXT_PUBLIC_API_BASE_URL` queda vacio, la app usa las API routes internas de Next.js.

## Backend Render

La carpeta `backend/` contiene un servicio Express compatible con Render. Expone los mismos endpoints que la app consume:

```text
GET  /health
GET  /api/github/list
GET  /api/github/catalog
GET  /api/github/search
GET  /api/github/history
GET  /api/github/file
GET  /api/github/download
POST /api/github/upload
```

Las descargas se sirven por streaming desde GitHub hacia el navegador. Las subidas aceptan `multipart/form-data` y luego actualizan el repositorio documental en GitHub.

## Estructura esperada del repositorio documental

```text
mininter-arquitectura-empresarial-new-version/
├── 00_Gestion_Trabajo/
├── 01_BMM_Motivacion/
├── 02_Architecture_Metamodel/
├── 03_Architecture_Capability/
├── 04_Architecture_Landscape/
├── 05_Standards_Information_Base/
├── 06_Reference_Library/
├── 07_Governance_Log/
├── 08_Requirements_Repository/
├── 09_Roadmap_Migracion/
├── 10_Informe_Ejecutivo/
└── _system/
    ├── catalog/components.json
    └── search/index.json
```

Hay una plantilla lista en:

```text
document-repository-template/
```

Para iniciar la repo documental, copia el contenido de esa carpeta a un nuevo repositorio GitHub.

## Backups por archivo

Cuando la app sobrescribe un archivo existente, guarda antes una copia en:

```text
{carpeta_del_archivo}/_Backups/{nombre_sin_extension}/
```

Ejemplo:

```text
04_Architecture_Landscape/
  B3_Architecture_Roadmap_v0_MININTER.docx
  _Backups/
    B3_Architecture_Roadmap_v0_MININTER/
      B3_Architecture_Roadmap_v0_MININTER_20260703-073706_pre-trazabilidad.docx
```

## Generar buscador documental

Después de agregar o modificar documentos en la repo documental, ejecuta:

```bash
python tools/document-repo/build_search_index.py RUTA_DE_LA_REPO_DOCUMENTAL
```

Ese script genera:

```text
_system/search/index.json
```

Luego se commitea ese archivo en la repo documental para que la app lo lea desde Vercel.

## Nota práctica

Este MVP está diseñado para entregas universitarias y archivos moderados. GitHub no es un gestor documental para archivos muy grandes; si los PPTX/PDF son pesados, conviene comprimirlos o usar una versión PDF ligera para revisión.
