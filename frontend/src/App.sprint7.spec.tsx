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
  observaciones_clima: 'Cielo despejado',
  senalamiento_preventivo: true,
  equipo_proteccion_epp: true,
  suministro_material: true,
  estatus_personal: 'Suficiente',
  actividades_realizadas: 'Excavación en zanja para cimentación',
  avance_fisico_acumulado: 15.0,
  fecha_creacion: '2026-11-15T18:00:00.000Z',
  activo: true,
  fotos: [
    { numero_foto: 1, url_archivo: 'https://images.unsplash.com/photo-1541888946425-d0fbb18f15f6', descripcion_foto: 'Excavación 1' },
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
      descripcion: 'Tubería de agua no mapeada en plano',
      acciones_a_seguir: 'Libranza solicitada a SACMEX',
      estatus: 'Pendiente',
      fecha_solucion: null,
    },
  ],
};

const mockHistoricoData = {
  id_obra: 101,
  clave_obra: 'OBRA-2026-CDMX-01',
  nombre_obra: 'Construcción de Puente Vehicular Eje 5',
  total_reportes: 2,
  avance_actual: 15.0,
  historico: [
    {
      id_reporte: 1,
      fecha_reporte: '2026-11-10',
      clima: 'Soleado',
      avance_fisico_acumulado: 8.0,
      incremento_diario: 8.0,
      supervisor: 'Ing. Laura Torres',
      cantidad_fotos: 6,
      cantidad_incidencias: 0,
    },
    {
      id_reporte: 2,
      fecha_reporte: '2026-11-15',
      clima: 'Soleado',
      avance_fisico_acumulado: 15.0,
      incremento_diario: 7.0,
      supervisor: 'Ing. Laura Torres',
      cantidad_fotos: 6,
      cantidad_incidencias: 1,
    },
  ],
};

