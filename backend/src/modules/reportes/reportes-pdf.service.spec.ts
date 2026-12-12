import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { ReportesService } from './reportes.service.js';
import { ReporteDiario } from './entities/reporte-diario.entity.js';
import { FotoReporte } from './entities/foto-reporte.entity.js';
import { IncidenciaReporte } from './entities/incidencia-reporte.entity.js';
import { Obra } from '../obras/entities/obra.entity.js';
import { User } from '../users/entities/user.entity.js';

describe('ReportesService - PDF Oficial y Rendimiento (HU-047 a HU-050)', () => {
  let reportesService: ReportesService;
  let reporteRepository: any;
  let fotoRepository: any;
  let incidenciaRepository: any;
  let obraRepository: any;
  let userRepository: any;

  const mockSupervisor = {
    id_usuario: 5,
    nombre_completo: 'Ing. Laura Torres (Supervisora)',
    correo_electronico: 'supervisor@lopsrm.gob.mx',
    cedula_profesional: 'CED-SUP-112233',
  };

  const mockResidente = {
    id_usuario: 3,
    nombre_completo: 'Ing. Carlos Mendoza (Residente Convocante)',
    cedula_profesional: 'CED-RES-445566',
  };

  const mockSuperintendente = {
    id_usuario: 4,
    nombre_completo: 'Ing. Roberto Gómez (Superintendente Contratista)',
    cedula_profesional: 'CED-SUPINT-778899',
  };

  const mockObra = {
    id_obra: 101,
    clave_obra: 'OBRA-2026-CDMX-01',
    nombre_obra: 'Construcción de Puente Vehicular Eje 5',
    numero_contrato: 'DGCOP-ADU-2026-001',
    presupuesto_autorizado: 5000000,
    porcentaje_anticipo: 30,
    activo: true,
    asignaciones: [
      {
        id_asignacion: 1,
        id_obra: 101,
        id_usuario: 3,
        rol_en_obra: 'RESIDENTE',
        activo: true,
        usuario: mockResidente,
      },
      {
        id_asignacion: 2,
        id_obra: 101,
        id_usuario: 4,
        rol_en_obra: 'SUPERINTENDENTE',
        activo: true,
        usuario: mockSuperintendente,
      },
    ],
  };

  const mockReporteCompleto = {
    id_reporte: 47,
    id_obra: 101,
    obra: mockObra,
    id_supervisor: 5,
    supervisor: mockSupervisor,
    fecha_reporte: '2026-11-20',
    clima: 'Soleado',
    temperatura_celsius: 24.5,
    observaciones_clima: 'Cielo despejado sin vientos cruzados',
    senalamiento_preventivo: true,
    equipo_proteccion_epp: true,
    suministro_material: true,
    estatus_personal: 'Suficiente',
    resumen_cuadrilla: [
      { categoria: 'Oficial de albañilería', cantidad: 8 },
      { categoria: 'Peón', cantidad: 16 },
      { categoria: 'Operador de maquinaria', cantidad: 3 },
    ],
    maquinaria_sitio: [
      { tipo: 'Retroexcavadora CAT 416E', cantidad: 2, estatus: 'Operativa' },
      { tipo: 'Camión de volteo 14m3', cantidad: 4, estatus: 'Operativa' },
    ],
    actividades_realizadas:
      'Habilitado y armado de acero de refuerzo en zapatas Z-1 a Z-4. Colado de plantilla de concreto f\'c=100 kg/cm2.',
    avance_fisico_acumulado: 34.5,
    activo: true,
    fotos: [
      { numero_foto: 1, url_archivo: 'https://storage/f1.jpg', descripcion_foto: 'Armado de acero' },
      { numero_foto: 2, url_archivo: 'https://storage/f2.jpg', descripcion_foto: 'Colado de plantilla' },
      { numero_foto: 3, url_archivo: 'https://storage/f3.jpg', descripcion_foto: 'Nivelación topográfica' },
      { numero_foto: 4, url_archivo: 'https://storage/f4.jpg', descripcion_foto: 'Señalamiento perimetral' },
      { numero_foto: 5, url_archivo: 'https://storage/f5.jpg', descripcion_foto: 'Maquinaria en banco' },
      { numero_foto: 6, url_archivo: 'https://storage/f6.jpg', descripcion_foto: 'Verificación de cuadrilla' },
    ],
    incidencias: [
      {
        tipo: 'Interferencia',
        descripcion: 'Tubería subterránea de agua potable no señalada en plano original',
        acciones_a_seguir: 'Levantamiento de trazo y coordinación con SACMEX para libranza',
        estatus: 'Pendiente',
      },
    ],
  };

  beforeEach(async () => {
    reporteRepository = {
      findOne: vi.fn(),
      find: vi.fn(),
      createQueryBuilder: vi.fn(() => ({
        where: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        getOne: vi.fn().mockResolvedValue({
          id_reporte: 46,
          avance_fisico_acumulado: 31.0,
        }),
      })),
    };

    fotoRepository = {
      createQueryBuilder: vi.fn(),
    };

    incidenciaRepository = {
      createQueryBuilder: vi.fn(),
    };

    obraRepository = {
      findOne: vi.fn(),
    };

    userRepository = {
      findOne: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportesService,
        { provide: getRepositoryToken(ReporteDiario), useValue: reporteRepository },
        { provide: getRepositoryToken(FotoReporte), useValue: fotoRepository },
        { provide: getRepositoryToken(IncidenciaReporte), useValue: incidenciaRepository },
        { provide: getRepositoryToken(Obra), useValue: obraRepository },
        { provide: getRepositoryToken(User), useValue: userRepository },
      ],
    }).compile();

    reportesService = module.get<ReportesService>(ReportesService);
  });

  describe('HU-047: Generar reporte diario en PDF', () => {
    it('debe generar exitosamente un buffer PDF estándar con los datos íntegros de la jornada', async () => {
      reporteRepository.findOne.mockResolvedValue(mockReporteCompleto);

      const resultado = await reportesService.generarReportePdf(47);

      expect(resultado).toBeDefined();
      expect(resultado.buffer).toBeInstanceOf(Buffer);
      expect(resultado.buffer.length).toBeGreaterThan(500);

      // Comprobar cabecera estándar de PDF
      const pdfText = resultado.buffer.toString('utf-8');
      expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
      expect(pdfText).toContain('%%EOF');
      expect(pdfText).toContain('REPORTE DIARIO DE');
    });

    it('debe arrojar NotFoundException si el reporte no existe', async () => {
      reporteRepository.findOne.mockResolvedValue(null);

      await expect(reportesService.generarReportePdf(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('HU-048: Generar PDF en menos de 3 segundos', () => {
    it('debe compilar el PDF cumpliendo el objetivo de rendimiento (tiempoGeneracionMs < 3000 ms)', async () => {
      reporteRepository.findOne.mockResolvedValue(mockReporteCompleto);

      const resultado = await reportesService.generarReportePdf(47);

      expect(resultado.tiempoGeneracionMs).toBeLessThan(3000);
      expect(resultado.cumpleObjetivo3s).toBe(true);
      // En entorno local optimizado suele tardar menos de 100 ms
      expect(resultado.tiempoGeneracionMs).toBeLessThan(500);
    });
  });

  describe('HU-049: Descargar reporte PDF', () => {
    it('debe generar el nombre formal estandarizado para la documentación técnica de obra', async () => {
      reporteRepository.findOne.mockResolvedValue(mockReporteCompleto);

      const resultado = await reportesService.generarReportePdf(47);

      expect(resultado.nombreArchivo).toBe('Reporte_Diario_OBRA-2026-CDMX-01_2026-11-20_Folio_47.pdf');
      expect(resultado.tamanoBytes).toBe(resultado.buffer.length);
    });
  });

  describe('HU-050: Generar PDF con formato oficial para firma', () => {
    it('debe incluir los campos de firma formal para los 3 actores de obra conforme a RLOPSRM', async () => {
      reporteRepository.findOne.mockResolvedValue(mockReporteCompleto);

      const datosFirma = await reportesService.obtenerDatosOficialesFirma(47);

      expect(datosFirma.formato_oficial).toBe(true);
      expect(datosFirma.firmas_requeridas).toHaveLength(3);

      const roles = datosFirma.firmas_requeridas.map((f) => f.cargo);
      expect(roles).toContain('SUPERVISOR DE OBRA');
      expect(roles).toContain('SUPERINTENDENTE DE CONSTRUCCIÓN');
      expect(roles).toContain('RESIDENTE DE OBRA');

      expect(datosFirma.declaracion_legal).toContain('Reglamento de la Ley de Obras Públicas');
      expect(datosFirma.declaracion_legal).toContain('bajo protesta de decir verdad');

      // Verificar que el PDF generado contenga el bloque de firmas y declaración
      const resultadoPdf = await reportesService.generarReportePdf(47);
      const pdfText = resultadoPdf.buffer.toString('utf-8');
      expect(pdfText).toContain('SUPERVISOR DE OBRA');
      expect(pdfText).toContain('SUPERINTENDENTE DE');
      expect(pdfText).toContain('RESIDENTE DE OBRA');
      expect(pdfText).toContain('protesta de decir verdad');
    });
  });
});
