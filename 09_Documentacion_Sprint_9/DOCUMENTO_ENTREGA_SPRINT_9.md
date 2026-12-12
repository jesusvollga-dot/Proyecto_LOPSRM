# Sistema de Control, Seguimiento y Fiscalización de Obra Pública (LOPSRM / RLOPSRM)
## Documento de Entrega Formal y Especificación de Ingeniería — Sprint 9

* **Materia:** Análisis y Diseño de Sistemas
* **Metodología de Desarrollo:** SCRUM
* **Sprint Entregado:** Sprint 9 — Retenciones, Formato de Estimaciones (`ESTIMACION.xls`), Dashboard Ejecutivo, Curva S y Precálculo de Finiquito
* **Épica Asociada:** Retenciones, dashboard y finiquito
* **Historias de Usuario Cubiertas:** HU-062, HU-063, HU-064, HU-065, HU-066, HU-067, HU-068, HU-069 y HU-070 (además de corrección normativa del Sprint 8)
* **Marco Legal de Referencia:**
  - Ley de Obras Públicas y Servicios Relacionados con las Mismas (**LOPSRM**): Arts. 46 Bis, 48, 50, 54, 59, 64 y 66.
  - Reglamento de la Ley de Obras Públicas y Servicios Relacionados con las Mismas (**RLOPSRM**): Arts. 86, 87, 90, 95, 112, 113, 115, 127 a 143 y 166 a 172.
  - Ley Federal de Derechos (**LFD**): Art. 191 (Derecho del 5 al millar por vigilancia, inspección y control de la Secretaría de la Función Pública).

---

## 1. Corrección Normativa del Sprint 8 (Reporte Diario y Plantilla PDF Oficial)

* **Restricción de carga externa en Reporte Diario:** Se eliminó la posibilidad de subir archivos PDF o Word externos en la sección de evidencias del Reporte Diario (`ReportesController.subirEvidencia` y formulario frontend de Bitácora Diaria), aceptando exclusivamente fotografías de campo (`.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.bmp`).
* **Protección en Repositorio Digital:** Se bloqueó la carga manual externa del tipo documental `REPORTE_DIARIO_PDF` en `RepositorioService.subirDocumento` y en el selector de subida manual de documentos, garantizando que todos los reportes diarios en PDF provengan exclusivamente de la plantilla automática oficial generada por el sistema.
* **Refinamiento Visual de la Plantilla Descargable PDF:** Se actualizó la compilación PDF 1.4 (`pdf-generator.util.ts` en backend y `pdf-generator.client.ts` en frontend) con encabezados institucionales, ajuste automático de líneas, listado de las 6 descripciones fotográficas, cálculo de delta diario ($\Delta\%$), precisión byte-exacta en tabla XREF y bloque tripartita de firmas (Supervisor, Superintendente y Residente con cédulas profesionales).

---

## 2. Matriz de Historias de Usuario Implementadas (Sprint 9)

