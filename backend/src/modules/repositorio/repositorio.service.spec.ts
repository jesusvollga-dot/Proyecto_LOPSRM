import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { RepositorioService } from './repositorio.service.js';
import { DocumentoRepositorio } from './entities/documento-repositorio.entity.js';
import { Obra } from '../obras/entities/obra.entity.js';
import { User } from '../users/entities/user.entity.js';
import { CreateDocumentoDto } from './dto/create-documento.dto.js';
import { RoleEnum } from '../../common/enums/role.enum.js';

describe('RepositorioService - Repositorio Digital y Expediente de Obra (HU-051 a HU-053)', () => {
  let repositorioService: RepositorioService;
  let documentoRepository: any;
  let obraRepository: any;
  let userRepository: any;

  const mockUserSuperintendente = {
    id_usuario: 4,
    nombre_completo: 'Ing. Roberto Gómez (Superintendente)',
    correo_electronico: 'superintendente@empresa.com',
    activo: true,
  };

  const mockObra = {
    id_obra: 101,
    clave_obra: 'OBRA-2026-CDMX-01',
    nombre_obra: 'Construcción de Puente Vehicular Eje 5',
    numero_contrato: 'DGCOP-ADU-2026-001',
    activo: true,
    asignaciones: [
      {
        id_asignacion: 2,
        id_obra: 101,
        id_usuario: 4,
        rol_en_obra: 'SUPERINTENDENTE',
        activo: true,
        usuario: mockUserSuperintendente,
      },
    ],
  };

  const mockDocumentoValido: CreateDocumentoDto = {
    id_obra: 101,
    nombre_documento: 'Plano_Estructural_Cimentacion_RevB.dwg',
    tipo_documento: 'PLANO_EJECUTIVO',
    fase_lopsrm: 'EJECUCION_CONTROL',
    formato_extension: 'DWG',
    tamano_bytes: 4500000,
    url_archivo: 'https://storage.lopsrm.gob.mx/obras/101/planos/plano_cimentacion.dwg',
    descripcion: 'Plano ejecutivo de cimentación profunda con firmas de perito',
    version: '1.2',
  };

  beforeEach(async () => {
    documentoRepository = {
      create: vi.fn((data) => ({ id_documento: 10, ...data })),
      save: vi.fn(async (data) => ({ id_documento: 10, ...data })),
      findOne: vi.fn(),
      createQueryBuilder: vi.fn(() => ({
        innerJoinAndSelect: vi.fn().mockReturnThis(),
        leftJoinAndSelect: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        getMany: vi.fn().mockResolvedValue([
          {
            id_documento: 1,
            id_obra: 101,
            nombre_documento: 'Acta_Constitutiva_Sitio.pdf',
            tipo_documento: 'ACTA_ENTREGA_RECEPCION',
            fase_lopsrm: 'CONTRATACION_GARANTIAS',
            formato_extension: 'PDF',
            tamano_bytes: 1200000,
            tamano_legible: '1.2 MB',
            hash_integridad: 'a'.repeat(64),
            estatus_revision: 'APROBADO',
            fecha_subida: new Date(),
            obra: mockObra,
            usuario_sube: mockUserSuperintendente,
          },
        ]),
      })),
    };

    obraRepository = {
      findOne: vi.fn(),
    };

    userRepository = {
      findOne: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RepositorioService,
        { provide: getRepositoryToken(DocumentoRepositorio), useValue: documentoRepository },
        { provide: getRepositoryToken(Obra), useValue: obraRepository },
        { provide: getRepositoryToken(User), useValue: userRepository },
      ],
    }).compile();

    repositorioService = module.get<RepositorioService>(RepositorioService);
  });

  describe('HU-051: Subir documentos al repositorio', () => {
    it('debe permitir al Superintendente asignado subir exitosamente un documento con hash SHA-256', async () => {
      obraRepository.findOne.mockResolvedValue(mockObra);
      userRepository.findOne.mockResolvedValue(mockUserSuperintendente);

      const resultado = await repositorioService.subirDocumento(
        4,
        mockDocumentoValido,
        RoleEnum.SUPERINTENDENTE,
      );

      expect(resultado).toBeDefined();
      expect(resultado.id_documento).toBe(10);
      expect(resultado.nombre_documento).toBe('Plano_Estructural_Cimentacion_RevB.dwg');
      expect(resultado.estatus_revision).toBe('PENDIENTE');
      expect(resultado.hash_integridad).toBeDefined();
      expect(resultado.hash_integridad.length).toBe(64); // SHA-256
      expect(resultado.tamano_legible).toBeDefined();
    });

    it('debe rechazar la subida si el archivo excede los 25 MB', async () => {
      obraRepository.findOne.mockResolvedValue(mockObra);
      userRepository.findOne.mockResolvedValue(mockUserSuperintendente);

      const docPesado: CreateDocumentoDto = {
        ...mockDocumentoValido,
        tamano_bytes: 30 * 1024 * 1024, // 30 MB
      };

      await expect(
        repositorioService.subirDocumento(4, docPesado, RoleEnum.SUPERINTENDENTE),
      ).rejects.toThrow(BadRequestException);
    });

    it('debe rechazar la subida si el formato no está permitido', async () => {
      obraRepository.findOne.mockResolvedValue(mockObra);
      userRepository.findOne.mockResolvedValue(mockUserSuperintendente);

      const docInvalido: CreateDocumentoDto = {
        ...mockDocumentoValido,
        formato_extension: 'EXE',
      };

      await expect(
        repositorioService.subirDocumento(4, docInvalido, RoleEnum.SUPERINTENDENTE),
      ).rejects.toThrow(BadRequestException);
    });

    it('debe impedir subir documentos a un usuario no asignado a la obra', async () => {
      obraRepository.findOne.mockResolvedValue({
        ...mockObra,
        asignaciones: [], // Sin asignación
      });
      userRepository.findOne.mockResolvedValue(mockUserSuperintendente);

      await expect(
        repositorioService.subirDocumento(4, mockDocumentoValido, RoleEnum.SUPERINTENDENTE),
      ).rejects.toThrow(ForbiddenException);
    });

    it('debe rechazar la carga manual externa de REPORTE_DIARIO_PDF para garantizar uso de plantilla del sistema', async () => {
      obraRepository.findOne.mockResolvedValue(mockObra);
      userRepository.findOne.mockResolvedValue(mockUserSuperintendente);

      const docExternoPdf: CreateDocumentoDto = {
        ...mockDocumentoValido,
        tipo_documento: 'REPORTE_DIARIO_PDF',
        formato_extension: 'PDF',
      };

      await expect(
        repositorioService.subirDocumento(4, docExternoPdf, RoleEnum.SUPERINTENDENTE),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('HU-052: Consultar documentos almacenados', () => {
    it('debe permitir consultar el repositorio con filtros y retornar metadatos completos', async () => {
      const documentos = await repositorioService.consultarDocumentos({
        id_obra: 101,
        fase_lopsrm: 'CONTRATACION_GARANTIAS',
      });

      expect(documentos).toBeInstanceOf(Array);
      expect(documentos).toHaveLength(1);
      const doc = documentos[0];
      expect(doc.nombre_documento).toBe('Acta_Constitutiva_Sitio.pdf');
      expect(doc.hash_integridad).toBeDefined();
      expect(doc.obra).toBeDefined();
      expect(doc.usuario_sube).toBeDefined();
    });
  });

  describe('HU-053: Descargar documentos del repositorio', () => {
    it('debe permitir descargar un documento comprobando la integridad con SHA-256', async () => {
      documentoRepository.findOne.mockResolvedValue({
        id_documento: 1,
        id_obra: 101,
        nombre_documento: 'Acta_Constitutiva_Sitio.pdf',
        url_archivo: 'https://storage/acta.pdf',
        formato_extension: 'PDF',
        tamano_bytes: 1200000,
        tamano_legible: '1.2 MB',
        hash_integridad: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        activo: true,
      });
      obraRepository.findOne.mockResolvedValue(mockObra);

      const res = await repositorioService.descargarDocumento(1, 4, RoleEnum.SUPERINTENDENTE);

      expect(res.id_documento).toBe(1);
      expect(res.url_archivo).toBe('https://storage/acta.pdf');
      expect(res.integridad_verificada).toBe(true);
      expect(res.hash_integridad).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    });

    it('debe bloquear la descarga a un usuario que no esté asignado a la obra', async () => {
      documentoRepository.findOne.mockResolvedValue({
        id_documento: 1,
        id_obra: 101,
        activo: true,
      });
      obraRepository.findOne.mockResolvedValue({
        id_obra: 101,
        asignaciones: [], // Usuario no asignado
        activo: true,
      });

      await expect(
        repositorioService.descargarDocumento(1, 99, RoleEnum.SUPERVISOR),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
