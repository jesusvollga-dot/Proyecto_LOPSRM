# Proyecto de Obra Pública y Servicios Relacionados (LOPSRM / RLOPSRM)

Este repositorio contiene la estructura técnica, legal y operativa estandarizada para la formulación, licitación, contratación, ejecución y cierre de proyectos de obra pública en México, en estricto cumplimiento con:

* **Ley:** Ley de Obras Públicas y Servicios Relacionados con las Mismas (LOPSRM)
* **Reglamento:** Reglamento de la Ley de Obras Públicas y Servicios Relacionados con las Mismas (RLOPSRM)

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

El sistema de software implementa un ciclo de 10 Sprints bajo el marco de la LOPSRM / RLOPSRM. **Actualmente el proyecto abarca hasta el Sprint 8 completado al 100%:**

| Sprint | Épica / Alcance | Historias de Usuario | Estatus | Entregables y Pruebas |
| :--- | :--- | :--- | :---: | :--- |
| **Sprint 1** | **Autenticación y Seguridad RBAC** | HU-001 a HU-006 | ✅ Concluido | Módulo Auth/Users, 5 roles normativos, JWT, Guardias RBAC. |
| **Sprint 2** | **Gestión de Obras y Cuadrillas** | HU-007 a HU-013 | ✅ Concluido | Registro de obras, asignación de superintendente y supervisor, validaciones de anticipo (máx 30% Art. 50 LOPSRM) y fechas. |
| **Sprint 3** | **Catálogo Original e Inmutabilidad** | HU-014 a HU-019 | ✅ Concluido | Partidas, subpartidas, conceptos con clave única, cálculo automático de importes, bloqueo formal e inmutabilidad legal (Art. 59 LOPSRM). |
| **Sprint 4** | **Estimaciones y Generadores** | HU-020 a HU-026 | ✅ Concluido | Volúmenes de obra, amortización de anticipo y 5 al millar. |
| **Sprint 5** | **Catálogos Modificados, Extraordinarios y Auditoría** | HU-027 a HU-033 | ✅ Concluido | Catálogo modificado versionado, conceptos extraordinarios, convenios de volumen (Art. 59 LOPSRM), trazabilidad de usuario/fecha y bitácora pericial inmutable. |
| **Sprint 6** | **Reporte Diario de Supervisión y Bitácora** | HU-034 a HU-040 | ✅ Concluido | Bitácora de obra (Arts. 122 a 126 RLOPSRM), condiciones climáticas, checklists de seguridad y EPP, desglose de cuadrillas y maquinaria, evidencia fotográfica y avance acumulado no decreciente. |
| **Sprint 7** | **Avance, Interferencias y Fotografías** | HU-041 a HU-046 | ✅ Concluido | Gestión de problemas/interferencias con mitigación y estatus, avance físico acumulado $0-100\%$, regla monotónica no decreciente ($Avance_t \ge Avance_{t-1}$), histórico cronológico con incremento diario ($\Delta\%$), evidencia estandarizada con regla de exactamente 6 fotografías y galería fotográfica pericial interactiva con zoom progresivo (81/81 pruebas backend y 22/22 pruebas frontend aprobadas). |
| **Sprint 8** | **PDF Oficial de Supervisión y Repositorio Digital** | HU-047 a HU-053 | ✅ Concluido | Generación automática de reporte diario en PDF 1.4 (< 3.0 s) con formato oficial y bloque tripartita de firmas (Arts. 112, 113 y 115 RLOPSRM), restricción de carga externa de PDF/Word en bitácora y repositorio digital de expedientes por fases LOPSRM con integridad SHA-256 (94/94 pruebas backend y 29/29 pruebas frontend aprobadas). |
| **Sprint 9** | **Retenciones, Dashboard Ejecutivo y Finiquito** | HU-062 a HU-070 | ⏳ Siguiente | Amortización de anticipo, retención 5 al millar, Dashboard Ejecutivo, Curva S y Acta de Finiquito. |

### 🛠️ Guía de Puesta en Marcha para el Equipo (Clonación, Pruebas y Documentación)

#### 1. Clonar el repositorio y revisar ramas
```bash
git clone https://github.com/jesusvollga-dot/Proyecto_LOPSRM.git
cd Proyecto_LOPSRM
```
- `main`: versión integrada y estable hasta el **Sprint 8**.
- `sprint-2` a `sprint-8`: ramas históricas con las entregas por sprint.

#### 2. Base de datos PostgreSQL y variables de entorno
1. Crear la base de datos en PostgreSQL (por ejemplo `lopsrm_db`) y cargar el esquema oficial:
```bash
psql -U postgres -c "CREATE DATABASE lopsrm_db;"
psql -U postgres -d lopsrm_db -f database/schema.sql
```
2. Copiar la plantilla de configuración en `backend/.env`:
```bash
cp backend/.env.example backend/.env
```
Ajustar `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE` y `JWT_SECRET` según tu entorno local.

#### 3. Backend (NestJS + TypeORM + PostgreSQL)
```bash
cd backend
npm install
npm run test       # Ejecución de 94 pruebas unitarias automatizadas (10 suites, Vitest)
npm run build      # Compilación de producción
npm run start:dev  # Servidor API en http://localhost:3000/api/v1 (Swagger en /api/docs)
```

#### 4. Frontend (React 19 + Vite + Tailwind CSS)
```bash
cd frontend
npm install
npm run test       # Ejecución de 29 pruebas de integración frontend (5 suites, Vitest + RTL)
npm run build      # Compilación de la SPA (tsc -b && vite build)
npm run dev        # Servidor de desarrollo en http://localhost:5173
```

Documentación completa y formal de cada sprint disponible en los directorios:
- Sprint 1: [`01_Documentacion_Sprint_1/DOCUMENTO_ENTREGA_SPRINT_1.md`](./01_Documentacion_Sprint_1/DOCUMENTO_ENTREGA_SPRINT_1.md)
- Sprint 3: [`03_Documentacion_Sprint_3/DOCUMENTO_ENTREGA_SPRINT_3.md`](./03_Documentacion_Sprint_3/DOCUMENTO_ENTREGA_SPRINT_3.md)
- Sprint 4: [`04_Documentacion_Sprint_4/DOCUMENTO_ENTREGA_SPRINT_4.md`](./04_Documentacion_Sprint_4/DOCUMENTO_ENTREGA_SPRINT_4.md)
- Sprint 5: [`05_Documentacion_Sprint_5/DOCUMENTO_ENTREGA_SPRINT_5.md`](./05_Documentacion_Sprint_5/DOCUMENTO_ENTREGA_SPRINT_5.md)
- Sprint 6: [`06_Documentacion_Sprint_6/DOCUMENTO_ENTREGA_SPRINT_6.md`](./06_Documentacion_Sprint_6/DOCUMENTO_ENTREGA_SPRINT_6.md)
- Sprint 7: [`07_Documentacion_Sprint_7/DOCUMENTO_ENTREGA_SPRINT_7.md`](./07_Documentacion_Sprint_7/DOCUMENTO_ENTREGA_SPRINT_7.md)
- Sprint 8: [`08_Documentacion_Tecnica_Repositorio_Digital_y_PDF/DOCUMENTO_ENTREGA_REPOSITORIO_Y_PDF.md`](./08_Documentacion_Tecnica_Repositorio_Digital_y_PDF/DOCUMENTO_ENTREGA_REPOSITORIO_Y_PDF.md)

