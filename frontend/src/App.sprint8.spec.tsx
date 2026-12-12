import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import App from './App';

const mockUserSupervisor = {
  id_usuario: 5,
  nombre_completo: 'Ing. Laura Torres (Supervisora)',
  correo_electronico: 'supervisor@lopsrm.gob.mx',
  cedula_profesional: 'CED-SUP-112233',
  id_rol: 4,
  rol: {
    id_rol: 4,
    nombre_rol: 'SUPERVISOR',
    descripcion: 'Supervisión técnica de campo',
  },
  activo: true,
  fecha_registro: '2026-01-15T00:00:00.000Z',
};

const mockUserSuperintendente = {
  id_usuario: 4,
  nombre_completo: 'Ing. Roberto Gómez (Superintendente)',
  correo_electronico: 'superintendente@lopsrm.gob.mx',
  cedula_profesional: 'CED-SUPINT-778899',
  id_rol: 3,
  rol: {
    id_rol: 3,
    nombre_rol: 'SUPERINTENDENTE',
    descripcion: 'Representante técnico del Contratista',
  },
  activo: true,
  fecha_registro: '2026-01-15T00:00:00.000Z',
};

const mockUserAdmin = {
  id_usuario: 1,
  nombre_completo: 'Lic. Administrador General',
  correo_electronico: 'admin@lopsrm.gob.mx',
  id_rol: 1,
  rol: {
    id_rol: 1,
    nombre_rol: 'ADMINISTRADOR',
    descripcion: 'Gobierno de la plataforma',
  },
  activo: true,
  fecha_registro: '2026-01-01T00:00:00.000Z',
};

const mockObra = {
  id_obra: 101,
  clave_obra: 'OBRA-2026-CDMX-01',
  nombre_obra: 'Construcción de Puente Vehicular Eje 5',
  numero_contrato: 'DGCOP-ADU-2026-001',
  presupuesto_autorizado: 5000000,
  porcentaje_anticipo: 30,
  fecha_inicio_programada: '2026-11-01',
  fecha_termino_programada: '2027-05-30',
  estatus: 'EN_EJECUCION' as const,
  activo: true,
  asignaciones: [
    {
      id_asignacion: 1,
      id_obra: 101,
      id_usuario: 5,
      rol_en_obra: 'SUPERVISOR' as const,
      activo: true,
      usuario: mockUserSupervisor,
    },
    {
      id_asignacion: 2,
      id_obra: 101,
      id_usuario: 4,
      rol_en_obra: 'SUPERINTENDENTE' as const,
      activo: true,
      usuario: mockUserSuperintendente,
    },
  ],
};

