# Sistema de Control, Seguimiento y Fiscalización de Obra Pública (LOPSRM / RLOPSRM)
## Documento de Entrega Formal y Especificación de Ingeniería — Sprint 9

* **Materia:** Análisis y Diseño de Sistemas
* **Metodología de Desarrollo:** SCRUM
* **Sprint Entregado:** Sprint 9 — Ciclo de Estimaciones, Workflow "Semáforo" (15 Días), Formato Oficial (`ESTIMACION.xls`) y Auditoría Normativa Integral
* **Épica Asociada:** Estimaciones periódicas, revisión reglamentaria y cierre técnico-contractual
* **Historias de Usuario Cubiertas:** US-24 a US-27 (Ciclo de Estimaciones, Semáforo de 15 Días y Formato 3 Hojas), RF-05 / US-06 (Arranque Técnico de Obra por Residencia), RF-10 / US-11 (Búsqueda Predictiva y Filtros Multinivel en Catálogo) y Corrección Normativa del Sprint 8.
* **Marco Legal de Referencia:**
  - Ley de Obras Públicas y Servicios Relacionados con las Mismas (**LOPSRM**): Arts. 46 Bis, 48, 50, 53, 54 (plazo máximo de 15 días naturales para revisión y autorización), y 59 (tope legal de convenios del 25%).
  - Reglamento de la Ley de Obras Públicas y Servicios Relacionados con las Mismas (**RLOPSRM**): Arts. 112, 113, 115, 125 a 134 (estimaciones y generadores).

---

## 1. Corrección Normativa del Sprint 8 (Reporte Diario y Plantilla PDF Oficial)

* **Restricción de carga externa en Reporte Diario:** Se bloqueó la subida de PDF o Word externos en las evidencias de Bitácora Diaria (`ReportesController.subirEvidencia` y frontend), admitiendo exclusivamente fotografías de campo (`.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.bmp`).
* **Protección en Repositorio Digital:** Se impidió cargar manualmente `REPORTE_DIARIO_PDF` desde `RepositorioService.subirDocumento` y en los selectores de carga manual, garantizando que todo PDF oficial provenga de la plantilla generada por el sistema.
* **Paginación Automática Multi-Página en PDFs:** En `pdf-generator.util.ts` y `pdf-generator.client.ts`, cuando el cuerpo de actividades, cuadrilla, maquinaria, incidencias o memoria fotográfica ocupa demasiado espacio vertical (`currentY < 165`), la Declaración Normativa y el Bloque Tripartita de Firmas saltan automáticamente a la Página 2 sin desbordar ni encimarse sobre el pie de página, con paginación dinámica (`Página X de Y`).

---

## 2. Alcance del Sprint 9: Ciclo de Estimaciones, Semáforo (15 Días) y `ESTIMACION.xls`

### 2.1 Workflow Estricto "Semáforo" de 15 Días Naturales (Art. 54 LOPSRM)
1. **AMARILLO (Formulación — Días 1 a 5):** El Superintendente formula los volúmenes ejecutados en `POST /api/v1/estimaciones` con validación de acumulado contratado no excedido y prevención de traslapes de periodos en una misma obra.
2. **NARANJA (Visto Bueno Técnico — Días 6 a 10):** Exclusivamente el **Supervisor** (o Administrador) revisa generadores y promueve `AMARILLO -> NARANJA` (`PATCH /api/v1/estimaciones/:id/semaforo`). Se impide que el Residente autorice directamente saltándose esta etapa (`AMARILLO -> VERDE` rechazado con `400 BadRequest`).
3. **VERDE (Autorización Definitiva — Días 11 a 15):** Exclusivamente el **Residente** (o Administrador) aprueba el pago definitivo `NARANJA -> VERDE`, quedando el registro **inmutable** ante ediciones posteriores.
4. **ROJO (Rechazo y Corrección):** Supervisor o Residente pueden rechazar especificando `motivo_rechazo` obligatorio; el **Superintendente** puede reenviar la estimación corregida (`ROJO -> AMARILLO`), reiniciando el conteo de 15 días.

### 2.2 Formato Oficial de 3 Hojas (`ESTIMACION.xls`) y Descarga PDF Paginada
Implementado en pantalla (`EstimacionesRetencionesModal.tsx`) y PDF oficial (`estimacion-pdf.util.ts` y `estimacion-pdf.client.ts`):
1. **Carátula de Estimación:** Importes sin I.V.A., Desglose de Anticipo, y Neto a Recibir con porcentaje de avance contractual.
2. **Hoja Portada (Estimación de Servicios Ejecutados):** Paginación automática multipágina cuando existen numerosos conceptos por partida, conservando encabezados institucionales y número de página dinámico (`HOJA: X DE Y`).
3. **Hoja Resumen (Resumen por Partida):** Totales brutos y netos con conversión numérica a Moneda Nacional (`numeroALetrasMXN`) y firmas oficiales.

---

## 3. Auditoría Normativa LOPSRM y Cierre de Requisitos Funcionales

* **RF-05 / US-06 (Arranque Técnico de Obra por Residencia):** Nuevo endpoint `PATCH /api/v1/obras/:id/arranque` y modal en frontend (`Arranque Técnico Contractual`) para que el Residente asignado registre por única vez dependencia convocante, fecha de contrato, ubicación, razón social, RFC y fianzas de cumplimiento/anticipo (en modo solo lectura tras su captura; editable solo por Administrador).
* **RF-10 / US-11 (Catálogo con Filtros Multinivel, Cobertura Presupuestal e `% Incidencia`):** Búsqueda por clave o descripción, filtros avanzados por Partida, Unidad de Medida y rango de Precio Unitario, barra de cobertura presupuestal y columna `% Incidencia` por concepto.
* **Coherencia Contractual, Presupuestal y de Fechas:**
  - Techo presupuestal estricto en Catálogo Original (`importe acumulado <= presupuesto_autorizado`).
  - Límite legal del **25%** en convenios modificatorios tanto individual como acumulado (Art. 59 LOPSRM) y firma `>= fecha_contrato`.
  - Validación de fechas en Bitácora Diaria (ni futuras ni anteriores a `fecha_inicio_programada`), avance físico `0%–100%`, y rechazo de operaciones sobre obras `FINIQUITADA` o `SUSPENDIDA`.
  - Corrección de zona horaria local en frontend (`getLocalTodayStr()`) eliminando desfases UTC posteriores a las 18:00 hrs.

---

## 4. Resultados de Verificación (Sprint 9)

- **Backend (NestJS + Vitest + TypeScript):** 11 suites de prueba ejecutadas y compilación de producción (`nest build`) sin errores.
- **Frontend (React + Vitest + RTL + Vite):** Pruebas de integración (`App.sprint3.spec.tsx` a `App.sprint9.spec.tsx`) y compilación (`tsc -b && vite build`) aprobadas sin advertencias de tipos sin usar.
