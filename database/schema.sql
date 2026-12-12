-- ============================================================================
-- PROYECTO: SISTEMA WEB PARA EL CONTROL, SEGUIMIENTO Y ADMINISTRACIÓN DE OBRA PÚBLICA
-- MARCO NORMATIVO: LOPSRM / RLOPSRM
-- MOTOR: PostgreSQL 16+
-- ARCHIVO: database/schema.sql
-- ============================================================================

-- Habilitar extensiones requeridas si son necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. TABLA: ROLES (RBAC - 5 ROLES LEGALES)
-- ============================================================================
CREATE TABLE IF NOT EXISTS roles (
    id_rol SERIAL PRIMARY KEY,
    nombre_rol VARCHAR(50) UNIQUE NOT NULL,
    descripcion TEXT NOT NULL,
    fecha_creacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 2. TABLA: USUARIOS
-- Los usuarios se registran inactivos (activo = FALSE) y sin rol asignado
-- hasta que el Administrador valide y active la cuenta (RF-01, RF-02).
-- ============================================================================
CREATE TABLE IF NOT EXISTS usuarios (
    id_usuario SERIAL PRIMARY KEY,
    id_rol INT REFERENCES roles(id_rol) ON DELETE RESTRICT,
    nombre_completo VARCHAR(150) NOT NULL,
    correo_electronico VARCHAR(100) UNIQUE NOT NULL,
    contrasena_hash VARCHAR(255) NOT NULL,
    cedula_profesional VARCHAR(30),
    activo BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_registro TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 3. TABLA: OBRAS PÚBLICAS
-- Representa el contrato adjudicado conforme al Art. 46 de la LOPSRM (RF-03).
-- ============================================================================
CREATE TABLE IF NOT EXISTS obras (
    id_obra SERIAL PRIMARY KEY,
    clave_obra VARCHAR(50) UNIQUE NOT NULL,
    nombre_obra VARCHAR(255) NOT NULL,
    numero_contrato VARCHAR(100) UNIQUE NOT NULL,
    fecha_contrato DATE,
    dependencia_convocante VARCHAR(255) DEFAULT 'DIRECCIÓN GENERAL DE OBRAS PÚBLICAS',
    razon_social_contratista VARCHAR(255),
    rfc_contratista VARCHAR(20),
    registro_iva_contratista VARCHAR(60),
    registro_cmic_contratista VARCHAR(60),
    registro_padron_contratista VARCHAR(60),
    lugar_obra VARCHAR(255),
    fianza_cumplimiento_num VARCHAR(80),
    fianza_cumplimiento_fecha DATE,
    fianza_anticipo_num VARCHAR(80),
    fianza_anticipo_fecha DATE,
    fianza_vicios_ocultos_num VARCHAR(80),
    fianza_vicios_ocultos_fecha DATE,
    presupuesto_autorizado NUMERIC(14, 2) NOT NULL CHECK (presupuesto_autorizado > 0),
    porcentaje_anticipo NUMERIC(5, 2) NOT NULL DEFAULT 30.00 CHECK (porcentaje_anticipo >= 0 AND porcentaje_anticipo <= 30.00),
    fecha_inicio_programada DATE NOT NULL,
    fecha_termino_programada DATE NOT NULL,
    estatus VARCHAR(30) NOT NULL DEFAULT 'EN_EJECUCION' 
        CHECK (estatus IN ('EN_EJECUCION', 'SUSPENDIDA', 'TERMINADA', 'FINIQUITADA')),
    activo BOOLEAN NOT NULL DEFAULT TRUE, -- Borrado lógico (Soft Delete)
    fecha_creacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_fechas_obra CHECK (fecha_termino_programada >= fecha_inicio_programada)
);

-- ============================================================================
-- 4. TABLA: ASIGNACIONES DE OBRA (CUADRILLAS OPERATIVAS)
-- Asignación obligatoria de la terna: Residente, Superintendente y Supervisor (RF-04).
-- ============================================================================
CREATE TABLE IF NOT EXISTS asignaciones_obra (
    id_asignacion SERIAL PRIMARY KEY,
    id_obra INT NOT NULL REFERENCES obras(id_obra) ON DELETE RESTRICT,
    id_usuario INT NOT NULL REFERENCES usuarios(id_usuario) ON DELETE RESTRICT,
    rol_en_obra VARCHAR(50) NOT NULL 
        CHECK (rol_en_obra IN ('RESIDENTE', 'SUPERINTENDENTE', 'SUPERVISOR')),
    fecha_asignacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_obra_rol UNIQUE (id_obra, rol_en_obra)
);

-- ============================================================================
-- 5. TABLA: CATÁLOGOS DE CONCEPTOS
-- Gestión triple de catálogos: Original, Modificado y Extraordinario (RF-08).
-- Sprint 3 (HU-014 a HU-019): Soporte de bloqueo e inmutabilidad legal.
-- ============================================================================
CREATE TABLE IF NOT EXISTS catalogos (
    id_catalogo SERIAL PRIMARY KEY,
    id_obra INT NOT NULL REFERENCES obras(id_obra) ON DELETE RESTRICT,
    tipo_catalogo VARCHAR(30) NOT NULL 
        CHECK (tipo_catalogo IN ('ORIGINAL', 'MODIFICADO', 'EXTRAORDINARIO')),
    version INT NOT NULL DEFAULT 1 CHECK (version >= 1),
    estatus_aprobacion VARCHAR(30) NOT NULL DEFAULT 'BORRADOR' 
        CHECK (estatus_aprobacion IN ('BORRADOR', 'AUTORIZADO', 'BLOQUEADO')),
    fecha_bloqueo TIMESTAMP WITH TIME ZONE,
    bloqueado_por INT REFERENCES usuarios(id_usuario) ON DELETE SET NULL,
    id_catalogo_origen INT REFERENCES catalogos(id_catalogo) ON DELETE SET NULL,
    id_convenio INT, -- Relación con convenios modificatorios (HU-027, HU-029)
    descripcion TEXT,
    fecha_creacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

-- ============================================================================
-- 5.1 TABLA: PARTIDAS DEL CATÁLOGO ORIGINAL (HU-014)
-- Agrupación estructural de conceptos de obra pública.
-- ============================================================================
CREATE TABLE IF NOT EXISTS partidas (
    id_partida SERIAL PRIMARY KEY,
    id_catalogo INT NOT NULL REFERENCES catalogos(id_catalogo) ON DELETE RESTRICT,
    codigo_partida VARCHAR(50) NOT NULL,
    nombre_partida VARCHAR(150) NOT NULL,
    descripcion TEXT,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_catalogo_codigo_partida UNIQUE (id_catalogo, codigo_partida)
);

-- ============================================================================
-- 5.2 TABLA: SUBPARTIDAS ASOCIADAS A UNA PARTIDA (HU-015)
-- Relación jerárquica para organización detallada del catálogo.
-- ============================================================================
CREATE TABLE IF NOT EXISTS subpartidas (
    id_subpartida SERIAL PRIMARY KEY,
    id_partida INT NOT NULL REFERENCES partidas(id_partida) ON DELETE RESTRICT,
    codigo_subpartida VARCHAR(50) NOT NULL,
    nombre_subpartida VARCHAR(150) NOT NULL,
    descripcion TEXT,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_partida_codigo_subpartida UNIQUE (id_partida, codigo_subpartida)
);

-- ============================================================================
-- 6. TABLA: CONCEPTOS DE TRABAJO (MATRIZ DE PRECIOS UNITARIOS)
-- Importe calculado automáticamente: Cantidad * Costo Directo Unitario (RF-06, RF-07).
-- Sprint 3 (HU-016, HU-017): ID único y captura integral de datos requeridos.
-- ============================================================================
CREATE TABLE IF NOT EXISTS conceptos (
    id_concepto SERIAL PRIMARY KEY,
    id_catalogo INT NOT NULL REFERENCES catalogos(id_catalogo) ON DELETE RESTRICT,
    id_partida INT REFERENCES partidas(id_partida) ON DELETE SET NULL,
    id_subpartida INT REFERENCES subpartidas(id_subpartida) ON DELETE SET NULL,
    partida VARCHAR(100) NOT NULL,
    subpartida VARCHAR(100),
    clave_concepto VARCHAR(50) NOT NULL,
    descripcion TEXT NOT NULL,
    unidad_medida VARCHAR(20) NOT NULL,
    cantidad NUMERIC(14, 2) NOT NULL CHECK (cantidad >= 0),
    costo_directo_unitario NUMERIC(14, 2) NOT NULL CHECK (costo_directo_unitario >= 0),
    importe_costo_directo NUMERIC(14, 2) GENERATED ALWAYS AS (cantidad * costo_directo_unitario) STORED,
    porcentaje_incidencia NUMERIC(6, 4) DEFAULT 0.0000,
    es_extraordinario BOOLEAN NOT NULL DEFAULT FALSE, -- Conceptos extraordinarios (HU-028)
    id_concepto_origen INT REFERENCES conceptos(id_concepto) ON DELETE SET NULL, -- Trazabilidad de clonación (HU-027, HU-033)
    activo BOOLEAN NOT NULL DEFAULT TRUE, -- Borrado lógico (Soft Delete)
    CONSTRAINT uq_catalogo_clave UNIQUE (id_catalogo, clave_concepto)
);

-- ============================================================================
-- 6.1 TABLA: CONVENIOS MODIFICATORIOS DE VOLUMEN Y TIEMPO (HU-029)
-- Marco Legal: Art. 59 LOPSRM / Art. 99 RLOPSRM.
-- Formalización de variaciones autorizadas de volumen y monto adicional.
-- ============================================================================
CREATE TABLE IF NOT EXISTS convenios (
    id_convenio SERIAL PRIMARY KEY,
    id_obra INT NOT NULL REFERENCES obras(id_obra) ON DELETE RESTRICT,
    id_catalogo INT REFERENCES catalogos(id_catalogo) ON DELETE SET NULL,
    numero_convenio VARCHAR(100) NOT NULL,
    tipo_convenio VARCHAR(50) NOT NULL DEFAULT 'MODIFICATORIO_VOLUMEN' 
        CHECK (tipo_convenio IN ('MODIFICATORIO_VOLUMEN', 'CONCEPTO_EXTRAORDINARIO', 'PLAZO', 'MIXTO')),
    descripcion TEXT NOT NULL,
    fecha_firma DATE NOT NULL,
    monto_adicional NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    porcentaje_variacion NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
    dias_ampliacion INT NOT NULL DEFAULT 0,
    id_usuario_registro INT NOT NULL REFERENCES usuarios(id_usuario) ON DELETE RESTRICT,
    estatus VARCHAR(30) NOT NULL DEFAULT 'AUTORIZADO' 
        CHECK (estatus IN ('BORRADOR', 'AUTORIZADO', 'CANCELADO')),
    fecha_creacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_obra_numero_convenio UNIQUE (id_obra, numero_convenio)
);

-- ============================================================================
-- 7. TABLA: HISTORIAL DE CONCEPTOS (AUDITORÍA INMUTABLE - HU-030 A HU-033)
-- Registro inmutable de cada alteración a conceptos y volúmenes (RF-09).
-- Registra usuario responsable (HU-030), timestamp automático (HU-031),
-- consulta pericial (HU-032) y preservación inalterable sin borrado (HU-033).
-- ============================================================================
CREATE TABLE IF NOT EXISTS historial_conceptos (
    id_historial SERIAL PRIMARY KEY,
    id_concepto INT NOT NULL REFERENCES conceptos(id_concepto) ON DELETE RESTRICT,
    id_catalogo INT REFERENCES catalogos(id_catalogo) ON DELETE SET NULL,
    id_usuario_modifica INT NOT NULL REFERENCES usuarios(id_usuario) ON DELETE RESTRICT,
    fecha_modificacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    campo_modificado VARCHAR(50) NOT NULL,
    valor_anterior TEXT,
    valor_nuevo TEXT,
    justificacion TEXT NOT NULL,
    evento VARCHAR(50) DEFAULT 'MODIFICACION_CANTIDAD'
);

-- ============================================================================
-- 8. TABLA: REPORTES DIARIOS DE SUPERVISIÓN
-- Captura diaria de clima, checklists, personal y avance acumulado (RF-11, RF-12).
-- ============================================================================
CREATE TABLE IF NOT EXISTS reportes_diarios (
    id_reporte SERIAL PRIMARY KEY,
    id_obra INT NOT NULL REFERENCES obras(id_obra) ON DELETE RESTRICT,
    id_supervisor INT NOT NULL REFERENCES usuarios(id_usuario) ON DELETE RESTRICT,
    fecha_reporte DATE NOT NULL,
    clima VARCHAR(50) NOT NULL 
        CHECK (clima IN ('Soleado', 'Parcialmente Nublado', 'Nublado', 'Lluvia Ligera', 'Lluvia Fuerte', 'Tormenta')),
    senalamiento_preventivo BOOLEAN NOT NULL DEFAULT FALSE,
    equipo_proteccion_epp BOOLEAN NOT NULL DEFAULT FALSE,
    suministro_material BOOLEAN NOT NULL DEFAULT FALSE,
    estatus_personal VARCHAR(30) NOT NULL 
        CHECK (estatus_personal IN ('Suficiente', 'Insuficiente')),
    resumen_cuadrilla JSONB,
    maquinaria_sitio JSONB,
    avance_fisico_acumulado NUMERIC(6, 2) NOT NULL 
        CHECK (avance_fisico_acumulado >= 0.00 AND avance_fisico_acumulado <= 100.00),
    fecha_estimada_fin DATE,
    actividades_realizadas TEXT,
    temperatura_celsius NUMERIC(4, 1),
    observaciones_clima TEXT,
    condiciones_seguridad TEXT,
    checklist_seguridad JSONB,
    observaciones_seguridad TEXT,
    checklist_epp JSONB,
    observaciones_epp TEXT,
    fecha_creacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_obra_fecha_reporte UNIQUE (id_obra, fecha_reporte)
);

-- ============================================================================
-- 9. TABLA: EVIDENCIA FOTOGRÁFICA (EXACTAMENTE 6 FOTOGRAFÍAS)
-- Carga forzosa de exactamente 6 fotografías fechadas por reporte (RF-13).
-- ============================================================================
CREATE TABLE IF NOT EXISTS fotos_reporte (
    id_foto SERIAL PRIMARY KEY,
    id_reporte INT NOT NULL REFERENCES reportes_diarios(id_reporte) ON DELETE RESTRICT,
    numero_foto INT NOT NULL CHECK (numero_foto BETWEEN 1 AND 6),
    url_archivo VARCHAR(255) NOT NULL,
    descripcion_foto VARCHAR(255),
    fecha_subida TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_reporte_numero_foto UNIQUE (id_reporte, numero_foto)
);

-- ============================================================================
-- 10. TABLA: INCIDENCIAS E INTERFERENCIAS DE REPORTE
-- Registro de eventos críticos que afecten el programa de obra (RF-12).
-- ============================================================================
CREATE TABLE IF NOT EXISTS incidencias_reporte (
    id_incidencia SERIAL PRIMARY KEY,
    id_reporte INT NOT NULL REFERENCES reportes_diarios(id_reporte) ON DELETE RESTRICT,
    tipo VARCHAR(50) NOT NULL 
        CHECK (tipo IN ('Problematica', 'Interferencia', 'Suspension_Parcial', 'Fuerza_Mayor')),
    descripcion TEXT NOT NULL,
    acciones_a_seguir TEXT NOT NULL,
    estatus VARCHAR(30) NOT NULL DEFAULT 'Pendiente' 
        CHECK (estatus IN ('Pendiente', 'Solucionado')),
    fecha_solucion DATE,
    fecha_creacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 11. TABLA: ESTIMACIONES Y FLUJO SEMÁFORO (FORMATO CLIENTE ESTIMACION.xls)
-- Trámite de pago en ciclo perentorio de 15 días naturales y retenciones (Art. 54 LOPSRM, Arts. 127-143 RLOPSRM).
-- ============================================================================
CREATE TABLE IF NOT EXISTS estimaciones (
    id_estimacion SERIAL PRIMARY KEY,
    id_obra INT NOT NULL REFERENCES obras(id_obra) ON DELETE RESTRICT,
    id_superintendente INT NOT NULL REFERENCES usuarios(id_usuario) ON DELETE RESTRICT,
    numero_estimacion INT NOT NULL CHECK (numero_estimacion > 0),
    periodo_inicio DATE NOT NULL,
    periodo_fin DATE NOT NULL,
    fecha_corte DATE,
    numero_adendum VARCHAR(80),
    fecha_adendum DATE,
    importe_bruto NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (importe_bruto >= 0),
    amortizacion_anticipo NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (amortizacion_anticipo >= 0),
    subtotal NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (subtotal >= 0),
    iva NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (iva >= 0),
    retencion_5_al_millar NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (retencion_5_al_millar >= 0),
    retencion_atraso_programa NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (retencion_atraso_programa >= 0),
    otras_retenciones NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (otras_retenciones >= 0),
    total_a_pagar NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (total_a_pagar >= 0),
    es_finiquito BOOLEAN NOT NULL DEFAULT FALSE,
    observaciones TEXT,
    estatus_semaforo VARCHAR(30) NOT NULL DEFAULT 'AMARILLO' 
        CHECK (estatus_semaforo IN ('AMARILLO', 'NARANJA', 'VERDE', 'ROJO')),
    motivo_rechazo TEXT,
    fecha_envio TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    fecha_limite_15_dias TIMESTAMP WITH TIME ZONE,
    fecha_autorizacion_final TIMESTAMP WITH TIME ZONE,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_obra_numero_estimacion UNIQUE (id_obra, numero_estimacion),
    CONSTRAINT chk_periodo_estimacion CHECK (periodo_fin >= periodo_inicio)
);

-- ============================================================================
-- 12. TABLA: DETALLE DE ESTIMACIÓN (CANTIDADES EJECUTADAS POR CONCEPTO)
-- Vinculación de volúmenes ejecutados a los conceptos del catálogo base (RF-15).
-- ============================================================================
CREATE TABLE IF NOT EXISTS detalle_estimaciones (
    id_detalle SERIAL PRIMARY KEY,
    id_estimacion INT NOT NULL REFERENCES estimaciones(id_estimacion) ON DELETE RESTRICT,
    id_concepto INT NOT NULL REFERENCES conceptos(id_concepto) ON DELETE RESTRICT,
    cantidad_ejecutada NUMERIC(14, 2) NOT NULL CHECK (cantidad_ejecutada > 0),
    precio_unitario NUMERIC(14, 2) NOT NULL CHECK (precio_unitario >= 0),
    importe_acumulado NUMERIC(14, 2) GENERATED ALWAYS AS (cantidad_ejecutada * precio_unitario) STORED,
    CONSTRAINT uq_estimacion_concepto UNIQUE (id_estimacion, id_concepto)
);

-- ============================================================================
-- 12.1 TABLA: ACTAS DE FINIQUITO Y BALANCE FINAL DE OBRA (HU-069, HU-070)
-- Marco Legal: Arts. 64 y 66 LOPSRM; Arts. 168 a 172 RLOPSRM.
-- Precálculo y formalización de trabajos ejecutados, saldos y estado de garantías.
-- ============================================================================
CREATE TABLE IF NOT EXISTS finiquitos_obra (
    id_finiquito SERIAL PRIMARY KEY,
    id_obra INT NOT NULL REFERENCES obras(id_obra) ON DELETE RESTRICT,
    id_residente INT NOT NULL REFERENCES usuarios(id_usuario) ON DELETE RESTRICT,
    folio_finiquito VARCHAR(60) UNIQUE NOT NULL,
    fecha_finiquito DATE NOT NULL,
    fecha_recepcion_fisica DATE,
    monto_contrato_original NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    monto_convenios NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    monto_total_autorizado NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    monto_total_estimado NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    anticipo_otorgado NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    anticipo_amortizado NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    saldo_anticipo_por_amortizar NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    retencion_5_al_millar_acumulada NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    retenciones_atraso_acumuladas NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    deductivas_penalizaciones NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    iva_acumulado NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    total_neto_pagado NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    saldo_final_liquidacion NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    avance_fisico_final NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
    avance_financiero_final NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
    estatus_fianza_cumplimiento VARCHAR(40) NOT NULL DEFAULT 'LIBERABLE_CONTRA_VICIOS_OCULTOS',
    estatus_fianza_anticipo VARCHAR(40) NOT NULL DEFAULT 'AMORTIZADA_TOTALMENTE',
    estatus_fianza_vicios_ocultos VARCHAR(40) NOT NULL DEFAULT 'PENDIENTE',
    monto_fianza_vicios_ocultos NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    observaciones TEXT,
    estatus VARCHAR(30) NOT NULL DEFAULT 'PRECALCULO'
        CHECK (estatus IN ('PRECALCULO', 'FORMALIZADO')),
    fecha_creacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

-- ============================================================================
-- 13. TABLA: EXPEDIENTE DIGITAL Y REPOSITORIO DE DOCUMENTOS DE OBRA
-- Marco Legal: Arts. 112 y 113 RLOPSRM / RF-18
-- Almacenamiento organizado por obra de planos, bitácoras, actas, estimaciones
-- y comprobantes técnicos conforme a las 5 fases de la LOPSRM.
-- Control de integridad pericial mediante hash SHA-256 e inmutabilidad.
-- ============================================================================
CREATE TABLE IF NOT EXISTS documentos_repositorio (
    id_documento SERIAL PRIMARY KEY,
    id_obra INT NOT NULL REFERENCES obras(id_obra) ON DELETE RESTRICT,
    id_usuario_sube INT NOT NULL REFERENCES usuarios(id_usuario) ON DELETE RESTRICT,
    nombre_documento VARCHAR(255) NOT NULL,
    tipo_documento VARCHAR(100) NOT NULL 
        CHECK (tipo_documento IN (
            'PLANO_EJECUTIVO', 
            'BITACORA_OBRA', 
            'ESTIMACION_GENERADORES', 
            'ACTA_ENTREGA_RECEPCION', 
            'LABORATORIO_CALIDAD', 
            'FIANZA_GARANTIA', 
            'CONVENIO_MODIFICATORIO', 
            'REPORTE_FOTOGRAFICO', 
            'REPORTE_DIARIO_PDF',
            'OTRO'
        )),
    fase_lopsrm VARCHAR(50) NOT NULL 
        CHECK (fase_lopsrm IN (
            'PLANEACION', 
            'LICITACION_PROPOSICION', 
            'CONTRATACION_GARANTIAS', 
            'EJECUCION_CONTROL', 
            'CIERRE_FINIQUITO'
        )),
    formato_extension VARCHAR(20) NOT NULL 
        CHECK (formato_extension IN ('PDF', 'DWG', 'XLSX', 'DOCX', 'ZIP', 'PNG', 'JPG')),
    tamano_bytes BIGINT NOT NULL CHECK (tamano_bytes > 0 AND tamano_bytes <= 26214400), -- Máx 25 MB
    tamano_legible VARCHAR(30) NOT NULL,
    url_archivo VARCHAR(500) NOT NULL,
    descripcion TEXT,
    version VARCHAR(20) NOT NULL DEFAULT '1.0',
    hash_integridad VARCHAR(64) NOT NULL, -- Checksum SHA-256 de autenticidad pericial
    estatus_revision VARCHAR(30) NOT NULL DEFAULT 'PENDIENTE' 
        CHECK (estatus_revision IN ('PENDIENTE', 'REVISADO_SUPERINTENDENTE', 'APROBADO', 'RECHAZADO', 'INTEGRADO')),
    observaciones_revision TEXT,
    fecha_subida TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

-- ============================================================================
-- ÍNDICES DE RENDIMIENTO (OPTIMIZACIÓN DE CONSULTAS FRECUENTES)
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_conceptos_catalogo ON conceptos(id_catalogo) WHERE activo = TRUE;
CREATE INDEX IF NOT EXISTS idx_conceptos_clave ON conceptos(clave_concepto);
CREATE INDEX IF NOT EXISTS idx_reportes_obra_fecha ON reportes_diarios(id_obra, fecha_reporte);
CREATE INDEX IF NOT EXISTS idx_fotos_reporte ON fotos_reporte(id_reporte);
CREATE INDEX IF NOT EXISTS idx_incidencias_reporte ON incidencias_reporte(id_reporte);
CREATE INDEX IF NOT EXISTS idx_incidencias_estatus ON incidencias_reporte(estatus);
CREATE INDEX IF NOT EXISTS idx_estimaciones_obra ON estimaciones(id_obra);
CREATE INDEX IF NOT EXISTS idx_finiquitos_obra ON finiquitos_obra(id_obra) WHERE activo = TRUE;
CREATE INDEX IF NOT EXISTS idx_asignaciones_usuario ON asignaciones_obra(id_usuario) WHERE activo = TRUE;
CREATE INDEX IF NOT EXISTS idx_documentos_obra ON documentos_repositorio(id_obra) WHERE activo = TRUE;
CREATE INDEX IF NOT EXISTS idx_documentos_fase ON documentos_repositorio(fase_lopsrm);
CREATE INDEX IF NOT EXISTS idx_documentos_tipo ON documentos_repositorio(tipo_documento);
CREATE INDEX IF NOT EXISTS idx_documentos_estatus ON documentos_repositorio(estatus_revision);

-- ============================================================================
-- DATOS SEMILLA: LOS 5 ROLES DEL SISTEMA (LOPSRM)
-- ============================================================================
INSERT INTO roles (nombre_rol, descripcion) VALUES
('ADMINISTRADOR', 'Gobierno de la plataforma, alta de usuarios, obras y asignación de cuadrillas'),
('RESIDENTE', 'Representante de la Dependencia convocante. Autorización técnica y financiera definitiva'),
('SUPERINTENDENTE', 'Representante técnico del Contratista. Formulación de catálogos y estimaciones'),
('SUPERVISOR', 'Supervisión técnica de campo. Captura de reportes diarios con 6 fotos y visto bueno'),
('DIRECTOR', 'Supervisión ejecutiva, tableros de control (Curva S) y fiscalización general')
ON CONFLICT (nombre_rol) DO NOTHING;