| ID | Historia de Usuario | Rol | Criterio de Aceptación | Implementación |
| :--- | :--- | :--- | :--- | :--- |
| **HU-062** | Calcular amortización del anticipo | Residente | El sistema calcula la amortización del anticipo conforme a la regla definida. | Fórmula proporcional (Art. 50 LOPSRM / Art. 143 RLOPSRM) topada al saldo por amortizar, con liquidación total en estimación de finiquito. |
| **HU-063** | Calcular retención de 5 al millar | Residente | El sistema calcula la retención de 5 al millar sobre la base correspondiente. | Cálculo automático del $0.5\%$ (`0.005`) sobre el importe bruto de la estimación sin I.V.A. (Art. 191 LFD). |
| **HU-064** | Aplicar retenciones al balance de obra | Residente | Las retenciones se reflejan correctamente en el balance final. | Integración de amortización, 5 al millar, retención por atraso de programa e I.V.A. al balance contractual (`GET /api/v1/estimaciones/obra/:idObra/balance`). |
| **HU-065** | Consultar dashboard ejecutivo | Director | El Director puede consultar indicadores ejecutivos de las obras. | Tablero ejecutivo consolidado (`GET /api/v1/estimaciones/dashboard/ejecutivo`) con presupuesto contratado, ejercido, saldo, retenciones y semáforo. |
| **HU-066** | Visualizar avance físico | Director | El dashboard muestra el avance físico de la obra. | Indicadores y barras comparativas de avance físico real vs. programado e incidencias abiertas. |
| **HU-067** | Visualizar avance financiero | Director | El dashboard muestra el avance financiero de la obra. | Cálculo de avance financiero desde estimaciones contra presupuesto contratado + convenios y desviación físico-financiera. |
| **HU-068** | Generar Curva S ejecutiva | Director | El sistema genera una Curva S con la información de avance disponible. | Endpoint `GET /api/v1/estimaciones/dashboard/obra/:idObra/curva-s` y gráfica SVG interactiva (Programado vs. Físico Real vs. Financiero Real). |
| **HU-069** | Consultar balance final de obra | Residente / Director | El usuario autorizado puede consultar el balance final de la obra. | Concatenación de estimación final, acumulados financieros y reportes de supervisión de campo (`GET /api/v1/estimaciones/obra/:idObra/balance-final`). |
| **HU-070** | Generar precálculo para Acta de Finiquito | Residente | El sistema genera un precálculo consistente para preparar el Acta de Finiquito. | Tabla `finiquitos_obra`, validación de trabajos ejecutados, saldos resultantes, estado de garantías (incluyendo Fianza de Vicios Ocultos 10% Art. 66 LOPSRM), formalización y descarga PDF oficial. |

---

## 3. Apego al Formato del Cliente (`ESTIMACION.xls`)

Se implementaron fielmente las 3 hojas solicitadas por el cliente con corrección ortográfica, acentuación, signos de puntuación, cálculos normativos exactos, importe con letra en Moneda Nacional (`numeroALetrasMXN`) y descarga en PDF oficial de 3 páginas:

1. **Carátula de Estimación:**
   - Datos de Obra, Contrato, Contratista (Razón Social, R.F.C.) y Estimación (Número y Periodo).
   - **1. Importes sin incluir I.V.A.:** Importe del contrato, estimado acumulado anterior, estimación actual, estimado acumulado actual y saldo por estimar (con porcentajes).
   - **2. Del Anticipo:** Importe del anticipo, amortizado acumulado anterior, amortización actual, amortizado acumulado actual y saldo por amortizar (con porcentajes).
   - **3. Del Neto a Recibir:** Importe de la estimación, menos amortización del anticipo, subtotal, más 16% de I.V.A., menos retención del 0.5% de la S.F.P. (5 al millar), menos retención por atraso de programa y Neto a Recibir.
2. **Hoja Portada — Estimación de Servicios Ejecutados:**
   - Datos completos de Contratista (Razón Social, R.F.C., Reg. I.V.A., Reg. C.M.I.C., Reg. Padrón), Contrato (Número, Fecha, Adéndum, Lugar, Fianza de Cumplimiento, Fianza de Anticipo, Periodo Autorizado) y Estimación.
   - Tabla agrupada por Partida y Concepto: *Concepto Núm., Especificación Núm., Concepto de Obra, Unidad, Según Proyecto, Hasta Estimación Anterior, De Esta Estimación, Total Estimado, Por Ejecutar, Precio Unitario e Importe*.
3. **Hoja Resumen — Resumen por Partida:**
   - Cuadro comparativo dual: resumen por partida sin I.V.A. ni amortización con importe con letra M.N., y resumen completo con amortización del anticipo, I.V.A. 16%, retención del 0.5% S.F.P., retención por atraso de programa y total neto con letra M.N.

---

## 4. Resultados de Pruebas Automatizadas

- **Backend (NestJS / Vitest):** **11 suites, 100 de 100 pruebas aprobadas**, incluyendo `estimaciones.service.spec.ts` (HU-062 a HU-070) y `repositorio.service.spec.ts` (bloqueo de carga externa de `REPORTE_DIARIO_PDF`).
- **Frontend (React / Vitest + RTL):** **6 suites, 33 de 33 pruebas aprobadas**, incluyendo `App.sprint9.spec.tsx` (Carátula, Hoja Portada, Hoja Resumen, Balance de Retenciones, Dashboard Ejecutivo, Curva S, Balance Final, Precálculo de Finiquito y restricción de carga externa de PDF en Reporte Diario).