describe('Sprint 7: Avance, Interferencias y Fotografías (HU-041 a HU-046)', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('lopsrm_token', 'test-jwt-supervisor-token');
    localStorage.setItem('lopsrm_user', JSON.stringify(mockUserSupervisor));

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
          new Response(JSON.stringify({ residentes: [], superintendentes: [], supervisores: [mockUserSupervisor] }), { status: 200 }),
        );
      }
      if (url.includes('/api/v1/obras') && method === 'GET') {
        return Promise.resolve(new Response(JSON.stringify([mockObra]), { status: 200 }));
      }
      if (url.includes('/api/v1/reportes/obra/') && url.includes('/ultimo')) {
        return Promise.resolve(new Response(JSON.stringify(mockReporteExistente), { status: 200 }));
      }
      if (url.includes('/api/v1/reportes/obra/') && url.includes('/historico-avance')) {
        return Promise.resolve(new Response(JSON.stringify(mockHistoricoData), { status: 200 }));
      }
      if (url.includes('/api/v1/reportes/obra/') && url.includes('/incidencias')) {
        return Promise.resolve(
          new Response(JSON.stringify(mockReporteExistente.incidencias), { status: 200 }),
        );
      }
      if (url.includes('/api/v1/reportes/incidencias/') && method === 'PATCH') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id_incidencia: 1,
              estatus: 'Solucionado',
              fecha_solucion: '2026-11-18',
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes('/api/v1/reportes/obra/') && url.includes('/galeria')) {
        return Promise.resolve(new Response(JSON.stringify(mockReporteExistente.fotos), { status: 200 }));
      }
      if (url.includes('/api/v1/reportes') && method === 'GET') {
        return Promise.resolve(new Response(JSON.stringify([mockReporteExistente]), { status: 200 }));
      }
      if (url.includes('/api/v1/reportes') && method === 'POST') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id_reporte: 2,
              fecha_reporte: '2026-11-16',
              avance_fisico_acumulado: 18.0,
              fotos: mockReporteExistente.fotos,
              incidencias: mockReporteExistente.incidencias,
            }),
            { status: 201 },
          ),
        );
      }

      return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
    });
  });

  // =========================================================================
  // HU-041: Registrar problemas o interferencias
  // =========================================================================
  it('HU-041: debe permitir al Supervisor capturar problemas e interferencias en el reporte y consultarlos', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Abrir Bitácora
    const btnBitacora = await screen.findByRole('button', {
      name: /Bitácora Diaria de Supervisión/i,
    });
    await user.click(btnBitacora);

    // Abrir Formulario Nuevo Reporte
    const btnNuevoReporte = await screen.findByRole('button', {
      name: /\+ Registrar Reporte Diario/i,
    });
    await user.click(btnNuevoReporte);

    // Comprobar Sección 8 de Incidencias e Interferencias
    expect(
      await screen.findByText(/8\. Registro de Problemas o Interferencias en Obra/i),
    ).toBeInTheDocument();

    // Rellenar campos de la incidencia
    const textareaIncidencia = screen.getByPlaceholderText(
      /Tubería de agua potable de 4 pulgadas encontrada durante excavación/i,
    );
    await user.type(textareaIncidencia, 'Interferencia con cable de alta tensión CFE');

    const inputAcciones = screen.getByPlaceholderText(
      /Se notificó a la dependencia y se desvió el frente/i,
    );
    await user.type(inputAcciones, 'Se programó libranza con superintendencia de zona');

    // Click en + Agregar Incidencia
    const btnAgregarInc = screen.getByRole('button', { name: /\+ Agregar Incidencia/i });
    await user.click(btnAgregarInc);

    // Debe mostrar la incidencia agregada en la lista previa
    expect(
      await screen.findByText(/Interferencia con cable de alta tensión CFE/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Se programó libranza con superintendencia de zona/i),
    ).toBeInTheDocument();
  }, 15000);

  // =========================================================================
  // HU-042: Registrar porcentaje de avance físico y mostrar histórico
  // =========================================================================
  it('HU-042: debe permitir consultar el histórico de avance físico acumulado de la obra', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Abrir Bitácora para la obra asignada
    const btnBitacora = await screen.findByRole('button', {
      name: /Bitácora Diaria de Supervisión/i,
    });
    await user.click(btnBitacora);

    // Clic en botón "Histórico Avance"
    const btnHistorico = await screen.findByRole('button', {
      name: /Histórico Avance/i,
    });
    await user.click(btnHistorico);

    // Comprobar modal de Histórico de Avance
    expect(
      await screen.findByText(/Histórico de Avance Físico Acumulado/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Avance_t ≥ Avance_t-1 \(Validada\)/i)).toBeInTheDocument();
    expect(screen.getAllByText('15%').length).toBeGreaterThan(0);

    // Comprobar tabla con incrementos diarios
    expect(screen.getByText('+8%')).toBeInTheDocument();
    expect(screen.getByText('+7%')).toBeInTheDocument();

    // Cerrar modal
    const btnCerrar = screen.getByRole('button', { name: /Cerrar Histórico/i });
    await user.click(btnCerrar);
  });

  // =========================================================================
  // HU-043: Validar regla de avance establecida (Avance_t >= Avance_t-1)
  // =========================================================================
  it('HU-043: debe validar que el avance físico actual sea mayor o igual al último registrado', async () => {
    const user = userEvent.setup();
    render(<App />);

    const btnBitacora = await screen.findByRole('button', {
      name: /Bitácora Diaria de Supervisión/i,
    });
    await user.click(btnBitacora);

    const btnNuevoReporte = await screen.findByRole('button', {
      name: /\+ Registrar Reporte Diario/i,
    });
    await user.click(btnNuevoReporte);

    // Seleccionar obra
    const selectObra = await screen.findByTestId('select-reporte-obra');
    fireEvent.change(selectObra, { target: { value: '101' } });

    // El último avance registrado es 15.0%
    const inputAvance = await screen.findByPlaceholderText(/Mínimo 15%/i);
    await user.clear(inputAvance);
    await user.type(inputAvance, '10.0'); // Invalido: menor a 15.0%

    // Debe mostrar la advertencia reactiva en pantalla
    expect(
      await screen.findByText(/⚠️ El avance físico no puede ser menor al último reportado \(15%\)/i),
    ).toBeInTheDocument();

    // Rellenar actividades para intentar guardar
    const textareaActividades = screen.getByPlaceholderText(
      /Documente en detalle los frentes de trabajo atendidos/i,
    );
    await user.type(textareaActividades, 'Prueba de validación de avance menor.');

    // Intentar guardar
    const btnGuardar = screen.getByRole('button', {
      name: /Guardar Reporte Diario en Bitácora/i,
    });
    await user.click(btnGuardar);

    // Debe bloquear y mostrar mensaje de error de avance monotónico
    await waitFor(() => {
      expect(
        screen.getAllByText(/El avance físico .* no puede ser inferior al último registrado/i)[0],
      ).toBeInTheDocument();
    });
  });

  // =========================================================================
  // HU-044 & HU-045: Adjuntar fotografías y exigir exactamente 6 fotos
  // =========================================================================
  it('HU-045: debe exigir exactamente 6 fotografías y bloquear guardado si no se cumple', async () => {
    const user = userEvent.setup();
    render(<App />);

    const btnBitacora = await screen.findByRole('button', {
      name: /Bitácora Diaria de Supervisión/i,
    });
    await user.click(btnBitacora);

    const btnNuevoReporte = await screen.findByRole('button', {
      name: /\+ Registrar Reporte Diario/i,
    });
    await user.click(btnNuevoReporte);

    // Seleccionar obra
    const selectObra = await screen.findByTestId('select-reporte-obra');
    fireEvent.change(selectObra, { target: { value: '101' } });

    // Activar exigencia de exactamente 6 fotos
    const checkExigir = await screen.findByTestId('check-exigir-6-fotos');
    await user.click(checkExigir);

    // Llenar actividades y avance válido
    const textareaActividades = screen.getByPlaceholderText(
      /Documente en detalle los frentes de trabajo atendidos/i,
    );
    await user.type(textareaActividades, 'Actividades con validación de 6 fotos.');

    const inputAvance = screen.getByPlaceholderText(/Mínimo 15%/i);
    await user.clear(inputAvance);
    await user.type(inputAvance, '18.0');

    // Intentar guardar con 0 fotos cuando se exige exactamente 6
    const btnGuardar = screen.getByRole('button', {
      name: /Guardar Reporte Diario en Bitácora/i,
    });
    await user.click(btnGuardar);

    // Debe mostrar error de que se requieren exactamente 6 fotos
    await waitFor(() => {
      expect(
        screen.getAllByText(/El reporte solo puede guardarse cuando contiene exactamente 6 fotografías/i)[0],
      ).toBeInTheDocument();
    });

    // Cargar 6 fotos de muestra con el botón rápido
    const btnCargar6 = screen.getByRole('button', { name: /⚡ 6 Fotos Muestra/i });
    await user.click(btnCargar6);

    // Comprobar contador 6 / 6 fotos
    expect(screen.getByText(/6 \/ 6 fotos/i)).toBeInTheDocument();
    expect(screen.getByText(/✓ 6 de 6 fotos listas/i)).toBeInTheDocument();

    // Guardar ahora exitosamente
    await user.click(btnGuardar);

    await waitFor(() => {
      expect(
        screen.getAllByText(/Reporte diario del día .* registrado exitosamente/i)[0],
      ).toBeInTheDocument();
    });
  });

  // =========================================================================
  // HU-046: Visualizar galería fotográfica
  // =========================================================================
  it('HU-046: debe permitir a usuarios autorizados abrir la galería fotográfica e interactuar con el visor de zoom', async () => {
    const user = userEvent.setup();
    render(<App />);

    const btnBitacora = await screen.findByRole('button', {
      name: /Bitácora Diaria de Supervisión/i,
    });
    await user.click(btnBitacora);

    // Abrir Galería desde el encabezado de bitácora
    const btnGaleria = await screen.findByRole('button', {
      name: /^Galería$/i,
    });
    await user.click(btnGaleria);

    // Comprobar que se abrió el modal de galería
    expect(
      await screen.findByText(/Inspección visual y evidencia fotográfica fehaciente \(Arts\. 122 a 126 RLOPSRM\)/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Foto 1 de 6/i)).toBeInTheDocument();

    // Probar controles de zoom
    const btnZoom2x = screen.getByRole('button', { name: '2x' });
    await user.click(btnZoom2x);

    // Probar navegación a siguiente fotografía
    const btnZoomIn = screen.getByTitle(/Acercar \(Zoom In\)/i);
    expect(btnZoomIn).toBeInTheDocument();

    // Cerrar modal de galería
    const btnCerrar = screen.getAllByRole('button').find((b) => b.querySelector('svg.lucide-x'));
    if (btnCerrar) {
      await user.click(btnCerrar);
    }
  });
});