const mockReporteExistente = {
  id_reporte: 1,
  id_obra: 101,
  obra: mockObra,
  id_supervisor: 5,
  supervisor: mockUserSupervisor,
  fecha_reporte: '2026-11-15',
  clima: 'Soleado',
  temperatura_celsius: 25.0,
  observaciones_clima: 'Cielo despejado sin lluvia',
  senalamiento_preventivo: true,
  equipo_proteccion_epp: true,
  suministro_material: true,
  estatus_personal: 'Suficiente',
  actividades_realizadas: 'Excavación en zanja para cimentación profunda y colocación de plantilla.',
  avance_fisico_acumulado: 15.0,
  resumen_cuadrilla: [
    { categoria: 'Albañiles / Oficiales de Albañilería', cantidad: 6 },
    { categoria: 'Peones / Ayudantes Generales', cantidad: 12 },
  ],
  maquinaria_sitio: [
    { tipo: 'Retroexcavadora (ej. CAT 416 / 420)', cantidad: 2, estatus: 'Operativa' },
  ],
  fotos: [
    { numero_foto: 1, url_archivo: 'https://images.unsplash.com/photo-1541888946425-d0fbb186156a', descripcion_foto: 'Excavación 1' },
    { numero_foto: 2, url_archivo: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd', descripcion_foto: 'Excavación 2' },
    { numero_foto: 3, url_archivo: 'https://images.unsplash.com/photo-1581094288338-2314dddb7ece', descripcion_foto: 'Excavación 3' },
    { numero_foto: 4, url_archivo: 'https://images.unsplash.com/photo-1590381105924-c72589b9ef3f', descripcion_foto: 'Excavación 4' },
    { numero_foto: 5, url_archivo: 'https://images.unsplash.com/photo-1578575437130-527eed3abbec', descripcion_foto: 'Excavación 5' },
    { numero_foto: 6, url_archivo: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f', descripcion_foto: 'Excavación 6' },
  ],
  incidencias: [
    {
      id_incidencia: 1,
      id_reporte: 1,
      tipo: 'Interferencia',
      descripcion: 'Tubería de agua potable no mapeada en plano original',
      acciones_a_seguir: 'Libranza solicitada formalmente a SACMEX',
      estatus: 'Pendiente',
      fecha_solucion: null,
    },
  ],
};

const mockDocumentoRepositorio = {
  id_documento: 10,
  id_obra: 101,
  obra: mockObra,
  id_usuario_sube: 4,
  usuario_sube: mockUserSuperintendente,
  nombre_documento: 'Plano_Estructural_Cimentacion_Eje5_RevB.dwg',
  tipo_documento: 'PLANO_EJECUTIVO',
  fase_lopsrm: 'EJECUCION_CONTROL',
  formato_extension: 'DWG',
  tamano_bytes: 8450000,
  tamano_legible: '8.45 MB',
  url_archivo: 'https://storage.lopsrm.gob.mx/obras/101/planos/plano_cimentacion_revb.dwg',
  descripcion: 'Plano ejecutivo de cimentación con zapatas aisladas validado',
  version: '2.0',
  hash_integridad: 'd28f7311cba10294719463510e9f1a0248560193856128471049581048561284',
  estatus_revision: 'APROBADO',
  observaciones_revision: 'Aprobado formalmente por la Residencia de Obra',
  fecha_subida: '2026-11-20T10:00:00.000Z',
};

describe('Generación de PDF y Repositorio Digital (HU-047 a HU-053)', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('lopsrm_token', 'test-jwt-supervisor-token');
    localStorage.setItem('lopsrm_user', JSON.stringify(mockUserSupervisor));

    // Mock global de URL.createObjectURL y revokeObjectURL
    if (!globalThis.URL.createObjectURL) {
      globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock-pdf-url');
      globalThis.URL.revokeObjectURL = vi.fn();
    }

    vi.spyOn(globalThis, 'fetch').mockImplementation((input: any, init?: any) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = init?.method || 'GET';

      if (url.includes('/api/v1/auth/profile')) {
        return Promise.resolve(new Response(JSON.stringify(mockUserSupervisor), { status: 200 }));
      }
      if (url.includes('/api/v1/obras/mis-obras')) {
        return Promise.resolve(new Response(JSON.stringify([mockObra]), { status: 200 }));
      }
      if (url.includes('/api/v1/obras/candidatos')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ residentes: [], superintendentes: [mockUserSuperintendente], supervisores: [mockUserSupervisor] }),
            { status: 200 },
          ),
        );
      }
      if (url.includes('/api/v1/obras') && method === 'GET') {
        return Promise.resolve(new Response(JSON.stringify([mockObra]), { status: 200 }));
      }
      if (url.includes('/api/v1/reportes') && method === 'GET' && !url.includes('/pdf')) {
        return Promise.resolve(new Response(JSON.stringify([mockReporteExistente]), { status: 200 }));
      }
      if (url.includes('/api/v1/reportes/1/pdf/metadatos')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id_reporte: 1,
              nombre_archivo: 'Reporte_Diario_OBRA-2026-CDMX-01_2026-11-15_Folio_1.pdf',
              tiempo_generacion_ms: 18,
              cumple_objetivo_3s: true,
              tamano_bytes: 4200,
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes('/api/v1/reportes/1/pdf')) {
        const dummyPdf = new Blob(['%PDF-1.4\n%%EOF'], { type: 'application/pdf' });
        return Promise.resolve(
          new Response(dummyPdf, {
            status: 200,
            headers: {
              'Content-Type': 'application/pdf',
              'Content-Disposition': 'attachment; filename="Reporte_Diario_OBRA-2026-CDMX-01_2026-11-15_Folio_1.pdf"',
              'Server-Timing': 'pdf_gen;dur=18',
            },
          }),
        );
      }
      if (url.includes('/api/v1/repositorio/documentos') && method === 'GET') {
        return Promise.resolve(new Response(JSON.stringify([mockDocumentoRepositorio]), { status: 200 }));
      }
      if (url.includes('/api/v1/repositorio/subir') && method === 'POST') {
        const body = JSON.parse(init.body);
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id_documento: 11,
              id_obra: body.id_obra,
              nombre_documento: body.nombre_documento,
              tipo_documento: body.tipo_documento,
              fase_lopsrm: body.fase_lopsrm,
              formato_extension: body.formato_extension,
              tamano_bytes: body.tamano_bytes,
              tamano_legible: body.tamano_legible,
              url_archivo: body.url_archivo,
              descripcion: body.descripcion,
              version: body.version,
              hash_integridad: body.hash_integridad,
              estatus_revision: 'PENDIENTE',
              fecha_subida: new Date().toISOString(),
              obra: mockObra,
              usuario_sube: mockUserSuperintendente,
            }),
            { status: 201 },
          ),
        );
      }

      return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
    });
  });

  // =========================================================================
  // HU-047: Generar reporte diario en PDF
  // =========================================================================
  it('HU-047: debe permitir al Supervisor abrir el visor y generar el PDF oficial del reporte', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Abrir Bitácora
    const btnBitacora = await screen.findByRole('button', {
      name: /Bitácora Diaria de Supervisión/i,
    });
    await user.click(btnBitacora);

    // Encontrar el botón de Generar PDF en la tarjeta del reporte
    const btnGenerarPdf = await screen.findByRole('button', { name: /Generar PDF/i });
    expect(btnGenerarPdf).toBeInTheDocument();
    await user.click(btnGenerarPdf);

    // Debe mostrarse el modal del reporte oficial en PDF
    expect(
      await screen.findByText(/Reporte Diario de Supervisión — Formato Oficial para Firma/i),
    ).toBeInTheDocument();

    // Debe mostrar los datos íntegros de la jornada
    expect(screen.getByText(/REP-00001/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Excavación en zanja para cimentación profunda/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/15\.00%/i)).toBeInTheDocument();
  }, 15000);

  // =========================================================================
  // HU-048: Generar PDF en menos de 3 segundos
  // =========================================================================
  it('HU-048: debe mostrar el tiempo de compilación y validar cumplimiento del objetivo (< 3.0 s)', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Abrir Bitácora y generar PDF
    const btnBitacora = await screen.findByRole('button', {
      name: /Bitácora Diaria de Supervisión/i,
    });
    await user.click(btnBitacora);

    const btnGenerarPdf = await screen.findByRole('button', { name: /Generar PDF/i });
    await user.click(btnGenerarPdf);

    // El badge de tiempo debe estar presente indicando compilación en < 3.0 s
    const badgeRendimiento = await screen.findByText(/Compilado en/i);
    expect(badgeRendimiento).toBeInTheDocument();
    expect(badgeRendimiento.textContent).toContain('< 3.0 s');
  }, 15000);

  // =========================================================================
  // HU-049: Descargar reporte PDF
  // =========================================================================
  it('HU-049: debe permitir al usuario autorizado descargar el reporte PDF generado', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Abrir Bitácora
    const btnBitacora = await screen.findByRole('button', {
      name: /Bitácora Diaria de Supervisión/i,
    });
    await user.click(btnBitacora);

    // Probar botón directo de Descargar PDF
    const btnDescargar = await screen.findByRole('button', { name: /Descargar PDF/i });
    expect(btnDescargar).toBeInTheDocument();
    await user.click(btnDescargar);

    // Abrir modal y probar descarga desde la cabecera
    const btnGenerarPdf = await screen.findByRole('button', { name: /Generar PDF/i });
    await user.click(btnGenerarPdf);

    const btnsDescargarModal = screen.getAllByRole('button', { name: /Descargar PDF/i });
    expect(btnsDescargarModal.length).toBeGreaterThan(0);
    await user.click(btnsDescargarModal[0]);
  }, 15000);

  // =========================================================================
  // HU-050: Generar PDF con formato oficial para firma
  // =========================================================================
  it('HU-050: el formato debe contener los 3 bloques de firma requeridos por la LOPSRM y protesta de decir verdad', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Abrir Bitácora y generar PDF
    const btnBitacora = await screen.findByRole('button', {
      name: /Bitácora Diaria de Supervisión/i,
    });
    await user.click(btnBitacora);

    const btnGenerarPdf = await screen.findByRole('button', { name: /Generar PDF/i });
    await user.click(btnGenerarPdf);

    // Verificar las tres firmas obligatorias
    expect(screen.getAllByText(/SUPERVISIÓN TÉCNICA DE CAMPO/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/POR EL CONTRATISTA/i)).toBeInTheDocument();
    expect(screen.getByText(/POR LA DEPENDENCIA CONVOCANTE \/ VALIDA/i)).toBeInTheDocument();

    // Verificar cargos y roles oficiales
    expect(screen.getByText(/SUPERVISOR DE OBRA/i)).toBeInTheDocument();
    expect(screen.getByText(/SUPERINTENDENTE DE CONSTRUCCIÓN/i)).toBeInTheDocument();
    expect(screen.getByText(/RESIDENTE DE OBRA/i)).toBeInTheDocument();

    // Verificar leyenda de protesta de decir verdad y Artículos 112, 113 y 115 RLOPSRM
    expect(
      screen.getByText(/bajo protesta de decir verdad que los hechos y avances aquí asentados/i),
    ).toBeInTheDocument();
  }, 15000);

  // =========================================================================
  // HU-051: Subir documentos al repositorio
  // =========================================================================
  it('HU-051: debe permitir subir un documento de obra con metadatos y validaciones', async () => {
    // Configurar sesión como Superintendente
    localStorage.setItem('lopsrm_token', 'test-jwt-superintendente-token');
    localStorage.setItem('lopsrm_user', JSON.stringify(mockUserSuperintendente));

    const user = userEvent.setup();
    render(<App />);

    // Abrir Repositorio Digital desde la cabecera
    const btnRepositorio = await screen.findByRole('button', { name: /Repositorio Digital/i });
    await user.click(btnRepositorio);

    // Debe abrirse el modal del repositorio digital
    expect(
      await screen.findByText(/Repositorio Digital y Expediente Técnico de Obra/i),
    ).toBeInTheDocument();

    // Click en + Subir Documento de Obra
    const btnSubirDoc = await screen.findByRole('button', { name: /\+ Subir Documento de Obra/i });
    await user.click(btnSubirDoc);

    // Formulario de subida
    expect(await screen.findByText(/Subir Documento al Repositorio Oficial/i)).toBeInTheDocument();

    // Completar nombre del archivo
    const inputNombre = screen.getByPlaceholderText(/Ej\. Plano_Estructural_Zapatas_RevC\.dwg/i);
    await user.type(inputNombre, 'Memoria_Calculo_Estructural_Puente.pdf');

    // Submit del formulario
    const btnGuardar = screen.getByRole('button', { name: /Guardar en Repositorio Oficial/i });
    await user.click(btnGuardar);

    // Debe mostrar mensaje de confirmación de subida exitosa con hash
    expect(
      await screen.findByText(/cargado formalmente con hash SHA-256 verificado/i),
    ).toBeInTheDocument();
  }, 15000);

  // =========================================================================
  // HU-052: Consultar documentos almacenados
  // =========================================================================
  it('HU-052: debe permitir consultar el listado de documentos almacenados y aplicar filtros', async () => {
    // Configurar sesión como Administrador
    localStorage.setItem('lopsrm_token', 'test-jwt-admin-token');
    localStorage.setItem('lopsrm_user', JSON.stringify(mockUserAdmin));

    const user = userEvent.setup();
    render(<App />);

    // Abrir Repositorio Digital
    const btnRepositorio = await screen.findByRole('button', { name: /Repositorio Digital/i });
    await user.click(btnRepositorio);

    // El listado debe mostrar los metadatos del documento almacenado
    expect(await screen.findByText(/Plano_Estructural_Cimentacion_Eje5_RevB\.dwg/i)).toBeInTheDocument();
    expect(screen.getByText(/EJECUCION CONTROL/i)).toBeInTheDocument();
    expect(screen.getAllByText(/PLANO EJECUTIVO/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/8\.45 MB/i)).toBeInTheDocument();

    // Filtrar por texto
    const inputBuscar = screen.getByPlaceholderText(/Buscar documento\.\.\./i);
    await user.type(inputBuscar, 'Cimentacion');
    expect(screen.getByText(/Plano_Estructural_Cimentacion_Eje5_RevB\.dwg/i)).toBeInTheDocument();
  }, 15000);

  // =========================================================================
  // HU-053: Descargar documentos del repositorio
  // =========================================================================
  it('HU-053: debe permitir descargar un documento y comprobar su integridad con SHA-256', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Abrir Repositorio Digital
    const btnRepositorio = await screen.findByRole('button', { name: /Repositorio Digital/i });
    await user.click(btnRepositorio);

    // Botón de descargar documento en la tabla
    const btnDescargarDoc = await screen.findByRole('button', { name: /Descargar/i });
    expect(btnDescargarDoc).toBeInTheDocument();
    await user.click(btnDescargarDoc);

    // Debe mostrar confirmación de integridad SHA-256
    expect(
      await screen.findByText(/Integridad probatoria verificada con SHA-256/i),
    ).toBeInTheDocument();

    // Abrir verificación pericial con click en el icono o hash
    const btnVerificar = screen.getAllByTitle(/Verificar integridad probatoria \(SHA-256\)/i)[0];
    await user.click(btnVerificar);

    // Debe abrirse el modal de cotejo de integridad
    expect(await screen.findByText(/Verificación de Integridad Probatoria/i)).toBeInTheDocument();
    expect(screen.getByText(/INALTERADO/i)).toBeInTheDocument();
    expect(screen.getByText(/d28f7311cba10294719463510e9f1a0248560193856128471049581048561284/i)).toBeInTheDocument();
  }, 15000);
});
