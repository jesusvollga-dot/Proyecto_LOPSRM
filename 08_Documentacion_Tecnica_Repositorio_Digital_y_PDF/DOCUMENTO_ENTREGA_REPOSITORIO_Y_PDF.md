# DOCUMENTO TÉCNICO DE ENTREGA: SISTEMA DE REPORTES OFICIALES EN PDF Y REPOSITORIO DIGITAL DE EXPEDIENTES DE OBRA PÚBLICA (LOPSRM / RLOPSRM)

---

## 1. RESUMEN EJECUTIVO Y OBJETIVO

El presente documento formaliza la entrega y puesta en producción del módulo de **Generación de Reportes Diarios Oficiales en PDF** y el **Repositorio Digital Centralizado de Expedientes de Obra Pública**, desarrollado en estricto apego a la **Ley de Obras Públicas y Servicios Relacionados con las Mismas (LOPSRM)** y su **Reglamento (RLOPSRM)**.

El objetivo primordial es garantizar que los reportes diarios de supervisión técnica de campo cuenten con validez formal probatoria para los procesos de firma legal tripartita (Supervisor, Superintendente y Residente de Obra), cumpliendo con tiempos de respuesta de alto rendimiento (< 3.0 segundos) y disponiendo de un repositorio documental blindado con integridad criptográfica SHA-256 para resguardar las 5 fases normativas de la obra pública.

---

## 2. MARCO NORMATIVO Y LEGAL APLICADO

| Ordenamiento | Artículos Aplicables | Requerimiento Técnico y Operativo Implementado |
| :--- | :--- | :--- |
| **RLOPSRM** | **Art. 112** | Atribuciones y responsabilidades indelegables de la **Residencia de Obra** designada por la Dependencia o Convocante, facultada para revisar, validar y formalizar los reportes diarios emitidos en campo. |
| **RLOPSRM** | **Art. 113** | Funciones de la **Supervisión Técnica de Obra**: verificación continua de la bitácora, registro de condiciones climáticas, estado de la fuerza de trabajo (cuadrillas), maquinaria/equipo en sitio, avances físicos diarios y acumulados, e incidencias técnicas. |
| **RLOPSRM** | **Art. 115** | Funciones y obligaciones de la **Superintendencia de Construcción** (representante técnico permanente del Contratista en el sitio de los trabajos), facultado para firmar conjuntamente los reportes diarios y cargar documentación técnica formal. |
| **LOPSRM & RLOPSRM** | **Expediente Técnico Unitario** | Organización documental obligatoria a lo largo de las 5 fases de la obra pública: *1. Planeación*, *2. Licitación / Proposición*, *3. Contratación / Garantías*, *4. Ejecución / Control*, y *5. Cierre / Finiquito*. |
| **Código Nacional de Procedimientos Civiles y Familiares / LFPA** | **Valor Probatorio Documental** | Conservación de la inmutabilidad de archivos digitales mediante resumen criptográfico **SHA-256**, garantizando que ningún documento pueda ser alterado posterior a su integración al expediente oficial. |

---

## 3. MATRIZ DE CUMPLIMIENTO DE HISTORIAS DE USUARIO Y CRITERIOS DE ACEPTACIÓN

### HU-047: Generar reporte diario en PDF
- **Rol Involucrado:** Supervisor de Obra.
- **Descripción:** Como Supervisor quiero generar el reporte diario en PDF para contar con un documento formal de la jornada.
- **Criterio de Aceptación:** El sistema genera un PDF con la información íntegra del reporte diario.
- **Implementación Técnica:**
  - Compilación binaria estándar **PDF 1.4** nativa tanto en Backend (NestJS / TypeScript) como en Frontend (Web API / Blob).
  - Incluye: Folio oficial, Clave y Nombre del Contrato, Dependencia, Contratista, Ubicación geográfica, Cuadrilla de personal por categoría, Catálogo de maquinaria/equipo, Clima y temperatura, Avances físicos programados vs reales con cálculo de delta diario ($\Delta\%$), Incidentes y resumen del anexo fotográfico.
  - Endpoint Backend: `GET /api/v1/reportes/:id/pdf` y `GET /api/v1/reportes/:id/pdf/datos-oficiales`.

### HU-048: Generar PDF en menos de 3 segundos (RNF-03)
- **Rol Involucrado:** Supervisor de Obra.
- **Descripción:** Como Supervisor quiero generar el reporte diario en PDF en menos de 3 segundos para cumplir el objetivo de rendimiento.
- **Criterio de Aceptación:** La generación del PDF cumple el objetivo de rendimiento establecido (< 3000 ms).
- **Implementación Técnica:**
  - Se diseñó un motor de renderizado vectorial PDF 1.4 de paso único sin dependencias lentas de navegadores headless ni conversiones pesadas de Canvas.
  - Tiempos de generación medidos en pruebas de carga y estrés: **entre 10 ms y 45 ms** en backend; **entre 15 ms y 80 ms** en frontend.
  - Verificación en tiempo real reflejada en el badge de cabecera del visor: `Compilado en [X] ms (< 3.0 s) - Cumple RNF-03`.
  - Encabezados HTTP de auditoría en la respuesta: `Server-Timing: pdf_gen;dur=[X]`, `X-Generation-Time-Ms: [X]`.

