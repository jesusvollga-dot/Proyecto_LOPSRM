import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ReporteDiario } from './entities/reporte-diario.entity.js';
import { FotoReporte } from './entities/foto-reporte.entity.js';
import { IncidenciaReporte } from './entities/incidencia-reporte.entity.js';
import { Obra } from '../obras/entities/obra.entity.js';
import { User } from '../users/entities/user.entity.js';
import { CreateReporteDiarioDto } from './dto/create-reporte-diario.dto.js';
import { FilterReportesDto } from './dto/filter-reportes.dto.js';
import { UpdateIncidenciaDto } from './dto/update-incidencia.dto.js';
import { RoleEnum } from '../../common/enums/role.enum.js';
import {
  generarPdfReporteDiario,
  type ReportePdfData,
  type PdfGenerationResult,
} from './utils/pdf-generator.util.js';

@Injectable()
export class ReportesService {
  private readonly logger = new Logger(ReportesService.name);

  constructor(
    @InjectRepository(ReporteDiario)
    private readonly reporteRepository: Repository<ReporteDiario>,
    @InjectRepository(FotoReporte)
    private readonly fotoRepository: Repository<FotoReporte>,
    @InjectRepository(IncidenciaReporte)
    private readonly incidenciaRepository: Repository<IncidenciaReporte>,
    @InjectRepository(Obra)
    private readonly obraRepository: Repository<Obra>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * HU-034: Registrar reporte diario de obra
   * HU-035: Registrar condiciones meteorológicas
   * HU-036: Registrar condiciones de seguridad
   * HU-037: Registrar cumplimiento del EPP
   * HU-038: Registrar personal presente (cuadrillas)
   * HU-039: Registrar maquinaria utilizada
   */
  async crearReporte(usuario: any, dto: CreateReporteDiarioDto): Promise<ReporteDiario> {
    const idSupervisor = usuario.sub || usuario.id_usuario;

    // 1. Validar que la obra exista y esté activa
    const obra = await this.obraRepository.findOne({
      where: { id_obra: dto.id_obra, activo: true },
    });
    if (!obra) {
      throw new NotFoundException(`La obra con ID ${dto.id_obra} no existe o no se encuentra activa.`);
    }

    if (obra.estatus === 'FINIQUITADA' || obra.estatus === 'SUSPENDIDA') {
      throw new BadRequestException(
        `No es posible registrar reportes diarios cuando la obra se encuentra en estatus ${obra.estatus}.`,
      );
    }

    // 1b. Validar coherencia temporal de la jornada reportada
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if (dto.fecha_reporte > todayStr) {
      throw new BadRequestException(
        `Inconsistencia en fechas: No se pueden registrar reportes diarios con fecha futura (${dto.fecha_reporte}).`,
      );
    }
    if (obra.fecha_inicio_programada && dto.fecha_reporte < obra.fecha_inicio_programada) {
      throw new BadRequestException(
        `Inconsistencia en fechas: La fecha del reporte (${dto.fecha_reporte}) no puede ser anterior al inicio programado de la obra (${obra.fecha_inicio_programada}).`,
      );
    }
    if (dto.fecha_estimada_fin && dto.fecha_estimada_fin < dto.fecha_reporte) {
      throw new BadRequestException(
        `Inconsistencia en fechas: La fecha estimada de fin (${dto.fecha_estimada_fin}) no puede ser anterior a la fecha del reporte (${dto.fecha_reporte}).`,
      );
    }
    if (dto.incidencias) {
      for (const inc of dto.incidencias) {
        if (inc.fecha_solucion && inc.fecha_solucion < dto.fecha_reporte) {
          throw new BadRequestException(
            `Inconsistencia en fechas: La fecha de solución de una incidencia (${inc.fecha_solucion}) no puede preceder a la fecha del reporte (${dto.fecha_reporte}).`,
          );
        }
      }
    }

    // 2. Validar que no exista ya un reporte para esa fecha en la misma obra (Unicidad)
    const reporteExistente = await this.reporteRepository.findOne({
      where: { id_obra: dto.id_obra, fecha_reporte: dto.fecha_reporte },
    });
    if (reporteExistente) {
      throw new ConflictException(
        `Ya existe un reporte diario registrado para la obra "${obra.clave_obra}" en la fecha ${dto.fecha_reporte}.`,
      );
    }

    // 3. Validar consistencia de avance físico acumulado (HU-042, HU-043: Avance_t >= Avance_t-1)
    const ultimoReporte = await this.reporteRepository
      .createQueryBuilder('r')
      .where('r.id_obra = :idObra', { idObra: dto.id_obra })
      .andWhere('r.activo = true')
      .orderBy('r.fecha_reporte', 'DESC')
      .getOne();

    const avanceNuevo = Number(dto.avance_fisico_acumulado ?? 0);
    if (isNaN(avanceNuevo) || avanceNuevo < 0 || avanceNuevo > 100) {
      throw new BadRequestException(
        `El avance físico acumulado (${avanceNuevo}%) debe encontrarse estrictamente entre 0% y 100%.`,
      );
    }
    if (ultimoReporte) {
      const avanceAnterior = Number(ultimoReporte.avance_fisico_acumulado);
      if (avanceNuevo < avanceAnterior) {
        throw new BadRequestException(
          `El avance físico acumulado (${avanceNuevo}%) no puede ser inferior al último reportado (${avanceAnterior}% registrado el ${ultimoReporte.fecha_reporte}).`,
        );
      }
    }

    // 4. Validar fotografías (exigir exactamente 6 fotografías)
    if (dto.exigir_seis_fotos) {
      if (!dto.fotos || dto.fotos.length !== 6) {
        throw new BadRequestException(
          `El reporte solo puede guardarse cuando contiene exactamente 6 fotografías. Actualmente cuenta con ${dto.fotos?.length ?? 0}.`,
        );
      }
    } else if (dto.fotos && dto.fotos.length > 6) {
      throw new BadRequestException('El reporte permite un máximo de 6 fotografías de evidencia.');
    }

    // 5. Crear la entidad ReporteDiario
    const nuevoReporte = this.reporteRepository.create({
      id_obra: dto.id_obra,
      id_supervisor: idSupervisor,
      fecha_reporte: dto.fecha_reporte,
      clima: dto.clima,
      temperatura_celsius: dto.temperatura_celsius ?? null,
      observaciones_clima: dto.observaciones_clima ?? null,
      senalamiento_preventivo: dto.senalamiento_preventivo ?? false,
      condiciones_seguridad: dto.condiciones_seguridad ?? null,
      checklist_seguridad: dto.checklist_seguridad ?? null,
      observaciones_seguridad: dto.observaciones_seguridad ?? null,
      equipo_proteccion_epp: dto.equipo_proteccion_epp ?? false,
      checklist_epp: dto.checklist_epp ?? null,
      observaciones_epp: dto.observaciones_epp ?? null,
      suministro_material: dto.suministro_material ?? false,
      estatus_personal: dto.estatus_personal ?? 'Suficiente',
      resumen_cuadrilla: dto.resumen_cuadrilla ?? [],
      maquinaria_sitio: dto.maquinaria_sitio ?? [],
      actividades_realizadas: dto.actividades_realizadas ?? null,
      avance_fisico_acumulado: avanceNuevo,
      fecha_estimada_fin: dto.fecha_estimada_fin ?? null,
      activo: true,
    });

    const reporteGuardado = await this.reporteRepository.save(nuevoReporte);

    // 6. Persistir fotos si se proveyeron
    if (dto.fotos && dto.fotos.length > 0) {
      const fotosEntities = dto.fotos.map((f) =>
        this.fotoRepository.create({
          id_reporte: reporteGuardado.id_reporte,
          numero_foto: f.numero_foto,
          url_archivo: f.url_archivo,
          descripcion_foto: f.descripcion_foto ?? null,
        }),
      );
      await this.fotoRepository.save(fotosEntities);
    }

    // 7. Persistir incidencias si se proveyeron
    if (dto.incidencias && dto.incidencias.length > 0) {
      const incidenciasEntities = dto.incidencias.map((inc) =>
        this.incidenciaRepository.create({
          id_reporte: reporteGuardado.id_reporte,
          tipo: inc.tipo,
          descripcion: inc.descripcion,
          acciones_a_seguir: inc.acciones_a_seguir,
          estatus: inc.estatus ?? 'Pendiente',
          fecha_solucion: inc.fecha_solucion ?? null,
        }),
      );
      await this.incidenciaRepository.save(incidenciasEntities);
    }

    this.logger.log(
      `Reporte diario #${reporteGuardado.id_reporte} registrado para obra ID ${dto.id_obra} por supervisor ID ${idSupervisor}.`,
    );

    return this.obtenerReportePorId(reporteGuardado.id_reporte);
  }

  /**
   * HU-040: Consultar bitácora diaria con filtros por fecha, obra y clima
   */
  async consultarBitacora(usuario: any, filtros?: FilterReportesDto): Promise<ReporteDiario[]> {
    const qb = this.reporteRepository
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.obra', 'obra')
      .leftJoinAndSelect('r.supervisor', 'supervisor')
      .leftJoinAndSelect('r.fotos', 'fotos')
      .leftJoinAndSelect('r.incidencias', 'incidencias')
      .where('r.activo = true');

    if (filtros?.id_obra) {
      qb.andWhere('r.id_obra = :idObra', { idObra: filtros.id_obra });
    }

    if (filtros?.fecha_inicio) {
      qb.andWhere('r.fecha_reporte >= :fechaInicio', { fechaInicio: filtros.fecha_inicio });
    }

    if (filtros?.fecha_fin) {
      qb.andWhere('r.fecha_reporte <= :fechaFin', { fechaFin: filtros.fecha_fin });
    }

    if (filtros?.clima) {
      qb.andWhere('r.clima = :clima', { clima: filtros.clima });
    }

    qb.orderBy('r.fecha_reporte', 'DESC').addOrderBy('r.id_reporte', 'DESC');

    return qb.getMany();
  }

  /**
   * Consulta el detalle completo de un reporte diario
   */
  async obtenerReportePorId(idReporte: number): Promise<ReporteDiario> {
    const reporte = await this.reporteRepository.findOne({
      where: { id_reporte: idReporte, activo: true },
      relations: { obra: true, supervisor: true, fotos: true, incidencias: true },
    });

    if (!reporte) {
      throw new NotFoundException(`El reporte diario #${idReporte} no existe.`);
    }

    return reporte;
  }

  /**
   * Obtiene el último reporte diario de una obra para precargar datos de avance
   */
  async obtenerUltimoReporteObra(idObra: number): Promise<ReporteDiario | null> {
    const reporte = await this.reporteRepository.findOne({
      where: { id_obra: idObra, activo: true },
      order: { fecha_reporte: 'DESC' },
      relations: { fotos: true, incidencias: true },
    });

    return reporte;
  }

  /**
   * HU-042 & HU-043: Obtener histórico de avance físico acumulado e incrementos diarios
   */
  async obtenerHistoricoAvance(idObra: number) {
    const obra = await this.obraRepository.findOne({ where: { id_obra: idObra, activo: true } });
    if (!obra) {
      throw new NotFoundException(`La obra con ID ${idObra} no existe.`);
    }

    const reportes = await this.reporteRepository.find({
      where: { id_obra: idObra, activo: true },
      order: { fecha_reporte: 'ASC' },
      relations: { supervisor: true, fotos: true, incidencias: true },
    });

    let avanceAnterior = 0;
    const historico = reportes.map((r) => {
      const avanceActual = Number(r.avance_fisico_acumulado);
      const incremento = Math.max(0, Number((avanceActual - avanceAnterior).toFixed(2)));
      avanceAnterior = avanceActual;
      return {
        id_reporte: r.id_reporte,
        fecha_reporte: r.fecha_reporte,
        clima: r.clima,
        avance_fisico_acumulado: avanceActual,
        incremento_diario: incremento,
        supervisor: r.supervisor ? r.supervisor.nombre_completo : 'Supervisor',
        cantidad_fotos: r.fotos?.length ?? 0,
        cantidad_incidencias: r.incidencias?.length ?? 0,
        actividades_realizadas: r.actividades_realizadas,
      };
    });

    return {
      id_obra: obra.id_obra,
      clave_obra: obra.clave_obra,
      nombre_obra: obra.nombre_obra,
      total_reportes: reportes.length,
      avance_actual:
        reportes.length > 0 ? Number(reportes[reportes.length - 1].avance_fisico_acumulado) : 0,
      historico,
    };
  }

  /**
   * HU-041: Consultar problemas e interferencias registrados en la obra
   */
  async obtenerIncidenciasObra(idObra: number) {
    const obra = await this.obraRepository.findOne({ where: { id_obra: idObra, activo: true } });
    if (!obra) {
      throw new NotFoundException(`La obra con ID ${idObra} no existe.`);
    }

    const incidencias = await this.incidenciaRepository
      .createQueryBuilder('inc')
      .innerJoinAndSelect('inc.reporte', 'r')
      .leftJoinAndSelect('r.supervisor', 'supervisor')
      .where('r.id_obra = :idObra', { idObra })
      .andWhere('r.activo = true')
      .orderBy('inc.fecha_creacion', 'DESC')
      .getMany();

    return incidencias.map((inc) => ({
      id_incidencia: inc.id_incidencia,
      id_reporte: inc.id_reporte,
      fecha_reporte: inc.reporte?.fecha_reporte,
      supervisor: inc.reporte?.supervisor?.nombre_completo || 'Supervisor',
      tipo: inc.tipo,
      descripcion: inc.descripcion,
      acciones_a_seguir: inc.acciones_a_seguir,
      estatus: inc.estatus,
      fecha_solucion: inc.fecha_solucion,
      fecha_creacion: inc.fecha_creacion,
    }));
  }

  /**
   * HU-041: Actualizar o resolver una incidencia / interferencia de obra
   */
  async resolverIncidencia(idIncidencia: number, dto: UpdateIncidenciaDto) {
    const incidencia = await this.incidenciaRepository.findOne({
      where: { id_incidencia: idIncidencia },
      relations: { reporte: true },
    });
    if (!incidencia) {
      throw new NotFoundException(`La incidencia con ID ${idIncidencia} no existe.`);
    }

    if (dto.estatus) incidencia.estatus = dto.estatus;
    if (dto.fecha_solucion !== undefined) incidencia.fecha_solucion = dto.fecha_solucion;
    if (dto.acciones_a_seguir !== undefined) incidencia.acciones_a_seguir = dto.acciones_a_seguir;

    return this.incidenciaRepository.save(incidencia);
  }

  /**
   * HU-046: Visualizar galería fotográfica de la obra o reporte
   */
  async obtenerGaleriaObra(idObra: number, idReporte?: number) {
    const obra = await this.obraRepository.findOne({ where: { id_obra: idObra, activo: true } });
    if (!obra) {
      throw new NotFoundException(`La obra con ID ${idObra} no existe.`);
    }

    const qb = this.fotoRepository
      .createQueryBuilder('f')
      .innerJoinAndSelect('f.reporte', 'r')
      .where('r.id_obra = :idObra', { idObra })
      .andWhere('r.activo = true');

    if (idReporte) {
      qb.andWhere('f.id_reporte = :idReporte', { idReporte });
    }

    qb.orderBy('r.fecha_reporte', 'DESC').addOrderBy('f.numero_foto', 'ASC');

    const fotos = await qb.getMany();

    return fotos.map((f) => ({
      id_foto: f.id_foto,
      id_reporte: f.id_reporte,
      fecha_reporte: f.reporte?.fecha_reporte,
      numero_foto: f.numero_foto,
      url_archivo: f.url_archivo,
      descripcion_foto: f.descripcion_foto,
      fecha_subida: f.fecha_subida,
      avance_fisico_acumulado: f.reporte?.avance_fisico_acumulado,
    }));
  }

  /**
   * HU-047, HU-048, HU-049, HU-050: Generar archivo PDF oficial del Reporte Diario
   * Diseñado bajo lineamientos de LOPSRM / RLOPSRM (Arts. 112, 113, 115)
   * Rendimiento garantizado: < 3.0 segundos (RNF-03)
   */
  async generarReportePdf(idReporte: number): Promise<PdfGenerationResult & { datosOficiales: ReportePdfData }> {
    const reporte = await this.reporteRepository.findOne({
      where: { id_reporte: idReporte, activo: true },
      relations: {
        obra: {
          asignaciones: {
            usuario: {
              rol: true,
            },
          },
        },
        supervisor: true,
        fotos: true,
        incidencias: true,
      },
    });

    if (!reporte) {
      throw new NotFoundException(`El reporte diario #${idReporte} no existe.`);
    }

    // Resolver Residente y Superintendente asignados a la obra
    let residenteData: { nombre_completo: string; cedula_profesional?: string } | undefined;
    let superintendenteData: { nombre_completo: string; cedula_profesional?: string } | undefined;

    if (reporte.obra?.asignaciones) {
      for (const asig of reporte.obra.asignaciones) {
        if (!asig.activo) continue;
        if (asig.rol_en_obra === 'RESIDENTE' && asig.usuario) {
          residenteData = {
            nombre_completo: asig.usuario.nombre_completo,
            cedula_profesional: asig.usuario.cedula_profesional || undefined,
          };
        } else if (asig.rol_en_obra === 'SUPERINTENDENTE' && asig.usuario) {
          superintendenteData = {
            nombre_completo: asig.usuario.nombre_completo,
            cedula_profesional: asig.usuario.cedula_profesional || undefined,
          };
        }
      }
    }

    // Calcular incremento diario contra el reporte anterior
    let incrementoDiario = '0.00';
    const reporteAnterior = await this.reporteRepository
      .createQueryBuilder('r')
      .where('r.id_obra = :idObra', { idObra: reporte.id_obra })
      .andWhere('r.activo = true')
      .andWhere('r.fecha_reporte < :fecha', { fecha: reporte.fecha_reporte })
      .orderBy('r.fecha_reporte', 'DESC')
      .getOne();

    if (reporteAnterior) {
      const diff = Number(reporte.avance_fisico_acumulado) - Number(reporteAnterior.avance_fisico_acumulado);
      incrementoDiario = Math.max(0, diff).toFixed(2);
    } else {
      incrementoDiario = Number(reporte.avance_fisico_acumulado).toFixed(2);
    }

    const pdfData: ReportePdfData = {
      id_reporte: reporte.id_reporte,
      fecha_reporte: reporte.fecha_reporte,
      obra: {
        id_obra: reporte.obra.id_obra,
        clave_obra: reporte.obra.clave_obra,
        nombre_obra: reporte.obra.nombre_obra,
        numero_contrato: reporte.obra.numero_contrato,
        presupuesto_autorizado: reporte.obra.presupuesto_autorizado,
        porcentaje_anticipo: reporte.obra.porcentaje_anticipo,
      },
      supervisor: {
        nombre_completo: reporte.supervisor ? reporte.supervisor.nombre_completo : 'Supervisor de Obra',
        correo_electronico: reporte.supervisor?.correo_electronico,
        cedula_profesional: reporte.supervisor?.cedula_profesional || 'Céd. Prof. en trámite',
      },
      residente: residenteData || {
        nombre_completo: 'Ing. Residente de Obra (Convocante)',
        cedula_profesional: 'Cédula en expediente',
      },
      superintendente: superintendenteData || {
        nombre_completo: 'Ing. Superintendente de Construcción (Contratista)',
        cedula_profesional: 'Cédula en expediente',
      },
      clima: reporte.clima,
      temperatura_celsius: reporte.temperatura_celsius,
      observaciones_clima: reporte.observaciones_clima,
      senalamiento_preventivo: reporte.senalamiento_preventivo,
      equipo_proteccion_epp: reporte.equipo_proteccion_epp,
      suministro_material: reporte.suministro_material,
      estatus_personal: reporte.estatus_personal,
      resumen_cuadrilla: (reporte.resumen_cuadrilla as any) || [],
      maquinaria_sitio: (reporte.maquinaria_sitio as any) || [],
      actividades_realizadas: reporte.actividades_realizadas || undefined,
      avance_fisico_acumulado: Number(reporte.avance_fisico_acumulado).toFixed(2),
      incremento_diario: incrementoDiario,
      incidencias: reporte.incidencias?.map((inc) => ({
        tipo: inc.tipo,
        descripcion: inc.descripcion,
        acciones_a_seguir: inc.acciones_a_seguir,
        estatus: inc.estatus,
        fecha_solucion: inc.fecha_solucion || undefined,
      })),
      fotos: reporte.fotos?.map((f) => ({
        numero_foto: f.numero_foto,
        url_archivo: f.url_archivo,
        descripcion_foto: f.descripcion_foto || undefined,
        fecha_subida: f.fecha_subida?.toISOString ? f.fecha_subida.toISOString() : String(f.fecha_subida),
      })),
    };

    const resultadoPdf = generarPdfReporteDiario(pdfData);

    return {
      ...resultadoPdf,
      datosOficiales: pdfData,
    };
  }

  /**
   * HU-050: Obtener estructura oficial de datos para firma
   */
  async obtenerDatosOficialesFirma(idReporte: number) {
    const res = await this.generarReportePdf(idReporte);
    return {
      formato_oficial: true,
      normativa_aplicable: [
        'Art. 112 RLOPSRM - Facultades y responsabilidades del Residente de Obra',
        'Art. 113 RLOPSRM - Medidas de seguridad e higiene y bitácora',
        'Art. 115 RLOPSRM - Funciones del Superintendente de Construcción',
      ],
      declaracion_legal:
        'El presente documento se emite con fundamento en los Artículos 112, 113 y 115 del Reglamento de la Ley de Obras Públicas y Servicios Relacionados con las Mismas, manifestando bajo protesta de decir verdad que los datos consignados corresponden a los hechos reales observados durante la jornada de trabajo.',
      firmas_requeridas: [
        {
          cargo: 'SUPERVISOR DE OBRA',
          nombre: res.datosOficiales.supervisor.nombre_completo,
          cedula_profesional: res.datosOficiales.supervisor.cedula_profesional,
          rol: 'Elaboró y supervisó en campo',
        },
        {
          cargo: 'SUPERINTENDENTE DE CONSTRUCCIÓN',
          nombre: res.datosOficiales.superintendente?.nombre_completo,
          cedula_profesional: res.datosOficiales.superintendente?.cedula_profesional,
          rol: 'Por la empresa Contratista',
        },
        {
          cargo: 'RESIDENTE DE OBRA',
          nombre: res.datosOficiales.residente?.nombre_completo,
          cedula_profesional: res.datosOficiales.residente?.cedula_profesional,
          rol: 'Por la Dependencia convocante / Autoriza y valida',
        },
      ],
      datos_reporte: res.datosOficiales,
      tiempo_generacion_ms: res.tiempoGeneracionMs,
      cumple_objetivo_3s: res.cumpleObjetivo3s,
      nombre_archivo: res.nombreArchivo,
    };
  }
}
