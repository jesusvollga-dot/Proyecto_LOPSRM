# Sistema de Control, Seguimiento y Fiscalización de Obra Pública (LOPSRM / RLOPSRM)
## Documento de Entrega Formal y Especificación de Ingeniería — Sprint 10

* **Materia:** Análisis y Diseño de Sistemas
* **Metodología de Desarrollo:** SCRUM
* **Sprint Entregado:** Sprint 10 — Retenciones Legales, Dashboard Ejecutivo (Curva S) y Acta de Finiquito
* **Épica Asociada:** Motor financiero de retenciones, tablero directivo de control y cierre legal de contratos
* **Historias de Usuario Cubiertas:** HU-062 a HU-070 (US-28 a US-30)
* **Marco Legal de Referencia:**
  - **LOPSRM:** Arts. 48 (garantías), 50 (anticipos máx. 30%), 55, 64 (recepción física y finiquito), y 66 (fianza de vicios ocultos por 10% durante 12 meses).
  - **RLOPSRM:** Arts. 138 a 143 (amortización proporcional y total del anticipo en finiquito) y Arts. 166 a 172 (procedimiento e integración del Acta de Finiquito).
  - **LFD (Ley Federal de Derechos):** Art. 191 (retención de 5 al millar = `0.5%` del importe bruto sin I.V.A. para inspección, vigilancia y control de la S.F.P.).

---

## 1. Matriz de Historias de Usuario Implementadas (Sprint 10)

| ID | Historia de Usuario | Rol | Criterio de Aceptación | Implementación Verificada |
| :--- | :--- | :--- | :--- | :--- |
| **HU-062** | Calcular amortización del anticipo | Residente / Superintendente | El sistema amortiza el porcentaje del anticipo sobre el monto bruto, topado al saldo pendiente y al propio importe bruto, y liquida el saldo completo en estimación de finiquito. | `calcularAmortizacionAnticipo()` en `EstimacionesService` (Art. 143 RLOPSRM). |
| **HU-063** | Calcular retención de 5 al millar | Residente / Superintendente | Se descuenta `0.005` (`0.5%`) sobre el importe bruto sin I.V.A. para derechos de la S.F.P. (Art. 191 LFD). | Cálculo y desglose exacto en `precalcularRetenciones()` y Carátula / Hoja Resumen. |
| **HU-064** | Aplicar retenciones y penas convencionales al balance | Residente | Se reflejan amortización, 5 al millar, penas/atraso de programa, otras deductivas e I.V.A. 16%, impidiendo netos a pagar negativos. | Validación estricta de neto `>= 0` en backend y cliente, más resumen acumulado en `GET /api/v1/estimaciones/obra/:idObra/balance`. |
| **HU-065** | Consultar dashboard ejecutivo | Director | Tablero general consolidado con totales contratados, ejercidos, saldos y retenciones de todas las obras. | `GET /api/v1/estimaciones/dashboard/ejecutivo` y modal `DashboardEjecutivoModal.tsx`. |
| **HU-066** | Visualizar avance físico | Director | Desglose de avance físico acumulado desde bitácora diaria y conteo de incidencias abiertas. | Barras comparativas y semáforo ejecutivo (`EN_TIEMPO`, `ATENCION`, `CRITICO`) por obra. |
| **HU-067** | Visualizar avance financiero | Director | Avance financiero desde estimaciones aprobadas/ejercidas contra presupuesto contratado + convenios autorizados. | Cálculo ponderado financiero y desviación físico-financiera. |
| **HU-068** | Generar Curva S ejecutiva | Director | Serie histórica Programado vs. Físico Real vs. Financiero Real por cortes cronológicos. | `GET /api/v1/estimaciones/dashboard/obra/:idObra/curva-s` y gráfica SVG interactiva en UI. |
| **HU-069** | Consultar balance final de obra | Residente / Director | Concatena estimación final, economías/excedentes, supervisión de campo y verifica que no existan estimaciones pendientes sin autorizar ni saldo por amortizar. | `GET /api/v1/estimaciones/obra/:idObra/balance-final` con campo `estimaciones_pendientes_autorizar`. |
| **HU-070** | Precálculo y formalización de Acta de Finiquito | Residente | Valida fecha de finiquito `>=` fecha recepción física `>=` fecha inicio programada, exige Fianza de Vicios Ocultos (`10%`, Art. 66 LOPSRM), anticipo 100% amortizado, cero estimaciones en trámite y emite PDF oficial multipágina/completo. | `POST /finiquito/precalculo`, `PATCH /finiquito/:id/formalizar`, `BalanceFiniquitoModal.tsx` y `generarPdfFiniquitoObra()`. |

---

## 2. Reglas de Seguridad Financiera y Coherencia Normativa Verificadas

1. **Prohibición de Saldos Negativos por Deductivas:** Tanto el precálculo en tiempo real como la creación/actualización de estimaciones rechazan cualquier combinación de retenciones o deductivas que vuelva negativo el `total_a_pagar`.
2. **Tope de Amortización en Finiquito:** Al formular una estimación de cierre (`es_finiquito`), la amortización se topa al mínimo entre el saldo por amortizar y el importe bruto, evitando distorsiones contables.
3. **Bloqueo de Finiquito con Estimaciones en Trámite:** No es posible formalizar un Acta de Finiquito mientras existan estimaciones en estado `AMARILLO` o `NARANJA`, o mientras exista saldo de anticipo sin amortizar, o sin Fianza de Vicios Ocultos `CONSTITUIDA_10_PORCIENTO`.
4. **Coherencia Cronológica en Cierre de Obra (Art. 64 LOPSRM):** Validación estricta tanto en frontend (`BalanceFiniquitoModal.tsx`) como en backend (`EstimacionesService.generarPrecalculoFiniquito`) exigiendo `fecha_finiquito >= fecha_recepcion_fisica >= fecha_inicio_programada`.

---

## 3. Resultados de Pruebas Automatizadas e Integración (Cierre Total del Proyecto)

- **Backend (NestJS / Vitest + `nest build`):** **11 archivos de prueba, 111 de 111 pruebas unitarias aprobadas**, compilación TypeScript limpia (`0` errores).
- **Frontend (React 19 / Vitest + RTL + `tsc -b && vite build`):** **7 archivos de prueba, 36 de 36 pruebas de integración aprobadas** (`App.sprint3.spec.tsx`, `App.sprint5.spec.tsx`, `App.sprint6.spec.tsx`, `App.sprint7.spec.tsx`, `App.sprint8.spec.tsx`, `App.sprint9.spec.tsx` y `App.sprint10.spec.tsx`), build de producción Vite sin errores.