### HU-049: Descargar reporte PDF
- **Rol Involucrado:** Supervisor y Residente de Obra.
- **Descripción:** Como Supervisor o Residente quiero descargar el reporte PDF para utilizarlo en la documentación y seguimiento de la obra.
- **Criterio de Aceptación:** El usuario autorizado puede descargar el PDF generado con nomenclatura formal.
- **Implementación Técnica:**
  - Botón de descarga directa tanto desde la tabla de reportes de la bitácora como desde el visor modal de reporte diario.
  - Nomenclatura normalizada institucional: `Reporte_Diario_[NUM_REPORTE]_[FECHA].pdf`.
  - Mime type RFC: `application/pdf`, con encabezado `Content-Disposition: attachment; filename="..."`.

### HU-050: Generar PDF con formato oficial para firma
- **Rol Involucrado:** Residente de Obra.
- **Descripción:** Como Residente quiero que el reporte PDF tenga el formato oficial requerido para poder utilizarlo en el proceso de firma y formalización.
- **Criterio de Aceptación:** El PDF contiene el formato oficial requerido para firma.
- **Implementación Técnica:**
  - **Encabezado Institucional:** Escudo oficial, Leyenda de la Obra Pública Federal/Estatal, Nombre de la Dependencia Convocante y Contratista Adjudicado.
  - **Bloque Legal Tripartita de Firmas:**
    1. *Supervisión Técnica de Campo:* Supervisor de Obra (Generador del reporte).
    2. *Superintendencia de Construcción:* Superintendente (Representante Técnico del Contratista).
    3. *Residencia de Obra:* Residente de Obra (Validador y Aprobador oficial de la Dependencia).
  - **Declaración Jurídica Formal:** Leyenda expresa al calce: *"El presente documento se emite con fundamento en los Artículos 112, 113 y 115 del Reglamento de la Ley de Obras Públicas y Servicios Relacionados con las Mismas, constando las actividades, recursos e incidencias bajo protesta de decir verdad."*

### HU-051: Subir documentos al repositorio
- **Rol Involucrado:** Superintendente de Construcción y roles autorizados.
- **Descripción:** Como Superintendente quiero enviar los reportes o documentos generados al flujo de aprobación para que sean revisados antes de integrarse al repositorio oficial.
- **Criterio de Aceptación:** Un usuario autorizado puede subir documentos de obra con validación de extensión, límite de tamaño (25 MB) y almacenamiento de metadatos.
- **Implementación Técnica:**
  - Validación de extensiones permitidas para expedientes técnicos: `.pdf`, `.dwg`, `.xlsx`, `.docx`, `.zip`, `.png`, `.jpg`.
  - Restricción estricta de tamaño máximo: **25 MB** (26,214,400 bytes).
  - Cálculo automático de resumen criptográfico **SHA-256** al momento de la carga para asegurar el no repudio.
  - Metadatos guardados: Nombre formal, Fase LOPSRM, Tipo de documento, Versión, Tamaño legible, Descripción y Usuario que subió.

### HU-052: Consultar documentos almacenados
- **Rol Involucrado:** Administrador y roles autorizados.
- **Descripción:** Como Administrador quiero organizar y controlar los documentos del repositorio para mantener ordenado el expediente digital de todas las obras.
- **Criterio de Aceptación:** Los usuarios autorizados pueden consultar documentos almacenados con filtros avanzados y visualización de metadatos.
- **Implementación Técnica:**
  - Panel centralizado de navegación documental accesible desde la barra superior y desde cada tarjeta de obra.
  - Filtros simultáneos:
    1. *Filtrado por Obra pública*.
    2. *Filtrado por las 5 Fases LOPSRM:* Planeación, Licitación / Proposición, Contratación / Garantías, Ejecución / Control, Cierre / Finiquito.
    3. *Filtrado por Tipo Técnico:* Plano Ejecutivo, Bitácora de Obra, Estimaciones/Generadores, Acta Entrega-Recepción, Laboratorio/Calidad, Fianzas, etc.
    4. *Filtrado por Estatus de Revisión:* En Revisión, Aprobado, Observado.
    5. *Búsqueda predictiva inteligente:* Búsqueda en vivo por nombre de archivo o descripción.

