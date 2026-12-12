import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import App from './App';

const mockDirector = {
  id_usuario: 2,
  nombre_completo: 'Dr. Alejandro Vega (Director General)',
  correo_electronico: 'director@lopsrm.gob.mx',
  id_rol: 5,
  rol: {
    id_rol: 5,
    nombre_rol: 'DIRECTOR',
    descripcion: 'Supervisión ejecutiva y tableros de control',
  },
  activo: true,
};

const mockResidente = {
  id_usuario: 3,
  nombre_completo: 'Ing. Carlos Mendoza (Residente)',
  correo_electronico: 'residente@lopsrm.gob.mx',
  cedula_profesional: 'CED-RES-445566',
  id_rol: 2,
  rol: {
    id_rol: 2,
    nombre_rol: 'RESIDENTE',
    descripcion: 'Representante de la Dependencia convocante',
  },
  activo: true,
};

const mockSupervisor = {
  id_usuario: 5,
  nombre_completo: 'Ing. Laura Torres (Supervisora)',
  correo_electronico: 'supervisor@lopsrm.gob.mx',
  id_rol: 4,
  rol: {
    id_rol: 4,
    nombre_rol: 'SUPERVISOR',
    descripcion: 'Supervisión técnica de campo',
  },
  activo: true,
};

const mockObra = {
  id_obra: 101,
  clave_obra: 'OBRA-2026-IPN-01',
  nombre_obra: 'Construcción de Edificio de Gobierno Campus Hidalgo',
  numero_contrato: 'LPI-SRO-DCAGI',
  presupuesto_autorizado: 100000000,
  porcentaje_anticipo: 10,
  fecha_inicio_programada: '2026-01-15',
  fecha_termino_programada: '2026-12-31',
  estatus: 'EN_EJECUCION',
  activo: true,
  asignaciones: [
    { id_asignacion: 1, id_obra: 101, id_usuario: 3, rol_en_obra: 'RESIDENTE', activo: true, usuario: mockResidente },
    { id_asignacion: 2, id_obra: 101, id_usuario: 5, rol_en_obra: 'SUPERVISOR', activo: true, usuario: mockSupervisor },
  ],
};

const mockFormatoCliente = {
  dependencia: 'INSTITUTO POLITÉCNICO NACIONAL',
  subdireccion: 'SUBDIRECCIÓN DE CONTROL DE OBRAS',
  gerencia: 'GERENCIA DE SUPERVISIÓN',
  fecha_emision: '2026-10-31',
  descripcion_obra: 'Construcción de Edificio de Gobierno Campus Hidalgo',
  clave_obra: 'OBRA-2026-IPN-01',
  lugar_obra: 'Hidalgo',
  contrato: {
    numero_contrato: 'LPI-SRO-DCAGI',
    fecha_contrato: '2026-01-15',
    numero_adendum: 'N/A',
    fecha_adendum: 'N/A',
    fianza_cumplimiento: 'En expediente',
    fianza_anticipo: 'En expediente',
    periodo_autorizado: 'Del 2026-01-15 al 2026-12-31',
  },
  contratista: {
    razon_social: 'GRUPO CARSO',
    rfc: 'GCA010101XYZ',
    registro_iva: 'N/A',
    registro_cmic: 'N/A',
    registro_padron: 'N/A',
  },
  estimacion: {
    id_estimacion: 1,
    numero_estimacion: 1,
    numero_texto: 'UNO',
    periodo: 'Del 2026-10-01 al 2026-10-31',
    estatus_semaforo: 'NARANJA',
  },
  importes_sin_iva: {
    importe_contrato: 100000000,
    estimado_acumulado_anterior: 0,
    porcentaje_anterior: 0,
    estimacion_actual: 4830000,
    porcentaje_actual: 4.83,
    estimado_acumulado_actual: 4830000,
    porcentaje_acumulado_actual: 4.83,
    saldo_por_estimar: 95170000,
    porcentaje_saldo: 95.17,
  },
  del_anticipo: {
    porcentaje_anticipo_contrato: 10,
    importe_anticipo: 10000000,
    amortizado_acumulado_anterior: 0,
    porcentaje_amortizado_anterior: 0,
    amortizacion_actual: 483000,
    porcentaje_amortizacion_actual: 4.83,
    amortizado_acumulado_actual: 483000,
    porcentaje_amortizado_actual: 4.83,
    saldo_por_amortizar: 9517000,
    porcentaje_saldo_anticipo: 95.17,
  },
  neto_a_recibir: {
    importe_estimacion: 4830000,
    amortizacion_anticipo: 483000,
    subtotal: 4347000,
    iva: 695520,
    retencion_5_al_millar: 24150,
    retencion_atraso_programa: 0,
    otras_retenciones: 0,
    neto_a_recibir: 5018370,
  },
  partidas_portada: [
    {
      codigo_partida: 'IB.01',
      nombre_partida: 'CIMENTACIÓN',
      conceptos: [
        {
          consecutivo: 1,
          especificacion_num: 'IB.01.B',
          concepto_obra: 'Excavación',
          unidad: 'm2',
          segun_proyecto: 100,
          hasta_estimacion_anterior: 0,
          de_esta_estimacion: 55,
          total_estimado: 55,
          por_ejecutar: 45,
          precio_unitario: 50000,
          importe: 2750000,
        },
      ],
    },
  ],
  resumen_partidas: [
    { codigo_partida: 'IB.01', nombre_partida: 'CIMENTACIÓN', importe: 3270000 },
    { codigo_partida: 'ES.05', nombre_partida: 'OBRA GRIS', importe: 1560000 },
  ],
  importe_bruto_letras: '(CUATRO MILLONES OCHOCIENTOS TREINTA MIL PESOS 00/100 M.N.)',
  neto_recibir_letras: '(CINCO MILLONES DIECIOCHO MIL TRESCIENTOS SETENTA PESOS 00/100 M.N.)',
};

