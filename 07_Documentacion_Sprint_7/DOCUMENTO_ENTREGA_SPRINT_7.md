# Sistema de Control, Seguimiento y Fiscalización de Obra Pública (LOPSRM / RLOPSRM)
## Documento de Entrega Formal y Especificación de Ingeniería — Sprint 7

* **Materia:** Análisis y Diseño de Sistemas
* **Metodología de Desarrollo:** SCRUM (Ciclo de 10 Sprints)
* **Sprint Actual Entregado:** Sprint 7 — Avance, Interferencias y Fotografías
* **Épica Asociada:** Avance, interferencias y fotografías
* **Historias de Usuario Cubiertas:** HU-041, HU-042, HU-043, HU-044, HU-045 y HU-046
* **Marco Legal de Referencia:** Ley de Obras Públicas y Servicios Relacionados con las Mismas (LOPSRM, Arts. 53, 54 y 66) y su Reglamento (RLOPSRM, Arts. 113, 114, 122, 123, 124, 125 y 126 — Control de Avance Físico, Residencia de Supervisión, Bitácora Electrónica y Memoria Gráfica)
* **Requerimientos Funcionales Cumplidos:**
  - **RF-13 Extendido:** Evidencia fotográfica estandarizada de campo con regla estricta de 6 fotografías y visor interactivo de galería pericial con zoom.
  - **RF-14 Extendido:** Regla no decreciente de avance físico acumulado ($Avance_t \ge Avance_{t-1}$), histórico cronológico con cálculo de delta diario ($\Delta\%$) y validación en tiempo real.
  - **RF-15:** Gestión de problemas, interferencias y suspensiones técnicas con registro de medidas de mitigación y trazabilidad de resolución.
* **Fecha de Emisión:** Noviembre 2026
* **Versión del Documento:** 1.0 (Entrega Formal Sprint 7)

---

## 📑 Índice de Contenidos

