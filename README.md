# Proyecto de Obra Pública y Servicios Relacionados (LOPSRM / RLOPSRM)

Este repositorio contiene la estructura técnica, legal y operativa estandarizada para la formulación, licitación, contratación, ejecución y cierre de proyectos de obra pública en México, en estricto cumplimiento con:

* **Ley:** [Ley de Obras Públicas y Servicios Relacionados con las Mismas (LOPSRM)](file:///home/bby_jss/Descargas/LOPSRM.pdf)
* **Reglamento:** [Reglamento de la Ley de Obras Públicas y Servicios Relacionados con las Mismas (RLOPSRM)](file:///home/bby_jss/Descargas/Reg_LOPSRM.pdf)

---

## 🗺️ Mapa General del Ciclo de Vida del Proyecto



---

## 📋 Resumen de Fases y Fundamento Legal

| Fase | Directorio | Artículos Ley | Artículos Reglamento | Entregables Clave |
| :--- | :--- | :--- | :--- | :--- |
| **1. Planeación** |  | Arts. 17 - 26 | Arts. 17 - 27 | Estudios, MIA, Derechos de vía, Proyecto Ejecutivo, Presupuesto base |
| **2. Proposición** |  | Arts. 34 - 36 | Arts. 44, 45, 61, 185-220 | DA-01 a DA-06 (Legal), PT-01 a PT-09 (Técnica), PE-01 a PE-05 (Económica) |
| **3. Contratación**|  | Arts. 46 - 51 | Arts. 78 - 95 | Contrato firmado, Fianza cumplimiento (10%), Fianza anticipo (100%), Acta de sitio |
| **4. Ejecución**   |  | Arts. 52 - 63 | Arts. 96 - 163 | Bitácora BESOP, Estimaciones, Generadores, Laboratorios, Ajustes de costos |
| **5. Cierre**      |  | Arts. 64 - 66 | Arts. 164 - 173 | Acta Entrega-Recepción, Fianza vicios ocultos (10%, 12 meses), Finiquito, Extinción |

---

## 👥 Figuras Clave y Responsabilidades

1. **Área Convocante / Dependencia:** Responsable de integrar el expediente técnico, emitir la convocatoria, conducir las juntas de aclaraciones, adjudicar el contrato y autorizar pagos de estimaciones.
2. **Residente de Obra (por la convocante):** Servidor público designado con cédula profesional que representa legal y técnicamente a la dependencia en campo (Art. 112 RLOPSRM).
3. **Superintendente de Construcción (por el contratista):** Profesional técnico facultado con cédula profesional, con experiencia afín comprobable y poder amplio para tomar decisiones en sitio (Art. 115 RLOPSRM).
4. **Órgano Interno de Control / Auditoría:** Supervisión normativa del uso de recursos públicos federales y cumplimiento de los plazos reglamentarios.

Consulta las guías individuales en cada una de las 5 carpetas principales para instrucciones detalladas, checklists de validación y formatos de cálculo.

---

## 🚀 Estado de Desarrollo de la Plataforma (Metodología SCRUM)

El sistema de software implementa un ciclo completo de **10 Sprints bajo el marco de la LOPSRM / RLOPSRM**. **Actualmente el proyecto concluye los 10/10 Sprints al 100% con validación integral normativa, matemática, documental y de pruebas:**

| Sprint | Épica / Alcance | Historias de Usuario | Estatus | Entregables y Pruebas |
| :--- | :--- | :--- | :---: | :--- |
| **Sprint 1** | **Autenticación y Seguridad RBAC** | HU-001 a HU-006 | ✅ Concluido | Módulo Auth/Users, 5 roles normativos, JWT, Guardias RBAC. |
| **Sprint 2** | **Gestión de Obras y Cuadrillas** | HU-007 a HU-013 | ✅ Concluido | Registro de obras, asignación de terna técnica, anticipo máximo 30% (Art. 50 LOPSRM) y arranque técnico por Residencia (RF-05). |
| **Sprint 3** | **Catálogo Original e Inmutabilidad** | HU-014 a HU-019 | ✅ Concluido | Partidas, subpartidas, conceptos con clave única, techo presupuestal, búsqueda/filtros multinivel (RF-10) + `% Incidencia`, bloqueo e inmutabilidad. |
| **Sprint 4** | **Estimaciones y Generadores** | HU-020 a HU-026 | ✅ Concluido | Estructura base de volúmenes de obra, generadores y acumulados por concepto. |
| **Sprint 5** | **Catálogos Modificados, Extraordinarios y Auditoría** | HU-027 a HU-033 | ✅ Concluido | Catálogo modificado versionado, conceptos extraordinarios, convenios con tope legal 25% (Art. 59 LOPSRM) y bitácora inmutable. |
| **Sprint 6** | **Reporte Diario de Supervisión y Bitácora** | HU-034 a HU-040 | ✅ Concluido | Bitácora diaria (Arts. 122-126 RLOPSRM), clima, checklists de seguridad y EPP, cuadrillas/maquinaria y validaciones cronológicas. |
| **Sprint 7** | **Avance, Interferencias y Fotografías** | HU-041 a HU-046 | ✅ Concluido | Interferencias, avance físico monotónico ($0-100\%$), histórico diario, exactamente 6 fotografías y galería pericial con zoom. |
| **Sprint 8** | **PDF Oficial de Supervisión y Repositorio Digital** | HU-047 a HU-053 | ✅ Concluido | Reporte diario PDF multipágina (< 3.0 s), bloqueo de carga PDF externa en bitácora y repositorio digital con hash SHA-256. |
| **Sprint 9** | **Ciclo de Estimaciones, Semáforo (15 Días) y `ESTIMACION.xls`** | US-24 a US-27 | ✅ Concluido | Workflow estricto Semáforo 15 días (Art. 54 LOPSRM), formato oficial de 3 hojas (`ESTIMACION.xls`) con PDF multipágina, RF-05, RF-10 y auditoría normativa integral. |
| **Sprint 10** | **Retenciones de Ley, Dashboard Ejecutivo (Curva S) y Finiquito** | HU-062 a HU-070 | ✅ Concluido | Amortización de anticipo (Art. 143 RLOPSRM), 5 al millar (Art. 191 LFD), Dashboard Ejecutivo con Curva S SVG, Balance Final y formalización del Acta de Finiquito PDF (Arts. 64 y 66 LOPSRM). |

### 🛠️ Puesta en Marcha y Ejecución de Pruebas (Para Todo el Equipo)

#### Requisitos Previos
- Node.js `>= 20.x` y npm `>= 10.x`
- PostgreSQL `16` (para ejecución con persistencia; las pruebas unitarias e integración están aisladas con Vitest)

#### Backend (NestJS + TypeORM + PostgreSQL)
```bash
cd backend
npm install
npm run test     # 111 pruebas unitarias automatizadas en 11 suites (Vitest)
npm run build    # Compilación TypeScript de producción
npm run start:dev
```

#### Frontend (React 19 + Vite + Tailwind CSS)
```bash
cd frontend
npm install
npm run test     # 36 pruebas de integración UI en 7 suites (Vitest + RTL)
npm run build    # Verificación estricta tsc -b + empaquetado Vite
npm run dev
```

Documentación completa y formal de cada sprint disponible en los directorios:
- Sprint 1: [`01_Documentacion_Sprint_1/DOCUMENTO_ENTREGA_SPRINT_1.md`](file:///home/bby_jss/PROYECTO_LOPSRM/01_Documentacion_Sprint_1/DOCUMENTO_ENTREGA_SPRINT_1.md)
- Sprint 3: [`03_Documentacion_Sprint_3/DOCUMENTO_ENTREGA_SPRINT_3.md`](file:///home/bby_jss/PROYECTO_LOPSRM/03_Documentacion_Sprint_3/DOCUMENTO_ENTREGA_SPRINT_3.md)
- Sprint 5: [`05_Documentacion_Sprint_5/DOCUMENTO_ENTREGA_SPRINT_5.md`](file:///home/bby_jss/PROYECTO_LOPSRM/05_Documentacion_Sprint_5/DOCUMENTO_ENTREGA_SPRINT_5.md)
- Sprint 6: [`06_Documentacion_Sprint_6/DOCUMENTO_ENTREGA_SPRINT_6.md`](file:///home/bby_jss/PROYECTO_LOPSRM/06_Documentacion_Sprint_6/DOCUMENTO_ENTREGA_SPRINT_6.md)
- Sprint 7: [`07_Documentacion_Sprint_7/DOCUMENTO_ENTREGA_SPRINT_7.md`](file:///home/bby_jss/PROYECTO_LOPSRM/07_Documentacion_Sprint_7/DOCUMENTO_ENTREGA_SPRINT_7.md)
- Sprint 8: [`08_Documentacion_Tecnica_Repositorio_Digital_y_PDF/DOCUMENTO_ENTREGA_REPOSITORIO_Y_PDF.md`](file:///home/bby_jss/PROYECTO_LOPSRM/08_Documentacion_Tecnica_Repositorio_Digital_y_PDF/DOCUMENTO_ENTREGA_REPOSITORIO_Y_PDF.md)
- Sprint 9: [`09_Documentacion_Sprint_9/DOCUMENTO_ENTREGA_SPRINT_9.md`](file:///home/bby_jss/PROYECTO_LOPSRM/09_Documentacion_Sprint_9/DOCUMENTO_ENTREGA_SPRINT_9.md)
- Sprint 10: [`10_Documentacion_Sprint_10/DOCUMENTO_ENTREGA_SPRINT_10.md`](file:///home/bby_jss/PROYECTO_LOPSRM/10_Documentacion_Sprint_10/DOCUMENTO_ENTREGA_SPRINT_10.md)

