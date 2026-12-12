import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { EstimacionesService } from './estimaciones.service.js';
import { generarPdfEstimacion } from './utils/estimacion-pdf.util.js';
import { Estimacion } from './entities/estimacion.entity.js';
import { DetalleEstimacion } from './entities/detalle-estimacion.entity.js';
import { FiniquitoObra } from './entities/finiquito-obra.entity.js';
import { Obra } from '../obras/entities/obra.entity.js';
import { Catalogo } from '../catalogos/entities/catalogo.entity.js';
import { Concepto } from '../catalogos/entities/concepto.entity.js';
import { Convenio } from '../catalogos/entities/convenio.entity.js';
import { ReporteDiario } from '../reportes/entities/reporte-diario.entity.js';
import { User } from '../users/entities/user.entity.js';
import { numeroALetrasMXN } from './utils/numero-a-letras.util.js';
import { RoleEnum } from '../../common/enums/role.enum.js';

describe('EstimacionesService - Retenciones, Dashboard Ejecutivo y Finiquito (HU-062 a HU-070)', () => {
  let service: EstimacionesService;
  let estimacionRepo: any;
  let detalleRepo: any;
  let finiquitoRepo: any;
  let obraRepo: any;
  let catalogoRepo: any;
  let convenioRepo: any;
  let reporteRepo: any;

  const mockObra = {
    id_obra: 1,
    clave_obra: 'OBRA-IPN-2026-01',
    nombre_obra: 'Construcción de Edificio de Gobierno UPIICSA Hidalgo',
    numero_contrato: 'LPI-SRO-DCAGI-2026',
    fecha_contrato: '2026-01-15',
    dependencia_convocante: 'INSTITUTO POLITÉCNICO NACIONAL',
    razon_social_contratista: 'GRUPO CONSTRUCTOR S.A. DE C.V.',
    rfc_contratista: 'GCO990101ABC',
    presupuesto_autorizado: 100000000,
    porcentaje_anticipo: 10,
    fecha_inicio_programada: '2026-01-15',
    fecha_termino_programada: '2026-12-31',
    estatus: 'EN_EJECUCION',
    activo: true,
    asignaciones: [
      { id_usuario: 3, rol_en_obra: 'RESIDENTE', activo: true, usuario: { nombre_completo: 'Ing. Carlos Residente' } },
      { id_usuario: 4, rol_en_obra: 'SUPERINTENDENTE', activo: true, usuario: { nombre_completo: 'Ing. Roberto Superintendente' } },
      { id_usuario: 5, rol_en_obra: 'SUPERVISOR', activo: true, usuario: { nombre_completo: 'Ing. Laura Supervisora' } },
    ],
  };

  const mockConceptos = [
    {
      id_concepto: 10,
      clave_concepto: 'IB.01.B',
      descripcion: 'Excavación en cepa',
      unidad_medida: 'm2',
      cantidad: 100,
      costo_directo_unitario: 50000,
      partida: 'CIMENTACIÓN',
      partida_rel: { codigo_partida: 'IB.01', nombre_partida: 'CIMENTACIÓN' },
      activo: true,
    },
    {
      id_concepto: 11,
      clave_concepto: 'IB.01.C',
      descripcion: 'Cimentación profunda',
      unidad_medida: 'm2',
      cantidad: 100,
      costo_directo_unitario: 13000,
      partida: 'CIMENTACIÓN',
      partida_rel: { codigo_partida: 'IB.01', nombre_partida: 'CIMENTACIÓN' },
      activo: true,
    },
    {
      id_concepto: 12,
      clave_concepto: 'ES.05.A',
      descripcion: 'Muros de carga',
      unidad_medida: 'm2',
      cantidad: 100,
      costo_directo_unitario: 20000,
      partida: 'OBRA GRIS',
      partida_rel: { codigo_partida: 'ES.05', nombre_partida: 'OBRA GRIS' },
      activo: true,
    },
    {
      id_concepto: 13,
      clave_concepto: 'ES.05.B',
      descripcion: 'Aplanados',
      unidad_medida: 'm2',
      cantidad: 100,
      costo_directo_unitario: 20000,
      partida: 'OBRA GRIS',
      partida_rel: { codigo_partida: 'ES.05', nombre_partida: 'OBRA GRIS' },
      activo: true,
    },
  ];

  const mockEstimacion1 = {
    id_estimacion: 1,
    id_obra: 1,
    obra: mockObra,
    id_superintendente: 4,
    superintendente: { nombre_completo: 'Ing. Roberto Superintendente' },
    numero_estimacion: 1,
    periodo_inicio: '2026-10-01',
    periodo_fin: '2026-10-31',
    fecha_corte: '2026-10-31',
    importe_bruto: 4830000,
    amortizacion_anticipo: 483000,
    subtotal: 4347000,
    iva: 695520,
    retencion_5_al_millar: 24150,
    retencion_atraso_programa: 0,
    otras_retenciones: 0,
    total_a_pagar: 5018370,
    es_finiquito: false,
    estatus_semaforo: 'VERDE',
    detalles: [
      { id_concepto: 10, cantidad_ejecutada: 55, precio_unitario: 50000, concepto: mockConceptos[0] },
      { id_concepto: 11, cantidad_ejecutada: 40, precio_unitario: 13000, concepto: mockConceptos[1] },
      { id_concepto: 12, cantidad_ejecutada: 39, precio_unitario: 20000, concepto: mockConceptos[2] },
      { id_concepto: 13, cantidad_ejecutada: 39, precio_unitario: 20000, concepto: mockConceptos[3] },
    ],
  };

  beforeEach(async () => {
    estimacionRepo = {
      create: vi.fn((d) => ({ id_estimacion: 2, ...d })),
      save: vi.fn(async (d) => ({ id_estimacion: d.id_estimacion || 2, ...d })),
      find: vi.fn().mockResolvedValue([mockEstimacion1]),
      findOne: vi.fn().mockResolvedValue(mockEstimacion1),
    };
    detalleRepo = {
      create: vi.fn((d) => d),
      save: vi.fn(async (d) => d),
    };
    finiquitoRepo = {
      create: vi.fn((d) => ({ id_finiquito: 1, ...d })),
      save: vi.fn(async (d) => ({ id_finiquito: d.id_finiquito || 1, ...d })),
      find: vi.fn().mockResolvedValue([]),
      findOne: vi.fn(),
    };
    obraRepo = {
      find: vi.fn().mockResolvedValue([mockObra]),
      findOne: vi.fn().mockResolvedValue(mockObra),
      save: vi.fn(async (o) => o),
    };
    catalogoRepo = {
      find: vi.fn().mockResolvedValue([{ id_catalogo: 1, conceptos: mockConceptos }]),
    };
    convenioRepo = {
      find: vi.fn().mockResolvedValue([]),
    };
    reporteRepo = {
      find: vi.fn().mockResolvedValue([
        {
          id_reporte: 1,
          id_obra: 1,
          fecha_reporte: '2026-06-15',
          avance_fisico_acumulado: 25.0,
          incidencias: [{ estatus: 'Solucionado' }],
        },
        {
          id_reporte: 2,
          id_obra: 1,
          fecha_reporte: '2026-10-31',
          avance_fisico_acumulado: 48.3,
          incidencias: [],
        },
      ]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EstimacionesService,
        { provide: getRepositoryToken(Estimacion), useValue: estimacionRepo },
        { provide: getRepositoryToken(DetalleEstimacion), useValue: detalleRepo },
        { provide: getRepositoryToken(FiniquitoObra), useValue: finiquitoRepo },
        { provide: getRepositoryToken(Obra), useValue: obraRepo },
        { provide: getRepositoryToken(Catalogo), useValue: catalogoRepo },
        { provide: getRepositoryToken(Concepto), useValue: { find: vi.fn() } },
        { provide: getRepositoryToken(Convenio), useValue: convenioRepo },
        { provide: getRepositoryToken(ReporteDiario), useValue: reporteRepo },
        { provide: getRepositoryToken(User), useValue: { findOne: vi.fn() } },
      ],
    }).compile();

    service = module.get<EstimacionesService>(EstimacionesService);
  });

  it('HU-062: debe calcular la amortización proporcional del anticipo y topar al saldo por amortizar (Art. 143 RLOPSRM)', () => {
    const res = service.calcularAmortizacionAnticipo({
      montoContrato: 100000000,
      porcentajeAnticipo: 10,
      amortizadoAcumuladoAnterior: 0,
      importeEstimacionBruto: 4830000,
    });

    expect(res.importe_anticipo).toBe(10000000);
    expect(res.amortizacion_actual).toBe(483000);
    expect(res.saldo_por_amortizar).toBe(9517000);

    // En estimación de finiquito debe amortizar el saldo restante íntegro
    const finiquito = service.calcularAmortizacionAnticipo({
      montoContrato: 100000000,
      porcentajeAnticipo: 10,
      amortizadoAcumuladoAnterior: 9800000,
      importeEstimacionBruto: 500000,
      esFiniquito: true,
    });
    expect(finiquito.amortizacion_actual).toBe(200000);
    expect(finiquito.saldo_por_amortizar).toBe(0);
  });

  it('HU-063: debe calcular la retención del 5 al millar (0.5% S.F.P.) sobre el importe bruto sin IVA', () => {
    const res = service.calcularRetencionCincoAlMillar(4830000);
    expect(res.base_calculo).toBe(4830000);
    expect(res.tasa_aplicada).toBe(0.005);
    expect(res.retencion_5_al_millar).toBe(24150);
  });

  it('HU-064 & ESTIMACION.xls: debe construir las 3 hojas exactas (Carátula, Portada, Resumen), neto a recibir y PDF válido', async () => {
    const formato = await service.obtenerFormatoEstCliente(1);

    expect(formato.importes_sin_iva.estimacion_actual).toBe(4830000);
    expect(formato.neto_a_recibir.amortizacion_anticipo).toBe(483000);
    expect(formato.neto_a_recibir.subtotal).toBe(4347000);
    expect(formato.neto_a_recibir.iva).toBe(695520);
    expect(formato.neto_a_recibir.retencion_5_al_millar).toBe(24150);
    expect(formato.neto_a_recibir.neto_a_recibir).toBe(5018370);
    expect(formato.resumen_partidas).toHaveLength(2);
    expect(formato.resumen_partidas[0].importe).toBe(3270000);
    expect(formato.resumen_partidas[1].importe).toBe(1560000);
    expect(numeroALetrasMXN(4830000)).toContain('CUATRO MILLONES OCHOCIENTOS TREINTA MIL PESOS 00/100 M.N.');

    const pdf = await service.generarPdfEstimacion(1);
    const pdfStr = pdf.buffer.toString('utf-8');
    expect(pdfStr.startsWith('%PDF-1.4')).toBe(true);
    expect(pdfStr).toContain('CAR\\301TULA DE ESTIMACI\\323N');
    expect(pdfStr).toContain('RESUMEN POR PARTIDA');

    const balance = await service.obtenerBalanceObra(1);
    expect(balance.retencion_5_al_millar_acumulada).toBe(24150);
    expect(balance.anticipo_amortizado).toBe(483000);
    expect(balance.total_neto_autorizado_pagado).toBe(5018370);
  });

  it('HU-065, HU-066, HU-067: debe retornar indicadores ejecutivos, avance físico y avance financiero para Director', async () => {
    const dash = await service.obtenerDashboardEjecutivo();

    expect(dash.resumen_ejecutivo.total_obras).toBe(1);
    expect(dash.resumen_ejecutivo.avance_fisico_promedio_pct).toBe(48.3);
    expect(dash.resumen_ejecutivo.avance_financiero_global_pct).toBe(4.83);
    expect(dash.resumen_ejecutivo.retenciones_5_al_millar_totales).toBe(24150);
    expect(dash.obras[0].avance_fisico_pct).toBe(48.3);
    expect(dash.obras[0].avance_financiero_pct).toBe(4.83);
  });

  it('HU-068: debe generar la Curva S ejecutiva con serie programada, física real y financiera real', async () => {
    const curva = await service.obtenerCurvaSObra(1);

    expect(curva.puntos).toHaveLength(7);
    expect(curva.puntos[0].programado_pct).toBe(0);
    expect(curva.puntos[curva.puntos.length - 1].programado_pct).toBe(100);
    expect(curva.puntos[curva.puntos.length - 1].fisico_real_pct).toBe(48.3);
    expect(curva.puntos[curva.puntos.length - 1].financiero_real_pct).toBe(4.83);
  });

  it('HU-069 & HU-070: debe concatenar balance final y generar precálculo para Acta de Finiquito con garantías y PDF', async () => {
    const balanceFinal = await service.obtenerBalanceFinalObra(1);
    expect(balanceFinal.estimacion_final?.numero_estimacion).toBe(1);
    expect(balanceFinal.supervision_campo.total_reportes_diarios).toBe(2);
    expect(balanceFinal.supervision_campo.avance_fisico_final_pct).toBe(48.3);

    const fin = await service.generarPrecalculoFiniquito(
      1,
      { id_usuario: 3 },
      {
        fecha_finiquito: '2026-12-10',
        estatus_fianza_vicios_ocultos: 'CONSTITUIDA_10_PORCIENTO',
        deductivas_penalizaciones: 0,
      },
    );

    expect(fin.folio_finiquito).toBe('FIN-OBRA-IPN-2026-01-001');
    expect(fin.monto_fianza_vicios_ocultos).toBe(483000); // 10% del monto ejercido (4,830,000)
    expect(fin.estatus_fianza_cumplimiento).toBe('LIBERABLE_CONTRA_VICIOS_OCULTOS');
    expect(fin.estatus).toBe('PRECALCULO');

    // No debe permitir formalizar si queda saldo de anticipo pendiente de amortizar
    finiquitoRepo.findOne.mockResolvedValue({ ...fin, obra: mockObra });
    await expect(service.formalizarFiniquito(1)).rejects.toThrow(BadRequestException);

    // Si anticipo está 100% amortizado, formaliza correctamente
    finiquitoRepo.findOne.mockResolvedValue({ ...fin, saldo_anticipo_por_amortizar: 0, obra: mockObra });
    const formalizado = await service.formalizarFiniquito(1);
    expect(formalizado.estatus).toBe('FORMALIZADO');

    // Validar que Supervisor no pueda autorizar pago definitivo (VERDE)
    await expect(
      service.actualizarSemaforo(1, { rol: { nombre_rol: RoleEnum.SUPERVISOR } }, { estatus_semaforo: 'VERDE' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('debe resolver conceptos estimables desde catálogo modificado + extraordinarios y acumular historial previo por linaje', async () => {
    catalogoRepo.find.mockResolvedValue([
      {
        id_catalogo: 1,
        tipo_catalogo: 'ORIGINAL',
        version: 1,
        activo: true,
        conceptos: mockConceptos,
      },
      {
        id_catalogo: 2,
        tipo_catalogo: 'MODIFICADO',
        version: 2,
        activo: true,
        conceptos: [
          {
            ...mockConceptos[0],
            id_concepto: 100,
            id_concepto_origen: 10,
            cantidad: 120,
          },
        ],
      },
      {
        id_catalogo: 3,
        tipo_catalogo: 'EXTRAORDINARIO',
        version: 1,
        activo: true,
        conceptos: [
          {
            id_concepto: 200,
            clave_concepto: 'EXT-001',
            descripcion: 'Trabajo extraordinario',
            unidad_medida: 'm3',
            cantidad: 20,
            costo_directo_unitario: 1000,
            partida: 'TRABAJOS EXTRAORDINARIOS',
            es_extraordinario: true,
            activo: true,
          },
        ],
      },
    ]);

    const estimables = await service.obtenerConceptosEstimables(1);
    expect(estimables).toHaveLength(2);
    const modConcepto = estimables.find((c) => c.id_concepto === 100);
    expect(modConcepto?.estimado_anterior).toBe(55);
    expect(modConcepto?.por_ejecutar).toBe(65);
    expect(estimables.some((c) => c.clave_concepto === 'EXT-001' && c.es_extraordinario)).toBe(true);
  });

  it('debe rechazar formulación de estimaciones en obras FINIQUITADAS y exigir fianza de vicios ocultos al formalizar finiquito', async () => {
    obraRepo.findOne.mockResolvedValue({ ...mockObra, estatus: 'FINIQUITADA' });
    await expect(
      service.crearEstimacion(
        { id_usuario: 1, rol: { nombre_rol: RoleEnum.ADMINISTRADOR } },
        {
          id_obra: 1,
          periodo_inicio: '2026-11-01',
          periodo_fin: '2026-11-30',
          detalles: [{ id_concepto: 10, cantidad_ejecutada: 5 }],
        },
      ),
    ).rejects.toThrow(BadRequestException);

    finiquitoRepo.findOne.mockResolvedValue({
      id_finiquito: 1,
      estatus: 'PRECALCULO',
      saldo_anticipo_por_amortizar: 0,
      estatus_fianza_vicios_ocultos: 'PENDIENTE',
      obra: mockObra,
    });
    await expect(service.formalizarFiniquito(1)).rejects.toThrow(BadRequestException);
  });

  it('debe hacer cumplir la máquina de estados del Semáforo (AMARILLO -> NARANJA -> VERDE) y la inmutabilidad en VERDE', async () => {
    const estAmarilla = {
      ...mockEstimacion1,
      id_estimacion: 50,
      estatus_semaforo: 'AMARILLO',
      observaciones_semaforo: null,
    };
    estimacionRepo.findOne.mockResolvedValue(estAmarilla);

    // Residente no puede saltarse al Supervisor pasando AMARILLO -> VERDE
    await expect(
      service.actualizarSemaforo(50, { rol: { nombre_rol: RoleEnum.RESIDENTE } }, { estatus_semaforo: 'VERDE' }),
    ).rejects.toThrow(BadRequestException);

    // Supervisor da VoBo: AMARILLO -> NARANJA
    const naranja = await service.actualizarSemaforo(
      50,
      { rol: { nombre_rol: RoleEnum.SUPERVISOR } },
      { estatus_semaforo: 'NARANJA', observaciones_semaforo: 'Números generadores verificados' },
    );
    expect(naranja.estatus_semaforo).toBe('NARANJA');

    // Residente autoriza: NARANJA -> VERDE
    const verde = await service.actualizarSemaforo(
      50,
      { rol: { nombre_rol: RoleEnum.RESIDENTE } },
      { estatus_semaforo: 'VERDE' },
    );
    expect(verde.estatus_semaforo).toBe('VERDE');

    // En VERDE queda inmutable
    await expect(
      service.actualizarSemaforo(50, { rol: { nombre_rol: RoleEnum.RESIDENTE } }, { estatus_semaforo: 'ROJO' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('debe rechazar periodos traslapados, saldo neto negativo por deducciones, fecha de finiquito inválida y estimaciones sin autorizar en finiquito', async () => {
    // 1. Periodo traslapado con mockEstimacion1 (2026-10-01 al 2026-10-31)
    await expect(
      service.crearEstimacion(
        { id_usuario: 4, rol: { nombre_rol: RoleEnum.SUPERINTENDENTE } },
        {
          id_obra: 1,
          periodo_inicio: '2026-10-15',
          periodo_fin: '2026-11-15',
          detalles: [{ id_concepto: 10, cantidad_ejecutada: 5 }],
        },
      ),
    ).rejects.toThrow(BadRequestException);

    // 2. Otras retenciones que vuelven negativo el neto a pagar
    await expect(
      service.crearEstimacion(
        { id_usuario: 4, rol: { nombre_rol: RoleEnum.SUPERINTENDENTE } },
        {
          id_obra: 1,
          periodo_inicio: '2026-11-01',
          periodo_fin: '2026-11-15',
          otras_retenciones: 99999999,
          detalles: [{ id_concepto: 10, cantidad_ejecutada: 1 }],
        },
      ),
    ).rejects.toThrow(BadRequestException);

    // 3. Fecha finiquito anterior a fecha recepción física
    await expect(
      service.generarPrecalculoFiniquito(
        1,
        { id_usuario: 3 },
        {
          fecha_recepcion_fisica: '2026-11-20',
          fecha_finiquito: '2026-11-10',
        },
      ),
    ).rejects.toThrow(BadRequestException);

    // 4. Formalizar finiquito existiendo estimaciones pendientes en NARANJA/AMARILLO
    finiquitoRepo.findOne.mockResolvedValue({
      id_finiquito: 1,
      id_obra: 1,
      estatus: 'PRECALCULO',
      saldo_anticipo_por_amortizar: 0,
      estatus_fianza_vicios_ocultos: 'VIGENTE',
      obra: mockObra,
    });
    estimacionRepo.find.mockResolvedValue([{ ...mockEstimacion1, estatus_semaforo: 'NARANJA' }]);
    await expect(service.formalizarFiniquito(1)).rejects.toThrow(BadRequestException);
  });

  it('debe paginar dinámicamente la Hoja Portada y Hoja Resumen en el PDF oficial de Estimación con >28 conceptos', () => {
    const conceptosExtensos = Array.from({ length: 35 }, (_, i) => ({
      consecutivo: i + 1,
      especificacion_num: `CON-${String(i + 1).padStart(3, '0')}`,
      concepto_obra: `Concepto de obra pública número ${i + 1} con descripción extensa`,
      unidad: 'm2',
      segun_proyecto: 100,
      hasta_estimacion_anterior: 20,
      de_esta_estimacion: 30,
      total_estimado: 50,
      por_ejecutar: 50,
      precio_unitario: 1500,
      importe: 45000,
    }));

    const pdfRes = generarPdfEstimacion({
      dependencia: 'GOBIERNO DE LA CIUDAD DE MÉXICO - SOBSE',
      subdireccion: 'SUBDIRECCIÓN DE OBRAS',
      gerencia: 'GERENCIA DE SUPERVISIÓN',
      fecha_emision: '2026-11-15',
      descripcion_obra: 'Construcción de Edificio de Gobierno UPIICSA Hidalgo',
      clave_obra: 'OBRA-IPN-2026-01',
      lugar_obra: 'Ciudad de México',
      contrato: {
        numero_contrato: 'LPI-SRO-DCAGI-2026',
        fecha_contrato: '2026-01-15',
        numero_adendum: 'N/A',
        fecha_adendum: 'N/A',
        fianza_cumplimiento: 'FIA-CUMP-01',
        fianza_anticipo: 'FIA-ANT-01',
        periodo_autorizado: 'Del 2026-01-15 al 2026-12-31',
      },
      contratista: {
        razon_social: 'GRUPO CONSTRUCTOR S.A. DE C.V.',
        rfc: 'GCO990101ABC',
        registro_iva: 'REG-IVA-01',
        registro_cmic: 'CMIC-01',
        registro_padron: 'PAD-01',
      },
      estimacion: {
        id_estimacion: 2,
        numero_estimacion: 2,
        numero_texto: 'DOS',
        periodo: 'Del 2026-11-01 al 2026-11-15',
        estatus_semaforo: 'NARANJA',
      },
      importes_sin_iva: {
        importe_contrato: 100000000,
        estimado_acumulado_anterior: 4830000,
        porcentaje_anterior: 4.83,
        estimacion_actual: 990000,
        porcentaje_actual: 0.99,
        estimado_acumulado_actual: 5820000,
        porcentaje_acumulado_actual: 5.82,
        saldo_por_estimar: 94180000,
        porcentaje_saldo: 94.18,
      },
      del_anticipo: {
        porcentaje_anticipo_contrato: 10,
        importe_anticipo: 10000000,
        amortizado_acumulado_anterior: 483000,
        porcentaje_amortizado_anterior: 4.83,
        amortizacion_actual: 99000,
        porcentaje_amortizacion_actual: 0.99,
        amortizado_acumulado_actual: 582000,
        porcentaje_amortizado_actual: 5.82,
        saldo_por_amortizar: 9418000,
        porcentaje_saldo_anticipo: 94.18,
      },
      neto_a_recibir: {
        importe_estimacion: 990000,
        amortizacion_anticipo: 99000,
        subtotal: 891000,
        iva: 142560,
        retencion_5_al_millar: 4950,
        retencion_atraso_programa: 0,
        otras_retenciones: 0,
        neto_a_recibir: 1028610,
      },
      partidas_portada: [
        { codigo_partida: '01', nombre_partida: 'PRELIMINARES', conceptos: conceptosExtensos },
      ],
      resumen_partidas: [
        { codigo_partida: '01', nombre_partida: 'PRELIMINARES', importe: 990000 },
      ],
      importe_bruto_letras: '(NOVECIENTOS NOVENTA MIL PESOS 00/100 M.N.)',
      neto_recibir_letras: '(UN MILLÓN VEINTIOCHO MIL SEISCIENTOS DIEZ PESOS 00/100 M.N.)',
      firmas: {
        residente: 'Ing. Carlos Residente',
        superintendente: 'Ing. Roberto Superintendente',
        supervisor: 'Ing. Laura Supervisora',
      },
    });

    const pdfStr = pdfRes.buffer.toString('latin1');
    expect(pdfStr.startsWith('%PDF-1.4')).toBe(true);
    expect(pdfStr.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(pdfStr).toContain('/Count 4'); // 1 Carátula + 2 Portada (22 conceptos) + 1 Resumen
  });
});