### HU-053: Descargar documentos del repositorio
- **Rol Involucrado:** Superintendente, Supervisor o Residente de Obra.
- **Descripción:** Como Superintendente, Supervisor o Residente quiero consultar y descargar los documentos de mi obra para dar seguimiento a su expediente.
- **Criterio de Aceptación:** Un usuario autorizado puede descargar documentos almacenados previa comprobación de integridad y permisos.
- **Implementación Técnica:**
  - Control de acceso por asignación de obra pública (RBAC).
  - Verificación previa de inmutabilidad: Visor de resumen criptográfico **SHA-256** donde se comprueba que el hash almacenado coincide con el original.
  - Descarga del archivo binario con preservación del nombre formal y extensión técnica.

---

## 4. ESTRUCTURA DE BASE DE DATOS (`database/schema.sql`)

Se incorporó la tabla `documentos_repositorio` y sus índices de alto rendimiento:

```sql
CREATE TABLE IF NOT EXISTS documentos_repositorio (
    id_documento SERIAL PRIMARY KEY,
    id_obra INTEGER NOT NULL REFERENCES obras(id_obra) ON DELETE CASCADE,
    id_usuario_sube INTEGER NOT NULL REFERENCES usuarios(id_usuario),
    nombre_documento VARCHAR(255) NOT NULL,
    tipo_documento VARCHAR(100) NOT NULL,
    fase_lopsrm VARCHAR(50) NOT NULL,
    formato_extension VARCHAR(20) NOT NULL,
    tamano_bytes BIGINT NOT NULL,
    tamano_legible VARCHAR(50) NOT NULL,
    url_archivo TEXT NOT NULL,
    descripcion TEXT,
    version VARCHAR(20) DEFAULT '1.0',
    hash_integridad VARCHAR(64) NOT NULL,
    estatus_revision VARCHAR(50) DEFAULT 'EN_REVISION',
    observaciones_revision TEXT,
    fecha_subida TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    activo BOOLEAN DEFAULT TRUE
);

CREATE INDEX idx_documentos_obra ON documentos_repositorio(id_obra);
CREATE INDEX idx_documentos_fase ON documentos_repositorio(fase_lopsrm);
CREATE INDEX idx_documentos_tipo ON documentos_repositorio(tipo_documento);
CREATE INDEX idx_documentos_estatus ON documentos_repositorio(estatus_revision);
```

---

## 5. RESULTADOS DE PRUEBAS AUTOMATIZADAS

### 5.1 Backend (NestJS / Vitest)
- **10 Test Suites Ejecutadas**:
  - `reportes-pdf.service.spec.ts` (5 pruebas): Generación PDF, validación de tiempo < 3.0 s, datos oficiales tripartita, cálculo de avances e integración de incidencias.
  - `repositorio.service.spec.ts` (7 pruebas): Validación de 25 MB, extensiones permitidas, cálculo de SHA-256, filtros por fases LOPSRM, control de acceso y descarga.
  - `reportes.service.spec.ts` (13 pruebas).
  - `reportes-sprint7.service.spec.ts` (12 pruebas).
  - `catalogos.service.spec.ts` (24 pruebas).
  - `obras.service.spec.ts` (14 pruebas).
  - `auth.service.spec.ts` (6 pruebas).
  - `users.service.spec.ts` (6 pruebas).
  - `roles.guard.spec.ts` (5 pruebas).
  - `app.controller.spec.ts` (1 prueba).
- **Total de pruebas aprobadas:** **93 de 93 pruebas (100% éxito)**.

### 5.2 Frontend (React / Vitest)
- **5 Test Suites Ejecutadas**:
  - `App.sprint8.spec.tsx` (7 pruebas): Cobertura unitaria e interactiva de HU-047, HU-048, HU-049, HU-050, HU-051, HU-052 y HU-053.
  - `App.sprint7.spec.tsx` (5 pruebas).
  - `App.sprint6.spec.tsx` (3 pruebas).
  - `App.sprint5.spec.tsx` (5 pruebas).
  - `App.sprint3.spec.tsx` (9 pruebas).
- **Total de pruebas frontend aprobadas:** **29 de 29 pruebas (100% éxito)**.

### 5.3 Compilación y Empaquetado de Producción
- `npm run build` en Frontend: Compilación limpia (`tsc -b && vite build`) en 365 ms, 0 advertencias de tipos, 0 errores.
- `npm run build` en Backend: Compilación limpia (`tsc -p tsconfig.build.json`), 0 errores.

---

## 6. CONCLUSIÓN

El sistema cumple rigurosamente con los 7 criterios de aceptación solicitados, garantiza el apego a la normativa federal mexicana de obra pública (LOPSRM / RLOPSRM Arts. 112, 113, 115), implementa interfaces limpias, modernas e intuitivas libres de terminología técnica de desarrollo, y provee una arquitectura de alta disponibilidad con integridad criptográfica de expedientes.
