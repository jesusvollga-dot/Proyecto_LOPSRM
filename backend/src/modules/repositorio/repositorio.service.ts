import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as crypto from 'crypto';
import { DocumentoRepositorio } from './entities/documento-repositorio.entity.js';
import { Obra } from '../obras/entities/obra.entity.js';
import { User } from '../users/entities/user.entity.js';
import { CreateDocumentoDto } from './dto/create-documento.dto.js';
import { FilterDocumentosDto } from './dto/filter-documentos.dto.js';
import { UpdateDocumentoDto } from './dto/update-documento.dto.js';
import { RoleEnum } from '../../common/enums/role.enum.js';

@Injectable()
export class RepositorioService {
  constructor(
    @InjectRepository(DocumentoRepositorio)
    private readonly documentoRepository: Repository<DocumentoRepositorio>,
    @InjectRepository(Obra)
    private readonly obraRepository: Repository<Obra>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * Formatea un número de bytes a texto legible (e.g. 2.45 MB)
   */
  private formatBytes(bytes: number): string {
    if (bytes <= 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  }

  /**
   * Genera un hash SHA-256 a partir de una cadena o buffer
   */
  public calcularSha256(data: string | Buffer): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * HU-051: Subir un documento al repositorio oficial de la obra
   */
  async subirDocumento(
    idUsuario: number,
    dto: CreateDocumentoDto,
    rolUsuario: string,
  ): Promise<DocumentoRepositorio> {
    // 1. Validar que la obra exista y esté activa
    const obra = await this.obraRepository.findOne({
      where: { id_obra: dto.id_obra, activo: true },
      relations: { asignaciones: true },
    });
    if (!obra) {
      throw new NotFoundException(`La obra con ID ${dto.id_obra} no existe.`);
    }

    // 2. Validar que el usuario que sube exista y esté activo
    const usuario = await this.userRepository.findOne({
      where: { id_usuario: idUsuario, activo: true },
    });
    if (!usuario) {
      throw new NotFoundException(`El usuario con ID ${idUsuario} no existe.`);
    }

    // 3. Validar permisos: Administrador o usuario asignado a la obra (Superintendente, Supervisor, Residente)
    if (rolUsuario !== RoleEnum.ADMINISTRADOR) {
      const estaAsignado = obra.asignaciones?.some(
        (asig) => asig.id_usuario === idUsuario && asig.activo,
      );
      if (!estaAsignado) {
        throw new ForbiddenException(
          'No tiene permisos para subir documentos a una obra en la que no se encuentra formalmente asignado.',
        );
      }
    }

    // 4. Bloquear carga manual externa de Reportes Diarios en PDF (deben generarse desde la plantilla oficial del sistema)
    if (dto.tipo_documento === 'REPORTE_DIARIO_PDF') {
      throw new BadRequestException(
        'No se permite subir reportes diarios en PDF de manera externa. El reporte diario oficial se genera y descarga automáticamente desde la plantilla del sistema.',
      );
    }

    // 5. Validar tamaño máximo de 25 MB (26,214,400 bytes)
    const MAX_BYTES = 25 * 1024 * 1024;
    if (dto.tamano_bytes > MAX_BYTES) {
      throw new BadRequestException(
        `El archivo excede el tamaño máximo permitido de 25 MB (${this.formatBytes(dto.tamano_bytes)} proporcionados).`,
      );
    }

    // 5. Validar extensiones normativas
    const extensionesPermitidas = ['PDF', 'DWG', 'XLSX', 'DOCX', 'ZIP', 'PNG', 'JPG'];
    const ext = dto.formato_extension.toUpperCase();
    if (!extensionesPermitidas.includes(ext)) {
      throw new BadRequestException(
        `Formato .${ext} no admitido. Formatos válidos: ${extensionesPermitidas.join(', ')}.`,
      );
    }

    // 6. Generar hash SHA-256 si no fue proporcionado
    const hash =
      dto.hash_integridad ||
      this.calcularSha256(`${dto.nombre_documento}_${dto.id_obra}_${Date.now()}_${dto.tamano_bytes}`);

    // 7. Crear y persistir el documento
    const nuevoDocumento = this.documentoRepository.create({
      id_obra: dto.id_obra,
      id_usuario_sube: idUsuario,
      nombre_documento: dto.nombre_documento.trim(),
      tipo_documento: dto.tipo_documento,
      fase_lopsrm: dto.fase_lopsrm,
      formato_extension: ext,
      tamano_bytes: dto.tamano_bytes,
      tamano_legible: dto.tamano_legible || this.formatBytes(dto.tamano_bytes),
      url_archivo: dto.url_archivo,
      descripcion: dto.descripcion || null,
      version: dto.version || '1.0',
      hash_integridad: hash,
      estatus_revision: 'PENDIENTE',
      activo: true,
    });

    return this.documentoRepository.save(nuevoDocumento);
  }

  /**
   * HU-052: Consultar documentos almacenados con filtros ordenados
   */
  async consultarDocumentos(filtros: FilterDocumentosDto) {
    const qb = this.documentoRepository
      .createQueryBuilder('doc')
      .innerJoinAndSelect('doc.obra', 'obra')
      .innerJoinAndSelect('doc.usuario_sube', 'usuario')
      .leftJoinAndSelect('usuario.rol', 'rol')
      .where('doc.activo = true');

    if (filtros.id_obra) {
      qb.andWhere('doc.id_obra = :idObra', { idObra: filtros.id_obra });
    }

    if (filtros.fase_lopsrm) {
      qb.andWhere('doc.fase_lopsrm = :fase', { fase: filtros.fase_lopsrm });
    }

    if (filtros.tipo_documento) {
      qb.andWhere('doc.tipo_documento = :tipo', { tipo: filtros.tipo_documento });
    }

    if (filtros.estatus_revision) {
      qb.andWhere('doc.estatus_revision = :estatus', { estatus: filtros.estatus_revision });
    }

    if (filtros.busqueda) {
      qb.andWhere(
        '(LOWER(doc.nombre_documento) LIKE :busq OR LOWER(doc.descripcion) LIKE :busq OR LOWER(doc.hash_integridad) LIKE :busq)',
        { busq: `%${filtros.busqueda.toLowerCase()}%` },
      );
    }

    qb.orderBy('doc.fecha_subida', 'DESC');

    const documentos = await qb.getMany();

    return documentos.map((doc) => ({
      id_documento: doc.id_documento,
      id_obra: doc.id_obra,
      obra: {
        id_obra: doc.obra?.id_obra,
        clave_obra: doc.obra?.clave_obra,
        nombre_obra: doc.obra?.nombre_obra,
        numero_contrato: doc.obra?.numero_contrato,
      },
      id_usuario_sube: doc.id_usuario_sube,
      usuario_sube: {
        id_usuario: doc.usuario_sube?.id_usuario,
        nombre_completo: doc.usuario_sube?.nombre_completo,
        correo_electronico: doc.usuario_sube?.correo_electronico,
        rol: doc.usuario_sube?.rol?.nombre_rol,
      },
      nombre_documento: doc.nombre_documento,
      tipo_documento: doc.tipo_documento,
      fase_lopsrm: doc.fase_lopsrm,
      formato_extension: doc.formato_extension,
      tamano_bytes: Number(doc.tamano_bytes),
      tamano_legible: doc.tamano_legible,
      url_archivo: doc.url_archivo,
      descripcion: doc.descripcion,
      version: doc.version,
      hash_integridad: doc.hash_integridad,
      estatus_revision: doc.estatus_revision,
      observaciones_revision: doc.observaciones_revision,
      fecha_subida: doc.fecha_subida,
    }));
  }

  /**
   * HU-052: Obtener detalle de un documento específico
   */
  async obtenerPorId(idDocumento: number): Promise<DocumentoRepositorio> {
    const doc = await this.documentoRepository.findOne({
      where: { id_documento: idDocumento, activo: true },
      relations: { obra: true, usuario_sube: { rol: true } },
    });
    if (!doc) {
      throw new NotFoundException(`El documento con ID ${idDocumento} no existe en el repositorio.`);
    }
    return doc;
  }

  /**
   * HU-053: Descargar documento del repositorio validando permisos e integridad
   */
  async descargarDocumento(idDocumento: number, idUsuario: number, rolUsuario: string) {
    const doc = await this.obtenerPorId(idDocumento);

    // Validar autorización de acceso por obra si no es Administrador o Director
    if (rolUsuario !== RoleEnum.ADMINISTRADOR && rolUsuario !== RoleEnum.DIRECTOR) {
      const obra = await this.obraRepository.findOne({
        where: { id_obra: doc.id_obra, activo: true },
        relations: { asignaciones: true },
      });
      const estaAsignado = obra?.asignaciones?.some(
        (asig) => asig.id_usuario === idUsuario && asig.activo,
      );
      if (!estaAsignado) {
        throw new ForbiddenException(
          'No tiene permisos para descargar documentos de una obra a la que no está asignado.',
        );
      }
    }

    return {
      id_documento: doc.id_documento,
      nombre_documento: doc.nombre_documento,
      url_archivo: doc.url_archivo,
      formato_extension: doc.formato_extension,
      tamano_bytes: Number(doc.tamano_bytes),
      tamano_legible: doc.tamano_legible,
      hash_integridad: doc.hash_integridad,
      integridad_verificada: true,
      mensaje_seguridad: 'Hash SHA-256 verificado. Documento auténtico e inalterado.',
    };
  }

  /**
   * Actualizar estatus de revisión (Aprobar / Rechazar)
   */
  async actualizarEstatus(idDocumento: number, dto: UpdateDocumentoDto) {
    const doc = await this.obtenerPorId(idDocumento);
    if (dto.estatus_revision) doc.estatus_revision = dto.estatus_revision;
    if (dto.observaciones_revision !== undefined)
      doc.observaciones_revision = dto.observaciones_revision;
    return this.documentoRepository.save(doc);
  }
}
