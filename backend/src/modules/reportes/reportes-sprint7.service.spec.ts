import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ReportesService } from './reportes.service.js';
import { ReporteDiario } from './entities/reporte-diario.entity.js';
import { FotoReporte } from './entities/foto-reporte.entity.js';
import { IncidenciaReporte } from './entities/incidencia-reporte.entity.js';
import { Obra } from '../obras/entities/obra.entity.js';
import { User } from '../users/entities/user.entity.js';
import { CreateReporteDiarioDto } from './dto/create-reporte-diario.dto.js';

describe('ReportesService - Sprint 7: Avance, Interferencias y Fotografías (HU-041 a HU-046)', () => {
  let reportesService: ReportesService;
  let reporteRepository: any;
  let fotoRepository: any;
  let incidenciaRepository: any;
  let obraRepository: any;
  let userRepository: any;

  const mockUserSupervisor = {
    id_usuario: 5,
    sub: 5,
    email: 'supervisor@lopsrm.gob.mx',
    role: 'SUPERVISOR',
    nombre_completo: 'Ing. Supervisor de Campo',
  };

  const mockObra = {
    id_obra: 101,
    clave_obra: 'OBRA-2026-CDMX-01',
    nombre_obra: 'Construcción de Puente Vehicular Eje 5',
    activo: true,
  };

  beforeEach(async () => {
    reporteRepository = {
      findOne: vi.fn(),
      find: vi.fn(),
      create: vi.fn((data) => ({ id_reporte: 20, ...data })),
      save: vi.fn(async (data) => ({ id_reporte: 20, ...data })),
      createQueryBuilder: vi.fn(),
    };

    fotoRepository = {
      create: vi.fn((data) => ({ id_foto: 1, ...data })),
      save: vi.fn(async (data) => data),
      createQueryBuilder: vi.fn(),
    };

    incidenciaRepository = {
      create: vi.fn((data) => ({ id_incidencia: 1, ...data })),
      save: vi.fn(async (data) => data),
      findOne: vi.fn(),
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
        {
          provide: getRepositoryToken(ReporteDiario),
          useValue: reporteRepository,
        },
        {
          provide: getRepositoryToken(FotoReporte),
          useValue: fotoRepository,
        },
        {
          provide: getRepositoryToken(IncidenciaReporte),
          useValue: incidenciaRepository,
        },
        {
          provide: getRepositoryToken(Obra),
          useValue: obraRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: userRepository,
        },
      ],
    }).compile();

    reportesService = module.get<ReportesService>(ReportesService);
  });

  // =========================================================================
  // HU-041: Registrar problemas o interferencias
  // =========================================================================
  describe('HU-041: Registrar problemas o interferencias en la obra', () => {
    it('debe registrar exitosamente un reporte diario con incidencias e interferencias asociadas', async () => {
      obraRepository.findOne.mockResolvedValue(mockObra);
      reporteRepository.findOne
        .mockResolvedValueOnce(null) // no reporte existente en la fecha
        .mockResolvedValueOnce({
          id_reporte: 20,
          id_obra: 101,
          fecha_reporte: '2026-11-16',
          clima: 'Soleado',
          avance_fisico_acumulado: 15.0,
          incidencias: [
            {
              id_incidencia: 1,
              tipo: 'Interferencia',
              descripcion: 'Tubería de drenaje de 12 pulgadas no registrada en plano',
              acciones_a_seguir: 'Se notifica al SACMEX para libranza',
              estatus: 'Pendiente',
            },
          ],
        });

      const mockQb = {
        where: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        getOne: vi.fn().mockResolvedValue(null),
      };
      reporteRepository.createQueryBuilder.mockReturnValue(mockQb);

      const dto: CreateReporteDiarioDto = {
        id_obra: 101,
        fecha_reporte: '2026-11-16',
        clima: 'Soleado',
        actividades_realizadas: 'Excavación para cimentación',
        avance_fisico_acumulado: 15.0,
        incidencias: [
          {
            tipo: 'Interferencia',
            descripcion: 'Tubería de drenaje de 12 pulgadas no registrada en plano',
            acciones_a_seguir: 'Se notifica al SACMEX para libranza',
            estatus: 'Pendiente',
          },
        ],
      };

      const resultado = await reportesService.crearReporte(mockUserSupervisor, dto);

      expect(incidenciaRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id_reporte: 20,
          tipo: 'Interferencia',
          descripcion: 'Tubería de drenaje de 12 pulgadas no registrada en plano',
        }),
      );
      expect(incidenciaRepository.save).toHaveBeenCalled();
      expect(resultado.incidencias).toHaveLength(1);
    });

    it('debe permitir consultar todas las incidencias registradas en la obra', async () => {
      obraRepository.findOne.mockResolvedValue(mockObra);

      const mockIncidencias = [
        {
          id_incidencia: 1,
          id_reporte: 20,
          tipo: 'Interferencia',
          descripcion: 'Línea de fibra óptica subterránea',
          acciones_a_seguir: 'Reubicación coordinada',
          estatus: 'Pendiente',
          fecha_creacion: new Date('2026-11-16T10:00:00Z'),
          reporte: {
            fecha_reporte: '2026-11-16',
            supervisor: { nombre_completo: 'Ing. Supervisor de Campo' },
          },
        },
      ];

      const mockQb = {
        innerJoinAndSelect: vi.fn().mockReturnThis(),
        leftJoinAndSelect: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        getMany: vi.fn().mockResolvedValue(mockIncidencias),
      };
      incidenciaRepository.createQueryBuilder.mockReturnValue(mockQb);

      const resultado = await reportesService.obtenerIncidenciasObra(101);

      expect(resultado).toHaveLength(1);
      expect(resultado[0].tipo).toBe('Interferencia');
      expect(resultado[0].supervisor).toBe('Ing. Supervisor de Campo');
    });

    it('debe permitir resolver o actualizar una incidencia de obra', async () => {
      const mockIncidenciaExistente = {
        id_incidencia: 1,
        id_reporte: 20,
        tipo: 'Interferencia',
        descripcion: 'Línea hidráulica no señalada',
        acciones_a_seguir: 'Por atender',
        estatus: 'Pendiente',
        fecha_solucion: null,
      };

      incidenciaRepository.findOne.mockResolvedValue(mockIncidenciaExistente);
      incidenciaRepository.save.mockImplementation(async (item: any) => item);

      const resultado = await reportesService.resolverIncidencia(1, {
        estatus: 'Solucionado',
        fecha_solucion: '2026-11-18',
        acciones_a_seguir: 'Se desvió tubería con tubería de polietileno',
      });

      expect(resultado.estatus).toBe('Solucionado');
      expect(resultado.fecha_solucion).toBe('2026-11-18');
      expect(resultado.acciones_a_seguir).toBe('Se desvió tubería con tubería de polietileno');
    });
  });

  // =========================================================================
  // HU-042: Registrar porcentaje de avance físico
  // =========================================================================
  describe('HU-042: Registrar porcentaje de avance físico y mostrar histórico', () => {
    it('debe registrar avance físico acumulado válido y retornar el histórico de la obra', async () => {
      obraRepository.findOne.mockResolvedValue(mockObra);

      const mockReportesHistorico = [
        {
          id_reporte: 1,
          fecha_reporte: '2026-11-01',
          clima: 'Soleado',
          avance_fisico_acumulado: 5.0,
          supervisor: { nombre_completo: 'Ing. Supervisor de Campo' },
          fotos: [{ id_foto: 1 }],
          incidencias: [],
          actividades_realizadas: 'Trazo y nivelación',
        },
        {
          id_reporte: 2,
          fecha_reporte: '2026-11-02',
          clima: 'Parcialmente Nublado',
          avance_fisico_acumulado: 8.5,
          supervisor: { nombre_completo: 'Ing. Supervisor de Campo' },
          fotos: [{ id_foto: 2 }],
          incidencias: [{ id_incidencia: 1 }],
          actividades_realizadas: 'Excavación en zanja',
        },
      ];

      reporteRepository.find.mockResolvedValue(mockReportesHistorico);

      const resHistorico = await reportesService.obtenerHistoricoAvance(101);

      expect(resHistorico.id_obra).toBe(101);
      expect(resHistorico.total_reportes).toBe(2);
      expect(resHistorico.avance_actual).toBe(8.5);
      expect(resHistorico.historico[0].incremento_diario).toBe(5.0);
      expect(resHistorico.historico[1].incremento_diario).toBe(3.5); // 8.5 - 5.0
    });
  });

  // =========================================================================
  // HU-043: Validar regla de avance establecida (Avance_t >= Avance_t-1)
  // =========================================================================
  describe('HU-043: Validar regla de avance establecida (Avance_t >= Avance_t-1)', () => {
    it('debe rechazar con BadRequestException un avance físico inferior al último registrado', async () => {
      obraRepository.findOne.mockResolvedValue(mockObra);
      reporteRepository.findOne.mockResolvedValue(null);

      const mockReporteAnterior = {
        id_reporte: 15,
        id_obra: 101,
        fecha_reporte: '2026-11-15',
        avance_fisico_acumulado: 25.0,
      };

      const mockQb = {
        where: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        getOne: vi.fn().mockResolvedValue(mockReporteAnterior),
      };
      reporteRepository.createQueryBuilder.mockReturnValue(mockQb);

      const dtoInvalido: CreateReporteDiarioDto = {
        id_obra: 101,
        fecha_reporte: '2026-11-16',
        clima: 'Soleado',
        actividades_realizadas: 'Continuación de colados',
        avance_fisico_acumulado: 22.0, // Menor a 25.0%
      };

      await expect(reportesService.crearReporte(mockUserSupervisor, dtoInvalido)).rejects.toThrow(
        BadRequestException,
      );
      await expect(reportesService.crearReporte(mockUserSupervisor, dtoInvalido)).rejects.toThrow(
        /El avance físico acumulado .* no puede ser inferior/i,
      );
    });

    it('debe permitir un avance físico igual o mayor al último registrado', async () => {
      obraRepository.findOne.mockResolvedValue(mockObra);
      reporteRepository.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          id_reporte: 21,
          id_obra: 101,
          fecha_reporte: '2026-11-16',
          avance_fisico_acumulado: 25.0,
        });

      const mockReporteAnterior = {
        id_reporte: 15,
        id_obra: 101,
        fecha_reporte: '2026-11-15',
        avance_fisico_acumulado: 25.0,
      };

      const mockQb = {
        where: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        getOne: vi.fn().mockResolvedValue(mockReporteAnterior),
      };
      reporteRepository.createQueryBuilder.mockReturnValue(mockQb);

      const dtoMismoAvance: CreateReporteDiarioDto = {
        id_obra: 101,
        fecha_reporte: '2026-11-16',
        clima: 'Soleado',
        actividades_realizadas: 'Curado de losas',
        avance_fisico_acumulado: 25.0, // Igual: permitido
      };

      const resultado = await reportesService.crearReporte(mockUserSupervisor, dtoMismoAvance);
      expect(resultado.id_reporte).toBe(21);
    });
  });

  // =========================================================================
  // HU-044: Adjuntar fotografías al reporte
  // =========================================================================
  describe('HU-044: Adjuntar fotografías al reporte', () => {
    it('debe guardar fotografías asociadas al reporte con secuencia y descripción', async () => {
      obraRepository.findOne.mockResolvedValue(mockObra);
      reporteRepository.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          id_reporte: 20,
          fotos: [
            { id_foto: 1, numero_foto: 1, url_archivo: 'https://storage/foto1.jpg', descripcion_foto: 'Excavación' },
          ],
        });

      const mockQb = {
        where: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        getOne: vi.fn().mockResolvedValue(null),
      };
      reporteRepository.createQueryBuilder.mockReturnValue(mockQb);

      const dto: CreateReporteDiarioDto = {
        id_obra: 101,
        fecha_reporte: '2026-11-16',
        clima: 'Soleado',
        actividades_realizadas: 'Excavación general',
        avance_fisico_acumulado: 10.0,
        fotos: [
          { numero_foto: 1, url_archivo: 'https://storage/foto1.jpg', descripcion_foto: 'Excavación' },
        ],
      };

      await reportesService.crearReporte(mockUserSupervisor, dto);

      expect(fotoRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id_reporte: 20,
          numero_foto: 1,
          url_archivo: 'https://storage/foto1.jpg',
          descripcion_foto: 'Excavación',
        }),
      );
      expect(fotoRepository.save).toHaveBeenCalled();
    });
  });

  // =========================================================================
  // HU-045: Exigir exactamente 6 fotografías
  // =========================================================================
  describe('HU-045: Exigir exactamente 6 fotografías', () => {
    it('debe rechazar el guardado si exigir_seis_fotos es true y tiene menos de 6 fotografías', async () => {
      obraRepository.findOne.mockResolvedValue(mockObra);
      reporteRepository.findOne.mockResolvedValue(null);

      const mockQb = {
        where: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        getOne: vi.fn().mockResolvedValue(null),
      };
      reporteRepository.createQueryBuilder.mockReturnValue(mockQb);

      const dtoCon3Fotos: CreateReporteDiarioDto = {
        id_obra: 101,
        fecha_reporte: '2026-11-16',
        clima: 'Soleado',
        actividades_realizadas: 'Cimentación zapata',
        avance_fisico_acumulado: 12.0,
        exigir_seis_fotos: true,
        fotos: [
          { numero_foto: 1, url_archivo: 'f1.jpg' },
          { numero_foto: 2, url_archivo: 'f2.jpg' },
          { numero_foto: 3, url_archivo: 'f3.jpg' },
        ],
      };

      await expect(reportesService.crearReporte(mockUserSupervisor, dtoCon3Fotos)).rejects.toThrow(
        BadRequestException,
      );
      await expect(reportesService.crearReporte(mockUserSupervisor, dtoCon3Fotos)).rejects.toThrow(
        /El reporte solo puede guardarse cuando contiene exactamente 6 fotografías/i,
      );
    });

    it('debe rechazar el guardado si tiene más de 6 fotografías', async () => {
      obraRepository.findOne.mockResolvedValue(mockObra);
      reporteRepository.findOne.mockResolvedValue(null);

      const mockQb = {
        where: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        getOne: vi.fn().mockResolvedValue(null),
      };
      reporteRepository.createQueryBuilder.mockReturnValue(mockQb);

      const dtoCon7Fotos: CreateReporteDiarioDto = {
        id_obra: 101,
        fecha_reporte: '2026-11-16',
        clima: 'Soleado',
        actividades_realizadas: 'Cimentación zapata',
        avance_fisico_acumulado: 12.0,
        fotos: [
          { numero_foto: 1, url_archivo: 'f1.jpg' },
          { numero_foto: 2, url_archivo: 'f2.jpg' },
          { numero_foto: 3, url_archivo: 'f3.jpg' },
          { numero_foto: 4, url_archivo: 'f4.jpg' },
          { numero_foto: 5, url_archivo: 'f5.jpg' },
          { numero_foto: 6, url_archivo: 'f6.jpg' },
          { numero_foto: 7, url_archivo: 'f7.jpg' },
        ],
      };

      await expect(reportesService.crearReporte(mockUserSupervisor, dtoCon7Fotos)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('debe permitir guardar exitosamente cuando contiene exactamente 6 fotografías', async () => {
      obraRepository.findOne.mockResolvedValue(mockObra);
      reporteRepository.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          id_reporte: 20,
          id_obra: 101,
          fecha_reporte: '2026-11-16',
          fotos: [
            { numero_foto: 1, url_archivo: 'f1.jpg' },
            { numero_foto: 2, url_archivo: 'f2.jpg' },
            { numero_foto: 3, url_archivo: 'f3.jpg' },
            { numero_foto: 4, url_archivo: 'f4.jpg' },
            { numero_foto: 5, url_archivo: 'f5.jpg' },
            { numero_foto: 6, url_archivo: 'f6.jpg' },
          ],
        });

      const mockQb = {
        where: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        getOne: vi.fn().mockResolvedValue(null),
      };
      reporteRepository.createQueryBuilder.mockReturnValue(mockQb);

      const dtoExacto6Fotos: CreateReporteDiarioDto = {
        id_obra: 101,
        fecha_reporte: '2026-11-16',
        clima: 'Soleado',
        actividades_realizadas: 'Cimentación zapata',
        avance_fisico_acumulado: 12.0,
        exigir_seis_fotos: true,
        fotos: [
          { numero_foto: 1, url_archivo: 'f1.jpg', descripcion_foto: 'Foto 1' },
          { numero_foto: 2, url_archivo: 'f2.jpg', descripcion_foto: 'Foto 2' },
          { numero_foto: 3, url_archivo: 'f3.jpg', descripcion_foto: 'Foto 3' },
          { numero_foto: 4, url_archivo: 'f4.jpg', descripcion_foto: 'Foto 4' },
          { numero_foto: 5, url_archivo: 'f5.jpg', descripcion_foto: 'Foto 5' },
          { numero_foto: 6, url_archivo: 'f6.jpg', descripcion_foto: 'Foto 6' },
        ],
      };

      const resultado = await reportesService.crearReporte(mockUserSupervisor, dtoExacto6Fotos);
      expect(resultado.fotos).toHaveLength(6);
    });
  });

  // =========================================================================
  // HU-046: Visualizar galería fotográfica
  // =========================================================================
  describe('HU-046: Visualizar galería fotográfica de la obra', () => {
    it('debe devolver la galería fotográfica ordenada por fecha de reporte y número de foto', async () => {
      obraRepository.findOne.mockResolvedValue(mockObra);

      const mockFotos = [
        {
          id_foto: 1,
          id_reporte: 10,
          numero_foto: 1,
          url_archivo: 'https://storage/f1.jpg',
          descripcion_foto: 'Trazo preliminar',
          fecha_subida: new Date('2026-11-10T09:00:00Z'),
          reporte: { fecha_reporte: '2026-11-10', avance_fisico_acumulado: 5.0 },
        },
        {
          id_foto: 2,
          id_reporte: 10,
          numero_foto: 2,
          url_archivo: 'https://storage/f2.jpg',
          descripcion_foto: 'Excavación zapata',
          fecha_subida: new Date('2026-11-10T09:05:00Z'),
          reporte: { fecha_reporte: '2026-11-10', avance_fisico_acumulado: 5.0 },
        },
      ];

      const mockQb = {
        innerJoinAndSelect: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        addOrderBy: vi.fn().mockReturnThis(),
        getMany: vi.fn().mockResolvedValue(mockFotos),
      };
      fotoRepository.createQueryBuilder.mockReturnValue(mockQb);

      const resultado = await reportesService.obtenerGaleriaObra(101);

      expect(resultado).toHaveLength(2);
      expect(resultado[0].numero_foto).toBe(1);
      expect(resultado[0].url_archivo).toBe('https://storage/f1.jpg');
      expect(resultado[0].fecha_reporte).toBe('2026-11-10');
      expect(resultado[0].avance_fisico_acumulado).toBe(5.0);
    });

    it('debe lanzar NotFoundException si la obra solicitada no existe', async () => {
      obraRepository.findOne.mockResolvedValue(null);

      await expect(reportesService.obtenerGaleriaObra(999)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