1. [Resumen Ejecutivo del Sprint 7](#1-resumen-ejecutivo-del-sprint-7)
2. [Matriz de Requerimientos e Historias de Usuario (Sprint 7)](#2-matriz-de-requerimientos-e-historias-de-usuario-sprint-7)
   - 2.1 Mapeo de Requerimientos y Criterios de Aceptación del Backlog
   - 2.2 Desglose de Tareas Técnicas por Historia de Usuario
3. [Marco Normativo LOPSRM / RLOPSRM y Reglas de Negocio Pericial](#3-marco-normativo-lopsrm--rlopsrm-y-reglas-de-negocio-pericial)
   - 3.1 Arts. 113 y 114 RLOPSRM: Facultades de la Residencia y Control de Interferencias
   - 3.2 Art. 125 RLOPSRM, Fracción V: Avance Físico Monotónico y Control de Tiempos
   - 3.3 Art. 126 RLOPSRM: Memoria Gráfica y Estandarización de Evidencia Fotográfica
4. [Arquitectura de Base de Datos y Modelado Pericial](#4-arquitectura-de-base-de-datos-y-modelado-pericial)
   - 4.1 Tablas `fotos_reporte` e `incidencias_reporte`
   - 4.2 Índices Periciales de Desempeño
   - 4.3 Diagrama Entidad-Relación de Bitácora y Supervisión
5. [Fichas Técnicas Detalladas de Historias de Usuario](#5-fichas-técnicas-detalladas-de-historias-de-usuario)
   - 5.1 HU-041: Registrar problemas o interferencias (Supervisor)
   - 5.2 HU-042: Registrar porcentaje de avance físico (Supervisor)
   - 5.3 HU-043: Validar regla de avance establecida ($Avance_t \ge Avance_{t-1}$)
   - 5.4 HU-044: Adjuntar fotografías al reporte (Supervisor)
   - 5.5 HU-045: Exigir exactamente 6 fotografías (Supervisor)
   - 5.6 HU-046: Visualizar galería fotográfica (Supervisor, Residente, Administrador)
6. [Implementación de Software (Backend & Frontend)](#6-implementación-de-software-backend--frontend)
   - 6.1 Backend Modular (`ReportesModule`, NestJS 10 + TypeORM)
   - 6.2 Frontend SPA (`React 19` + `Vite` + `Tailwind CSS`)
   - 6.3 Endpoints REST y Contratos de Datos
7. [Estrategia y Evidencia de Pruebas Automatizadas](#7-estrategia-y-evidencia-de-pruebas-automatizadas)
   - 7.1 Pruebas Unitarias Backend (81/81 Pruebas Aprobadas — 100%)
   - 7.2 Pruebas de Interfaz de Usuario Frontend (22/22 Pruebas Aprobadas — 100%)
   - 7.3 Verificación de Compilación de Producción (Zero Build Errors)
8. [Conclusión y Transición al Sprint 8](#8-conclusión-y-transición-al-sprint-8)

---

## 1. Resumen Ejecutivo del Sprint 7

El **Sprint 7** consolida la precisión técnica y gráfica del seguimiento de obra: **el registro pericial de interferencias, el control matemático de avance físico acumulado y la estandarización de la memoria fotográfica de campo**.

En los proyectos de infraestructura regidos por la LOPSRM, los retrasos y reclamos de sobrecostos o ampliaciones de plazo se originan principalmente en controversias sobre interferencias no documentadas oportunamente (obstrucciones de predios, redes subterráneas no previstas, clima adverso prolongado, fallas de suministro) o por incongruencias entre los reportes de avance físico y las estimaciones cobradas. 

El Sprint 7 dota a la plataforma de:
1. **Detección y Documentación Temprana de Interferencias (HU-041):** Registro formal de problemáticas en campo con tipificación de gravedad, afectación en ruta crítica, plan de mitigación inmediato y seguimiento de estado (Abierta $\to$ En Proceso $\to$ Resuelta).
2. **Control Cronológico y Monotónico del Avance Físico (HU-042 y HU-043):** Garantía algorítmica de avance acumulado $0 \le Avance_{t-1} \le Avance_t \le 100\%$, imposibilitando decrecimientos anómalos o incongruencias con el historial de obra, y calculando los incrementos de avance diario ($\Delta\%$).
3. **Estandarización Rigurosa de Evidencia Fotográfica (HU-044 y HU-045):** Soporte de carga multimedia (JPG, PNG, WEBP) con numeración correlativa del 1 al 6, descripciones técnicas por encuadre y validación estricta de exactamente 6 fotografías por reporte para homogenizar las carpetas periciales de supervisión.
4. **Visor de Galería Fotográfica y Mesa de Inspección Digital (HU-046):** Componente interactivo tipo Lightbox con controles de zoom progresivo ($1\times$, $1.5\times$, $2\times$), navegación anterior/siguiente, tira de miniaturas inferior y consulta agrupada por fecha y número de reporte.

---

## 2. Matriz de Requerimientos e Historias de Usuario (Sprint 7)

### 2.1 Mapeo de Requerimientos y Criterios de Aceptación del Backlog

| ID | Nombre de Historia | Rol Involucrado | Descripción del Backlog | Tareas Sugeridas | Criterios de Aceptación |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **HU-041** | Registrar problemas o interferencias | Supervisor | Como Supervisor quiero registrar problemas e interferencias encontrados en la obra para dejar evidencia de las situaciones que afectan su ejecución. | Crear sección de incidencias; capturar descripción; guardar evidencia; consultar | El Supervisor puede registrar problemas o interferencias de la obra. |
| **HU-042** | Registrar porcentaje de avance físico | Supervisor | Como Supervisor quiero registrar el avance físico acumulado de la obra para llevar un control diario de su progreso. | Agregar porcentaje; validar rango; guardar; mostrar histórico | El avance físico se registra como porcentaje válido. |
| **HU-043** | Validar regla de avance establecida | Supervisor | Como Supervisor quiero que el sistema valide que el avance actual sea mayor o igual al avance del día anterior para evitar inconsistencias en el seguimiento físico. | Implementar regla $Avance_t \ge Avance_{t-1}$; validar antes de guardar; mostrar error; probar casos | El sistema rechaza un avance que no cumple la regla definida. |
| **HU-044** | Adjuntar fotografías al reporte | Supervisor | Como Supervisor quiero subir fotografías del avance físico de la obra para respaldar visualmente la información registrada en el reporte diario. | Crear carga de archivos; validar formato/tamaño; asociar al reporte; mostrar miniaturas | El Supervisor puede adjuntar fotografías válidas al reporte. |
| **HU-045** | Exigir exactamente 6 fotografías | Supervisor | Como Supervisor quiero que el sistema exija exactamente seis fotografías por reporte para estandarizar la evidencia de campo. | Contar fotografías; validar mínimo/máximo; bloquear guardado si no son 6; probar | El reporte solo puede guardarse cuando contiene exactamente 6 fotografías. |
| **HU-046** | Visualizar galería fotográfica | Supervisor, Residente | Como Supervisor o Residente quiero consultar la galería fotográfica de los reportes para verificar visualmente el avance de la obra. | Crear galería; mostrar seis fotografías; navegación/zoom; permisos | Los usuarios autorizados pueden visualizar las fotografías del reporte. |

---

## 3. Marco Normativo LOPSRM / RLOPSRM y Reglas de Negocio Pericial

### 3.1 Arts. 113 y 114 RLOPSRM: Facultades de la Residencia y Control de Interferencias
El Artículo 113 del RLOPSRM establece que la residencia de obra debe prever oportunamente cualquier interferencia física, legal o administrativa que impida el desarrollo de los trabajos conforme al programa convenido. Las incidencias registradas bajo la **HU-041** sustentan pericialmente:
- Suspensiones temporales parciales o totales (Art. 144 RLOPSRM).
- Convenios modificatorios de plazo por causas no imputables al contratista (Art. 59 LOPSRM).
- Deslinde de penas convencionales por atraso imputables a terceros o dependencias.

### 3.2 Art. 125 RLOPSRM, Fracción V: Avance Físico Monotónico y Control de Tiempos
El Artículo 125 Fracción V exige que la bitácora consigne los avances de obra, su congruencia con el programa convenido y las causas de los desfasamientos. La regla matemática implementada en **HU-042** y **HU-043**:
$$\text{Avance Físico Acumulado}_t \ge \text{Avance Físico Acumulado}_{t-1}$$
garantiza la consistencia pericial ante la Auditoría Superior de la Federación (ASF) y el Órgano Interno de Control (OIC), evitando inconsistencias en auditorías de gabinete.

### 3.3 Art. 126 RLOPSRM: Memoria Gráfica y Estandarización de Evidencia Fotográfica
El Artículo 126 estipula que la bitácora debe ser resguardada e integrada junto con la memoria documental y fotográfica. Para evitar vacíos probatorios o fotografías irrelevantes, la regla de negocio de **HU-045** exige un estándar de exactamente 6 fotografías por jornada:
1. Vista panorámica general del frente de trabajo.
2. Detalle de terracerías, cimentación o estructura.
3. Vista de cuadrilla y equipo activo.
4. Verificación de seguridad y EPP.
5. Detalle de ensaye de calidad o colado.
6. Vista final del área al término de la jornada.

---

## 4. Arquitectura de Base de Datos y Modelado Pericial

### 4.1 Tablas `fotos_reporte` e `incidencias_reporte`
```sql
-- Tablas integradas en database/schema.sql
CREATE TABLE IF NOT EXISTS fotos_reporte (
    id_foto SERIAL PRIMARY KEY,
    id_reporte INT NOT NULL REFERENCES reportes_diarios(id_reporte) ON DELETE CASCADE,
    url_foto VARCHAR(1000) NOT NULL,
    descripcion VARCHAR(255),
    numero_secuencia INT NOT NULL CHECK (numero_secuencia BETWEEN 1 AND 6),
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS incidencias_reporte (
    id_incidencia SERIAL PRIMARY KEY,
    id_reporte INT NOT NULL REFERENCES reportes_diarios(id_reporte) ON DELETE CASCADE,
    descripcion_problema TEXT NOT NULL,
    medida_mitigacion TEXT,
    estatus VARCHAR(20) DEFAULT 'ABIERTA' CHECK (estatus IN ('ABIERTA', 'EN_PROCESO', 'RESUELTA')),
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 4.2 Índices Periciales de Desempeño
Para optimizar las consultas periciales en obras con cientos de jornadas de bitácora y miles de fotografías:
```sql
CREATE INDEX IF NOT EXISTS idx_fotos_reporte ON fotos_reporte(id_reporte);
CREATE INDEX IF NOT EXISTS idx_incidencias_reporte ON incidencias_reporte(id_reporte);
CREATE INDEX IF NOT EXISTS idx_incidencias_estatus ON incidencias_reporte(estatus);
```

### 4.3 Diagrama Entidad-Relación de Bitácora y Supervisión

```mermaid
erDiagram
    OBRAS ||--o{ REPORTES_DIARIOS : "tiene bitácora de"
    USUARIOS ||--o{ REPORTES_DIARIOS : "supervisa y firma"
    REPORTES_DIARIOS ||--o{ FOTOS_REPORTE : "contiene exactamente 6 fotos (HU-044, HU-045)"
    REPORTES_DIARIOS ||--o{ INCIDENCIAS_REPORTE : "documenta interferencias (HU-041)"

    REPORTES_DIARIOS {
        int id_reporte PK
        int id_obra FK
        int id_supervisor FK
        date fecha_reporte
        numeric avance_fisico_acumulado "HU-042, HU-043 (>= previo)"
        text actividades_realizadas
        jsonb condiciones_climaticas
        jsonb seguridad_sitio
        jsonb cuadrillas_personal
        jsonb maquinaria_equipo
    }

    FOTOS_REPORTE {
        int id_foto PK
        int id_reporte FK
        string url_foto
        string descripcion
        int numero_secuencia "1 a 6"
        timestamp creado_en
    }

    INCIDENCIAS_REPORTE {
        int id_incidencia PK
        int id_reporte FK
        text descripcion_problema
        text medida_mitigacion
        string estatus "ABIERTA, EN_PROCESO, RESUELTA"
        timestamp creado_en
    }
```

---

## 5. Fichas Técnicas Detalladas de Historias de Usuario

### 5.1 HU-041: Registrar problemas o interferencias (Supervisor)
* **Objetivo:** Permitir al Supervisor reportar fallas, bloqueos, interferencias de instalaciones o problemas con terceros que impactan el programa de obra.
* **Componentes:**
  - Sección 8 en el formulario modal de Reporte Diario de Obra con campos de `Descripción del problema / interferencia`, `Medidas de mitigación o solución propuesta` y selector de `Estatus`.
  - Visualización en la ficha pericial de reporte y consola centralizada de incidencias por obra (`GET /reportes/obra/:idObra/incidencias`).
  - Acción de actualización expedita de estatus (`PATCH /reportes/incidencias/:id`).

### 5.2 HU-042: Registrar porcentaje de avance físico (Supervisor)
* **Objetivo:** Capturar el avance físico acumulado en el rango estricto $0\% \le \text{avance} \le 100\%$.
* **Componentes:**
  - Control numérico reactivo con indicador de porcentaje y barra visual de progreso.
  - Modal de consulta histórica de avance acumulado con tabla cronológica que calcula automáticamente el delta diario ($\Delta\%$) de incremento físico.

### 5.3 HU-043: Validar regla de avance establecida ($Avance_t \ge Avance_{t-1}$)
* **Objetivo:** Evitar inconsistencias de captura rechazando cualquier reporte cuyo avance físico sea menor que el del reporte previo registrado para la misma obra.
* **Componentes:**
  - **Validación Frontend:** Comparación instantánea contra el último avance de la obra seleccionada, emitiendo banner de alerta e impidiendo el envío.
  - **Validación Backend:** Verificación en `ReportesService.crearReporte` contra el último reporte emitido:
    $$\text{Si } Avance_{\text{nuevo}} < Avance_{\text{último}} \implies \text{BadRequestException("HU-043: Regla de avance violada...")}$$

### 5.4 HU-044: Adjuntar fotografías al reporte (Supervisor)
* **Objetivo:** Subir y asociar fotografías con descripción pericial y visualización de miniaturas.
* **Componentes:**
  - Entrada de archivos y URLs multimedia compatibles con formatos JPG, PNG y WEBP.
  - Asignación secuencial de número de fotografía (1 a 6) y campo de descripción pericial.

### 5.5 HU-045: Exigir exactamente 6 fotografías (Supervisor)
* **Objetivo:** Homogenizar la evidencia fotográfica de campo bajo la regla institucional de 6 tomas por jornada.
* **Componentes:**
  - Contador reactivo `X / 6 Fotografías` en tiempo real con código de colores (rojo cuando $X \neq 6$, verde cuando $X = 6$).
  - Switch de activación de exigencia normativa y botón de plantilla rápida de 6 fotografías de prueba.
  - Bloqueo de envío en frontend y excepción `BadRequestException` en backend si el reporte no contiene exactamente 6 fotografías cuando la regla está activa.

### 5.6 HU-046: Visualizar galería fotográfica (Supervisor, Residente, Administrador)
* **Objetivo:** Permitir a los peritos y residentes inspeccionar a detalle la memoria fotográfica de obra.
* **Componentes:**
  - Visor interactivo modal (Lightbox) con soporte de zoom progresivo ($1\times$, $1.5\times$, $2\times$).
  - Botones de navegación Anterior / Siguiente, atajos de teclado y carrusel de miniaturas inferior.
  - Despliegue de metadatos de obra, fecha de reporte y descripción de cada captura.

---

## 6. Implementación de Software (Backend & Frontend)

### 6.1 Backend Modular (`ReportesModule`, NestJS 10 + TypeORM)
- **Controlador:** [reportes.controller.ts](file:///home/bby_jss/PROYECTO_LOPSRM/backend/src/modules/reportes/reportes.controller.ts)
  - `GET /reportes/obra/:idObra/historico-avance`
  - `GET /reportes/obra/:idObra/incidencias`
  - `PATCH /reportes/incidencias/:id`
  - `GET /reportes/obra/:idObra/galeria`
- **Servicio:** [reportes.service.ts](file:///home/bby_jss/PROYECTO_LOPSRM/backend/src/modules/reportes/reportes.service.ts)
- **DTOs:**
  - [create-reporte-diario.dto.ts](file:///home/bby_jss/PROYECTO_LOPSRM/backend/src/modules/reportes/dto/create-reporte-diario.dto.ts) (campo `exigir_seis_fotos?: boolean`)
  - [update-incidencia.dto.ts](file:///home/bby_jss/PROYECTO_LOPSRM/backend/src/modules/reportes/dto/update-incidencia.dto.ts)

### 6.2 Frontend SPA (`React 19` + `Vite` + `Tailwind CSS`)
- **Interfaz Central:** [App.tsx](file:///home/bby_jss/PROYECTO_LOPSRM/frontend/src/App.tsx)
  - Modal de Nuevo Reporte con validación reactiva de avance físico e interferencias.
  - Controles de fotografías con contador dinámico `X / 6`.
  - Lightbox de Galería Fotográfica con Zoom y navegación.
  - Modales de Histórico de Avance e Incidencias de Obra.

---

## 7. Estrategia y Evidencia de Pruebas Automatizadas

### 7.1 Pruebas Unitarias Backend (81/81 Pruebas Aprobadas — 100%)
Suite especializada: [reportes-sprint7.service.spec.ts](file:///home/bby_jss/PROYECTO_LOPSRM/backend/src/modules/reportes/reportes-sprint7.service.spec.ts) (12 pruebas unitarias de Sprint 7 + 69 pruebas de sprints anteriores).

```
Test Files  8 passed (8)
Tests       81 passed (81)
Duration    1.79s
```

### 7.2 Pruebas de Interfaz de Usuario Frontend (22/22 Pruebas Aprobadas — 100%)
Suite especializada: [App.sprint7.spec.tsx](file:///home/bby_jss/PROYECTO_LOPSRM/frontend/src/App.sprint7.spec.tsx) (5 pruebas de integración UI de Sprint 7 + 17 pruebas de sprints anteriores).

```
Test Files  4 passed (4)
Tests       22 passed (22)
Duration    9.77s
```

### 7.3 Verificación de Compilación de Producción (Zero Build Errors)
Tanto `backend` como `frontend` compilan limpiamente sin warnings de TypeScript ni dependencias faltantes:
- `npm --prefix backend run build` $\to$ **OK (0 errores)**
- `npm --prefix frontend run build` $\to$ **OK (0 errores)**

---

## 8. Conclusión y Transición al Sprint 8

El **Sprint 7** ha quedado concluido y certificado con un 100% de cumplimiento técnico y funcional. El sistema garantiza la veracidad matemática del avance físico acumulado, la preservación documental de controversias e interferencias, y la estandarización fotográfica requerida por la normativa federal mexicana.

La plataforma se encuentra completamente preparada para la transición al **Sprint 8: Estimaciones de Ajuste, Deductivas y Penalizaciones Normativas**.