describe('Sprint 9: Retenciones, ESTIMACION.xls, Dashboard Ejecutivo, Curva S y Finiquito (HU-062 a HU-070) + Corrección Sprint 8', () => {
  beforeEach(() => {
    localStorage.clear();
    if (!globalThis.URL.createObjectURL) {
      globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
      globalThis.URL.revokeObjectURL = vi.fn();
    }

    vi.spyOn(globalThis, 'fetch').mockImplementation((input: any, init?: any) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = init?.method || 'GET';

      if (url.includes('/api/v1/auth/profile')) {
        const stored = JSON.parse(localStorage.getItem('lopsrm_user') || JSON.stringify(mockResidente));
        return Promise.resolve(new Response(JSON.stringify(stored), { status: 200 }));
      }
      if (url.includes('/api/v1/obras/mis-obras') || (url.includes('/api/v1/obras') && method === 'GET')) {
        return Promise.resolve(new Response(JSON.stringify([mockObra]), { status: 200 }));
      }
      if (url.includes('/api/v1/estimaciones/obra/101/balance-final')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id_obra: 101,
              clave_obra: 'OBRA-2026-IPN-01',
              nombre_obra: mockObra.nombre_obra,
              numero_contrato: mockObra.numero_contrato,
              monto_contrato_original: 100000000,
              monto_convenios: 0,
              monto_total_autorizado: 100000000,
              anticipo_otorgado: 10000000,
              anticipo_amortizado: 10000000,
              saldo_anticipo_por_amortizar: 0,
              total_estimado_bruto: 4830000,
              saldo_contrato_por_estimar: 95170000,
              avance_financiero_pct: 4.83,
              retencion_5_al_millar_acumulada: 24150,
              retencion_atraso_acumulada: 0,
              iva_acumulado: 695520,
              total_neto_estimado: 5018370,
              total_neto_autorizado_pagado: 5018370,
              saldo_neto_pendiente_autorizar: 0,
              economias_no_ejercidas: 95170000,
              excedentes_sobre_contrato: 0,
              estimacion_final: {
                id_estimacion: 1,
                numero_estimacion: 1,
                periodo_inicio: '2026-10-01',
                periodo_fin: '2026-10-31',
                importe_bruto: 4830000,
                amortizacion_anticipo: 483000,
                retencion_5_al_millar: 24150,
                total_a_pagar: 5018370,
                estatus_semaforo: 'VERDE',
              },
              supervision_campo: {
                total_reportes_diarios: 12,
                fecha_primer_reporte: '2026-10-01',
                fecha_ultimo_reporte: '2026-10-31',
                avance_fisico_final_pct: 52.0,
                incidencias_totales: 2,
                incidencias_pendientes: 0,
                incidencias_solucionadas: 2,
              },
              listo_para_finiquito: true,
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes('/api/v1/estimaciones/obra/101/finiquito/precalculo') && method === 'POST') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id_finiquito: 1,
              folio_finiquito: 'FIN-OBRA-2026-IPN-01-001',
              fecha_finiquito: '2026-12-03',
              monto_total_autorizado: 100000000,
              monto_total_estimado: 4830000,
              anticipo_otorgado: 10000000,
              anticipo_amortizado: 10000000,
              saldo_anticipo_por_amortizar: 0,
              retencion_5_al_millar_acumulada: 24150,
              retenciones_atraso_acumuladas: 0,
              deductivas_penalizaciones: 0,
              total_neto_pagado: 5018370,
              saldo_final_liquidacion: 0,
              avance_fisico_final: 52.0,
              avance_financiero_final: 4.83,
              estatus_fianza_cumplimiento: 'LIBERABLE_CONTRA_VICIOS_OCULTOS',
              estatus_fianza_anticipo: 'AMORTIZADA_TOTALMENTE',
              estatus_fianza_vicios_ocultos: 'CONSTITUIDA_10_PORCIENTO',
              monto_fianza_vicios_ocultos: 483000,
              estatus: 'PRECALCULO',
            }),
            { status: 201 },
          ),
        );
      }
      if (url.includes('/api/v1/estimaciones/obra/101/finiquito') && method === 'GET') {
        return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
      }
      if (url.includes('/api/v1/estimaciones/obra/101/balance')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              monto_contrato_original: 100000000,
              monto_convenios: 0,
              monto_total_autorizado: 100000000,
              porcentaje_anticipo: 10,
              anticipo_otorgado: 10000000,
              anticipo_amortizado: 483000,
              saldo_anticipo_por_amortizar: 9517000,
              total_estimado_bruto: 4830000,
              saldo_contrato_por_estimar: 95170000,
              avance_financiero_pct: 4.83,
              retencion_5_al_millar_acumulada: 24150,
              retencion_atraso_acumulada: 0,
              otras_retenciones_acumuladas: 0,
              total_deducciones_y_retenciones: 507150,
              subtotal_gravable: 4347000,
              iva_acumulado: 695520,
              total_neto_estimado: 5018370,
              total_neto_autorizado_pagado: 0,
              saldo_neto_pendiente_autorizar: 5018370,
              cantidad_estimaciones: 1,
              estimaciones_autorizadas: 0,
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes('/api/v1/estimaciones/1/formato')) {
        return Promise.resolve(new Response(JSON.stringify(mockFormatoCliente), { status: 200 }));
      }
      if (url.includes('/api/v1/estimaciones/obra/101')) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id_estimacion: 1,
                id_obra: 101,
                numero_estimacion: 1,
                periodo_inicio: '2026-10-01',
                periodo_fin: '2026-10-31',
                importe_bruto: 4830000,
                amortizacion_anticipo: 483000,
                subtotal: 4347000,
                iva: 695520,
                retencion_5_al_millar: 24150,
                retencion_atraso_programa: 0,
                otras_retenciones: 0,
                total_a_pagar: 5018370,
                es_finiquito: false,
                estatus_semaforo: 'NARANJA',
              },
            ]),
            { status: 200 },
          ),
        );
      }
      if (url.includes('/api/v1/estimaciones/dashboard/ejecutivo')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              resumen_ejecutivo: {
                total_obras: 1,
                obras_en_ejecucion: 1,
                obras_terminadas_o_finiquitadas: 0,
                obras_suspendidas: 0,
                presupuesto_total_contratado: 100000000,
                monto_total_ejercido: 4830000,
                saldo_total_por_ejercer: 95170000,
                avance_fisico_promedio_pct: 52.0,
                avance_financiero_global_pct: 4.83,
                retenciones_5_al_millar_totales: 24150,
                anticipos_otorgados_totales: 10000000,
                anticipos_amortizados_totales: 483000,
              },
              obras: [
                {
                  id_obra: 101,
                  clave_obra: 'OBRA-2026-IPN-01',
                  nombre_obra: mockObra.nombre_obra,
                  numero_contrato: mockObra.numero_contrato,
                  estatus: 'EN_EJECUCION',
                  fecha_inicio_programada: '2026-01-15',
                  fecha_termino_programada: '2026-12-31',
                  presupuesto_autorizado: 100000000,
                  estimado_bruto: 4830000,
                  neto_autorizado: 5018370,
                  saldo_por_ejercer: 95170000,
                  avance_fisico_pct: 52.0,
                  avance_financiero_pct: 4.83,
                  avance_programado_pct: 60.0,
                  desviacion_fisica_pct: -8.0,
                  desviacion_fisico_financiera_pct: 47.17,
                  retencion_5_al_millar: 24150,
                  anticipo_amortizado: 483000,
                  incidencias_pendientes: 1,
                  total_reportes: 12,
                  total_estimaciones: 1,
                  semaforo_ejecutivo: 'ATENCION',
                },
              ],
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes('/api/v1/estimaciones/dashboard/obra/101/curva-s')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id_obra: 101,
              puntos: [
                { periodo: 'Inicio', fecha_corte: '2026-01-15', programado_pct: 0, fisico_real_pct: 0, financiero_real_pct: 0, desviacion_fisica: 0, desviacion_financiera: 0 },
                { periodo: 'Corte 1', fecha_corte: '2026-06-30', programado_pct: 50, fisico_real_pct: 52, financiero_real_pct: 4.83, desviacion_fisica: 2, desviacion_financiera: -45.17 },
                { periodo: 'Corte 2', fecha_corte: '2026-12-31', programado_pct: 100, fisico_real_pct: 52, financiero_real_pct: 4.83, desviacion_fisica: -48, desviacion_financiera: -95.17 },
              ],
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes('/api/v1/catalogos/obra/101')) {
        return Promise.resolve(new Response(JSON.stringify({ conceptos: [] }), { status: 200 }));
      }
      if (url.includes('/api/v1/reportes')) {
        return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
      }

      return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
    });
  });

  it('HU-062, HU-063, HU-064 & ESTIMACION.xls: el Residente visualiza Carátula de Estimación, Hoja Portada, Hoja Resumen y Balance de Retenciones', async () => {
    localStorage.setItem('lopsrm_token', 'jwt-residente');
    localStorage.setItem('lopsrm_user', JSON.stringify(mockResidente));

    const user = userEvent.setup();
    render(<App />);

    const btnEstimaciones = await screen.findByRole('button', { name: /Estimaciones y Retenciones/i });
    await user.click(btnEstimaciones);

    // Carátula de Estimación
    const caratulaHeaders = await screen.findAllByText(/CARÁTULA DE ESTIMACIÓN/i);
    expect(caratulaHeaders.length).toBeGreaterThan(0);
    expect(screen.getByText(/1\. IMPORTES SIN INCLUIR I\.V\.A\./i)).toBeInTheDocument();
    expect(screen.getByText(/2\. DEL ANTICIPO/i)).toBeInTheDocument();
    expect(screen.getByText(/3\. DEL NETO A RECIBIR/i)).toBeInTheDocument();
    expect(screen.getByText(/\$5,018,370\.00/)).toBeInTheDocument();

    // Hoja Portada
    await user.click(screen.getByRole('button', { name: /2\. Hoja Portada/i }));
    expect(await screen.findByText(/ESTIMACIÓN DE SERVICIOS EJECUTADOS/i)).toBeInTheDocument();
    expect(screen.getByText(/IB\.01\.B/)).toBeInTheDocument();

    // Hoja Resumen
    await user.click(screen.getByRole('button', { name: /3\. Hoja Resumen/i }));
    expect(await screen.findByText(/RESUMEN POR PARTIDA/i)).toBeInTheDocument();
    expect(screen.getByText(/CUATRO MILLONES OCHOCIENTOS TREINTA MIL PESOS/i)).toBeInTheDocument();

    // Balance de Retenciones
    await user.click(screen.getByRole('button', { name: /^Balance de Retenciones de Obra$/i }));
    expect(await screen.findByText(/Retención 5 al Millar Acumulada/i)).toBeInTheDocument();

    // Formular Estimación y Retenciones (Desglose paso a paso en vivo)
    await user.click(screen.getByRole('button', { name: /Formular Estimación y Retenciones/i }));
    expect(await screen.findByText(/Desglose de Operaciones de la Estimación/i)).toBeInTheDocument();
  }, 15000);

  it('HU-065 a HU-068: el Director consulta el Dashboard Ejecutivo, Avance Físico, Avance Financiero y Curva S', async () => {
    localStorage.setItem('lopsrm_token', 'jwt-director');
    localStorage.setItem('lopsrm_user', JSON.stringify(mockDirector));

    const user = userEvent.setup();
    render(<App />);

    const btnDash = await screen.findByRole('button', { name: /Dashboard Ejecutivo/i });
    await user.click(btnDash);

    expect(await screen.findByText(/Dashboard Ejecutivo de Dirección General/i)).toBeInTheDocument();
    expect(await screen.findByText(/^Avance Físico Promedio$/i)).toBeInTheDocument();
    expect(screen.getByText(/^Avance Financiero Global$/i)).toBeInTheDocument();
    expect(screen.getByText(/^Curva S Ejecutiva Acumulada$/i)).toBeInTheDocument();
    expect(screen.getByText(/Desviación Financiera/i)).toBeInTheDocument();
    expect(await screen.findByLabelText(/Gráfica Curva S Ejecutiva/i)).toBeInTheDocument();
  }, 15000);

  it('HU-069 & HU-070: el Residente consulta el Balance Final de obra y genera el precálculo para Acta de Finiquito', async () => {
    localStorage.setItem('lopsrm_token', 'jwt-residente');
    localStorage.setItem('lopsrm_user', JSON.stringify(mockResidente));

    const user = userEvent.setup();
    render(<App />);

    const btnFiniquito = await screen.findByRole('button', { name: /Balance Final y Finiquito/i });
    await user.click(btnFiniquito);

    expect(await screen.findByText(/Balance Final de Obra y Precálculo para Acta de Finiquito/i)).toBeInTheDocument();
    expect(await screen.findByText(/12 registros/i)).toBeInTheDocument();

    const btnPrecalculo = await screen.findByRole('button', { name: /Generar Precálculo de Acta de Finiquito/i });
    await user.click(btnPrecalculo);

    expect(await screen.findByText(/Precálculo para Acta de Finiquito generado correctamente/i)).toBeInTheDocument();
  }, 15000);

  it('Arreglo Sprint 8: el Reporte Diario NO permite subir PDF externos y sólo acepta fotografías de evidencia', async () => {
    localStorage.setItem('lopsrm_token', 'jwt-supervisor');
    localStorage.setItem('lopsrm_user', JSON.stringify(mockSupervisor));

    const user = userEvent.setup();
    render(<App />);

    const btnBitacora = await screen.findByRole('button', { name: /Bitácora Diaria de Supervisión/i });
    await user.click(btnBitacora);

    const btnNuevo = await screen.findByRole('button', { name: /\+ Registrar Reporte Diario/i });
    await user.click(btnNuevo);

    expect(
      await screen.findByText(/No se permite subir reportes diarios externos en PDF/i),
    ).toBeInTheDocument();

    const fileInputs = document.querySelectorAll('input[type="file"]');
    fileInputs.forEach((inp) => {
      expect(inp.getAttribute('accept') || '').not.toContain('.pdf');
    });
  }, 15000);
});
