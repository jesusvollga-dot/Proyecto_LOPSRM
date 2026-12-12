import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Estimacion } from './entities/estimacion.entity.js';
import { DetalleEstimacion } from './entities/detalle-estimacion.entity.js';
import { FiniquitoObra } from './entities/finiquito-obra.entity.js';
import { Obra } from '../obras/entities/obra.entity.js';
import { Catalogo } from '../catalogos/entities/catalogo.entity.js';
import { Concepto } from '../catalogos/entities/concepto.entity.js';
import { Convenio } from '../catalogos/entities/convenio.entity.js';
import { ReporteDiario } from '../reportes/entities/reporte-diario.entity.js';
import { User } from '../users/entities/user.entity.js';
import { CreateEstimacionDto } from './dto/create-estimacion.dto.js';
import { UpdateSemaforoEstimacionDto } from './dto/update-semaforo-estimacion.dto.js';
import { PrecalculoRetencionesDto } from './dto/precalculo-retenciones.dto.js';
import { CreateFiniquitoDto } from './dto/create-finiquito.dto.js';
import { numeroALetrasMXN, numeroEnTexto } from './utils/numero-a-letras.util.js';
import {
  generarPdfEstimacion,
  generarPdfFiniquitoObra,
  type EstimacionCaratulaData,
  type FiniquitoPdfData,
} from './utils/estimacion-pdf.util.js';
import { RoleEnum } from '../../common/enums/role.enum.js';

function round2(n: number): number {
  return Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;
}

@Injectable()
export class EstimacionesService {
  constructor(
    @InjectRepository(Estimacion)
    private readonly estimacionRepository: Repository<Estimacion>,
    @InjectRepository(DetalleEstimacion)
    private readonly detalleRepository: Repository<DetalleEstimacion>,
    @InjectRepository(FiniquitoObra)
    private readonly finiquitoRepository: Repository<FiniquitoObra>,
    @InjectRepository(Obra)
    private readonly obraRepository: Repository<Obra>,
    @InjectRepository(Catalogo)
    private readonly catalogoRepository: Repository<Catalogo>,
    @InjectRepository(Concepto)
    private readonly conceptoRepository: Repository<Concepto>,
    @InjectRepository(Convenio)
    private readonly convenioRepository: Repository<Convenio>,
    @InjectRepository(ReporteDiario)
    private readonly reporteRepository: Repository<ReporteDiario>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * Cálculo normativo de amortización de anticipo (Art. 50 LOPSRM / Art. 143 RLOPSRM)
   */
  public calcularAmortizacionAnticipo(params: {
    montoContrato: number;
    porcentajeAnticipo: number;
    amortizadoAcumuladoAnterior: number;
    importeEstimacionBruto: number;
    esFiniquito?: boolean;
  }) {
    const montoContrato = round2(params.montoContrato);
    const porcentajeAnticipo = Number(params.porcentajeAnticipo || 0);
    const importeAnticipo = round2(montoContrato * (porcentajeAnticipo / 100));
    const amortizadoAnterior = round2(params.amortizadoAcumuladoAnterior);
    const saldoPorAmortizarAnterior = Math.max(0, round2(importeAnticipo - amortizadoAnterior));

    let amortizacionActual = 0;
    if (importeAnticipo > 0 && saldoPorAmortizarAnterior > 0) {
      if (params.esFiniquito) {
        amortizacionActual = Math.min(
          saldoPorAmortizarAnterior,
          Math.max(0, round2(params.importeEstimacionBruto)),
        );
      } else {
        const proporcional = round2(params.importeEstimacionBruto * (porcentajeAnticipo / 100));
        amortizacionActual = Math.min(
          proporcional,
          saldoPorAmortizarAnterior,
          Math.max(0, round2(params.importeEstimacionBruto)),
        );
      }
    }

    const amortizadoAcumuladoActual = round2(amortizadoAnterior + amortizacionActual);
    const saldoPorAmortizar = Math.max(0, round2(importeAnticipo - amortizadoAcumuladoActual));

    return {
      porcentaje_anticipo_contrato: porcentajeAnticipo,
      importe_anticipo: importeAnticipo,
      amortizado_acumulado_anterior: amortizadoAnterior,
      porcentaje_amortizado_anterior:
        importeAnticipo > 0 ? round2((amortizadoAnterior / importeAnticipo) * 100) : 0,
      amortizacion_actual: amortizacionActual,
      porcentaje_amortizacion_actual:
        importeAnticipo > 0 ? round2((amortizacionActual / importeAnticipo) * 100) : 0,
      amortizado_acumulado_actual: amortizadoAcumuladoActual,
      porcentaje_amortizado_actual:
        importeAnticipo > 0 ? round2((amortizadoAcumuladoActual / importeAnticipo) * 100) : 0,
      saldo_por_amortizar: saldoPorAmortizar,
      porcentaje_saldo_anticipo:
        importeAnticipo > 0 ? round2((saldoPorAmortizar / importeAnticipo) * 100) : 0,
      fundamento_legal: 'Art. 50 LOPSRM y Art. 143 RLOPSRM (amortización proporcional al anticipo otorgado).',
    };
  }

  /**
   * Cálculo de retención del 5 al millar (0.5% S.F.P. - Art. 191 Ley Federal de Derechos)
   */
  public calcularRetencionCincoAlMillar(importeEstimacionBruto: number) {
    const base = round2(importeEstimacionBruto);
    const retencion = round2(base * 0.005);
    return {
      base_calculo: base,
      tasa_aplicada: 0.005,
      porcentaje: 0.5,
      retencion_5_al_millar: retencion,
      fundamento_legal:
        'Art. 191 Ley Federal de Derechos y Art. 128 RLOPSRM (0.5% sobre importe bruto sin I.V.A.).',
    };
  }

  /**
   * Precálculo completo de retenciones y neto a recibir conforme a formato oficial de estimación
   */
  async precalcularRetenciones(dto: PrecalculoRetencionesDto) {
    const obra = await this.obraRepository.findOne({
      where: { id_obra: dto.id_obra, activo: true },
    });
    if (!obra) {
      throw new NotFoundException(`La obra con ID ${dto.id_obra} no existe.`);
    }

    const convenios = await this.convenioRepository.find({
      where: { id_obra: dto.id_obra, activo: true, estatus: 'AUTORIZADO' },
    });
    const montoConvenios = convenios.reduce((sum, c) => sum + Number(c.monto_adicional || 0), 0);
    const montoTotalContrato = round2(Number(obra.presupuesto_autorizado) + montoConvenios);

    const estimacionesPrevias = await this.estimacionRepository.find({
      where: { id_obra: dto.id_obra, activo: true },
    });
    const activasValidas = estimacionesPrevias.filter((e) => e.estatus_semaforo !== 'ROJO');

    const amortizadoAnterior = activasValidas.reduce(
      (sum, e) => sum + Number(e.amortizacion_anticipo || 0),
      0,
    );
    const estimadoAnterior = activasValidas.reduce(
      (sum, e) => sum + Number(e.importe_bruto || 0),
      0,
    );

    const amortizacion = this.calcularAmortizacionAnticipo({
      montoContrato: Number(obra.presupuesto_autorizado),
      porcentajeAnticipo: Number(obra.porcentaje_anticipo ?? 30),
      amortizadoAcumuladoAnterior: amortizadoAnterior,
      importeEstimacionBruto: dto.importe_bruto,
      esFiniquito: dto.es_finiquito,
    });

    const cincoAlMillar = this.calcularRetencionCincoAlMillar(dto.importe_bruto);
    const retencionAtraso = round2(dto.retencion_atraso_programa || 0);
    const otrasRet = round2(dto.otras_retenciones || 0);

    const subtotal = Math.max(0, round2(dto.importe_bruto - amortizacion.amortizacion_actual));
    const iva = round2(subtotal * 0.16);
    const netoCalculado = round2(
      subtotal + iva - cincoAlMillar.retencion_5_al_millar - retencionAtraso - otrasRet,
    );
    if (netoCalculado < 0) {
      throw new BadRequestException(
        'Inconsistencia financiera: Las retenciones y deductivas exceden el importe neto disponible de la estimación.',
      );
    }
    const netoARecibir = netoCalculado;

    const estimadoAcumuladoActual = round2(estimadoAnterior + dto.importe_bruto);
    const saldoPorEstimar = round2(montoTotalContrato - estimadoAcumuladoActual);

    return {
      id_obra: obra.id_obra,
      clave_obra: obra.clave_obra,
      nombre_obra: obra.nombre_obra,
      importes_sin_iva: {
        importe_contrato: montoTotalContrato,
        estimado_acumulado_anterior: round2(estimadoAnterior),
        estimacion_actual: round2(dto.importe_bruto),
        estimado_acumulado_actual: estimadoAcumuladoActual,
        saldo_por_estimar: saldoPorEstimar,
      },
      del_anticipo: amortizacion,
      cinco_al_millar: cincoAlMillar,
      neto_a_recibir: {
        importe_estimacion: round2(dto.importe_bruto),
        amortizacion_anticipo: amortizacion.amortizacion_actual,
        subtotal,
        iva,
        retencion_5_al_millar: cincoAlMillar.retencion_5_al_millar,
        retencion_atraso_programa: retencionAtraso,
        otras_retenciones: otrasRet,
        neto_a_recibir: netoARecibir,
        neto_a_recibir_letras: numeroALetrasMXN(netoARecibir),
      },
    };
  }

  /**
   * Formular y registrar una nueva estimación de obra
   */
  async crearEstimacion(usuario: any, dto: CreateEstimacionDto): Promise<Estimacion> {
    if (dto.periodo_fin < dto.periodo_inicio) {
      throw new BadRequestException(
        'La fecha de fin del periodo no puede ser anterior a la fecha de inicio.',
      );
    }

    const obra = await this.obraRepository.findOne({
      where: { id_obra: dto.id_obra, activo: true },
      relations: { asignaciones: true },
    });
    if (!obra) {
      throw new NotFoundException(`La obra con ID ${dto.id_obra} no existe.`);
    }
    if (obra.estatus === 'FINIQUITADA') {
      throw new BadRequestException(
        'La obra ya se encuentra FINIQUITADA; no es posible formular nuevas estimaciones.',
      );
    }
    if (obra.estatus === 'SUSPENDIDA') {
      throw new BadRequestException(
        'La obra se encuentra SUSPENDIDA; debe reanudarse antes de formular nuevas estimaciones.',
      );
    }
    if (obra.fecha_inicio_programada && dto.periodo_inicio < obra.fecha_inicio_programada) {
      throw new BadRequestException(
        `Inconsistencia en fechas: El periodo de la estimación (${dto.periodo_inicio}) no puede ser anterior al inicio programado de la obra (${obra.fecha_inicio_programada}).`,
      );
    }
    if (dto.fecha_corte && dto.fecha_corte < dto.periodo_inicio) {
      throw new BadRequestException(
        `Inconsistencia en fechas: La fecha de corte (${dto.fecha_corte}) no puede ser anterior al inicio del periodo (${dto.periodo_inicio}).`,
      );
    }
    if (dto.fecha_adendum && obra.fecha_contrato && dto.fecha_adendum < obra.fecha_contrato) {
      throw new BadRequestException(
        `Inconsistencia en fechas: La fecha del adéndum (${dto.fecha_adendum}) no puede ser anterior al contrato (${obra.fecha_contrato}).`,
      );
    }

    const rol = usuario.rol?.nombre_rol || usuario.rol;
    if (rol !== RoleEnum.ADMINISTRADOR) {
      const asignado = obra.asignaciones?.some(
        (a) => a.id_usuario === usuario.id_usuario && a.activo,
      );
      if (!asignado) {
        throw new ForbiddenException(
          'No tiene asignación activa en esta obra para formular estimaciones.',
        );
      }
    }

    // Obtener conceptos válidos de los catálogos activos de la obra y mapear linaje de clonación
    const catalogos = await this.catalogoRepository.find({
      where: { id_obra: dto.id_obra, activo: true },
      relations: { conceptos: true },
    });
    const conceptosMap = new Map<number, Concepto>();
    const origenMap = new Map<number, number | null>();
    for (const cat of catalogos) {
      for (const c of cat.conceptos || []) {
        if (c.activo) {
          conceptosMap.set(c.id_concepto, c);
          origenMap.set(c.id_concepto, c.id_concepto_origen ?? null);
        }
      }
    }
    const resolveRootConcepto = (idConcepto: number): number => {
      let cur = idConcepto;
      const visited = new Set<number>();
      while (origenMap.get(cur) && !visited.has(cur)) {
        visited.add(cur);
        cur = origenMap.get(cur)!;
      }
      return cur;
    };

    // Calcular acumulado previo por linaje de concepto de estimaciones no rechazadas
    const prevEstimaciones = await this.estimacionRepository.find({
      where: { id_obra: dto.id_obra, activo: true },
      relations: { detalles: true },
      order: { numero_estimacion: 'ASC' },
    });
    const prevValidas = prevEstimaciones.filter((e) => e.estatus_semaforo !== 'ROJO');
    const traslape = prevValidas.find(
      (e) => dto.periodo_inicio <= e.periodo_fin && dto.periodo_fin >= e.periodo_inicio,
    );
    if (traslape) {
      throw new BadRequestException(
        `Inconsistencia en periodos: El periodo (${dto.periodo_inicio} a ${dto.periodo_fin}) se traslapa con la Estimación #${traslape.numero_estimacion} (${traslape.periodo_inicio} a ${traslape.periodo_fin}).`,
      );
    }
    const acumuladoPorRaiz = new Map<number, number>();
    for (const est of prevValidas) {
      for (const det of est.detalles || []) {
        const rootId = resolveRootConcepto(det.id_concepto);
        acumuladoPorRaiz.set(
          rootId,
          round2((acumuladoPorRaiz.get(rootId) || 0) + Number(det.cantidad_ejecutada)),
        );
      }
    }

    let importeBruto = 0;
    const detallesACrear: Array<{
      id_concepto: number;
      cantidad_ejecutada: number;
      precio_unitario: number;
    }> = [];

    for (const item of dto.detalles) {
      const concepto = conceptosMap.get(item.id_concepto);
      if (!concepto) {
        throw new BadRequestException(
          `El concepto con ID ${item.id_concepto} no pertenece a ningún catálogo activo de la obra.`,
        );
      }

      const rootId = resolveRootConcepto(item.id_concepto);
      const prevCant = acumuladoPorRaiz.get(rootId) || 0;
      const nuevaAcumulada = round2(prevCant + Number(item.cantidad_ejecutada));
      const cantidadAutorizada = Number(concepto.cantidad);

      if (nuevaAcumulada > cantidadAutorizada + 0.001) {
        throw new BadRequestException(
          `El volumen acumulado del concepto ${concepto.clave_concepto} (${nuevaAcumulada}) excede la cantidad autorizada según proyecto (${cantidadAutorizada}).`,
        );
      }

      const pu = Number(concepto.costo_directo_unitario);
      importeBruto = round2(importeBruto + round2(Number(item.cantidad_ejecutada) * pu));
      detallesACrear.push({
        id_concepto: concepto.id_concepto,
        cantidad_ejecutada: round2(Number(item.cantidad_ejecutada)),
        precio_unitario: pu,
      });
    }

    const amortizadoAnterior = prevValidas.reduce(
      (sum, e) => sum + Number(e.amortizacion_anticipo || 0),
      0,
    );

    const amortCalc = this.calcularAmortizacionAnticipo({
      montoContrato: Number(obra.presupuesto_autorizado),
      porcentajeAnticipo: Number(obra.porcentaje_anticipo ?? 30),
      amortizadoAcumuladoAnterior: amortizadoAnterior,
      importeEstimacionBruto: importeBruto,
      esFiniquito: dto.es_finiquito,
    });

    const cincoMillarCalc = this.calcularRetencionCincoAlMillar(importeBruto);
    const retAtraso = round2(dto.retencion_atraso_programa || 0);
    const otrasRet = round2(dto.otras_retenciones || 0);

    const subtotal = Math.max(0, round2(importeBruto - amortCalc.amortizacion_actual));
    const iva = round2(subtotal * 0.16);
    const totalCalculado = round2(
      subtotal + iva - cincoMillarCalc.retencion_5_al_millar - retAtraso - otrasRet,
    );
    if (totalCalculado < 0) {
      throw new BadRequestException(
        'Inconsistencia financiera: La suma de retenciones por atraso y otras deductivas supera el importe neto disponible de la estimación.',
      );
    }
    const totalAPagar = totalCalculado;

    const maxNum = prevEstimaciones.reduce((m, e) => Math.max(m, e.numero_estimacion), 0);
    const fechaEnvio = new Date();
    const fechaLimite15 = new Date(fechaEnvio.getTime() + 15 * 24 * 60 * 60 * 1000);

    const estimacion = this.estimacionRepository.create({
      id_obra: dto.id_obra,
      id_superintendente: usuario.id_usuario,
      numero_estimacion: maxNum + 1,
      periodo_inicio: dto.periodo_inicio,
      periodo_fin: dto.periodo_fin,
      fecha_corte: dto.fecha_corte || dto.periodo_fin,
      numero_adendum: dto.numero_adendum || null,
      fecha_adendum: dto.fecha_adendum || null,
      importe_bruto: importeBruto,
      amortizacion_anticipo: amortCalc.amortizacion_actual,
      subtotal,
      iva,
      retencion_5_al_millar: cincoMillarCalc.retencion_5_al_millar,
      retencion_atraso_programa: retAtraso,
      otras_retenciones: otrasRet,
      total_a_pagar: totalAPagar,
      es_finiquito: Boolean(dto.es_finiquito),
      observaciones: dto.observaciones || null,
      estatus_semaforo: 'AMARILLO',
      fecha_limite_15_dias: fechaLimite15,
      activo: true,
    });

    const saved = await this.estimacionRepository.save(estimacion);

    for (const det of detallesACrear) {
      const entity = this.detalleRepository.create({
        id_estimacion: saved.id_estimacion,
        id_concepto: det.id_concepto,
        cantidad_ejecutada: det.cantidad_ejecutada,
        precio_unitario: det.precio_unitario,
      });
      await this.detalleRepository.save(entity);
    }

    return this.obtenerEstimacionPorId(saved.id_estimacion);
  }

  /**
   * Obtener conceptos vigentes estimables de la obra (catálogo modificado más reciente u original + extraordinarios)
   * con su acumulado estimado previo y saldo por ejecutar.
   */
  async obtenerConceptosEstimables(idObra: number) {
    const obra = await this.obraRepository.findOne({ where: { id_obra: idObra, activo: true } });
    if (!obra) {
      throw new NotFoundException(`La obra con ID ${idObra} no existe.`);
    }

    const catalogos = await this.catalogoRepository.find({
      where: { id_obra: idObra, activo: true },
      relations: { conceptos: { partida_rel: true } },
      order: { version: 'ASC', fecha_creacion: 'ASC' },
    });

    const origenMap = new Map<number, number | null>();
    for (const cat of catalogos) {
      for (const c of cat.conceptos || []) {
        if (c.activo) {
          origenMap.set(c.id_concepto, c.id_concepto_origen ?? null);
        }
      }
    }
    const resolveRootConcepto = (idConcepto: number): number => {
      let cur = idConcepto;
      const visited = new Set<number>();
      while (origenMap.get(cur) && !visited.has(cur)) {
        visited.add(cur);
        cur = origenMap.get(cur)!;
      }
      return cur;
    };

    const modificados = catalogos.filter((c) => c.tipo_catalogo === 'MODIFICADO');
    const catalogoBase =
      modificados.length > 0
        ? modificados[modificados.length - 1]
        : catalogos.find((c) => c.tipo_catalogo === 'ORIGINAL');
    const extraordinarios = catalogos.filter((c) => c.tipo_catalogo === 'EXTRAORDINARIO');

    const prevEstimaciones = await this.estimacionRepository.find({
      where: { id_obra: idObra, activo: true },
      relations: { detalles: true },
    });
    const acumuladoPorRaiz = new Map<number, number>();
    for (const est of prevEstimaciones.filter((e) => e.estatus_semaforo !== 'ROJO')) {
      for (const det of est.detalles || []) {
        const rootId = resolveRootConcepto(det.id_concepto);
        acumuladoPorRaiz.set(
          rootId,
          round2((acumuladoPorRaiz.get(rootId) || 0) + Number(det.cantidad_ejecutada)),
        );
      }
    }

    const seleccionados: Concepto[] = [];
    if (catalogoBase?.conceptos) {
      seleccionados.push(...catalogoBase.conceptos.filter((c) => c.activo));
    }
    for (const catExt of extraordinarios) {
      for (const c of catExt.conceptos || []) {
        if (c.activo) seleccionados.push(c);
      }
    }

    return seleccionados.map((c) => {
      const rootId = resolveRootConcepto(c.id_concepto);
      const estAnt = round2(acumuladoPorRaiz.get(rootId) || 0);
      const cantAutorizada = round2(Number(c.cantidad));
      return {
        id_concepto: c.id_concepto,
        clave_concepto: c.clave_concepto,
        descripcion: c.descripcion,
        unidad_medida: c.unidad_medida,
        cantidad: cantAutorizada,
        costo_directo_unitario: round2(Number(c.costo_directo_unitario)),
        partida: c.partida,
        codigo_partida: c.partida_rel?.codigo_partida || c.partida || 'PART-01',
        nombre_partida: c.partida_rel?.nombre_partida || c.partida || 'General',
        es_extraordinario: Boolean(c.es_extraordinario),
        estimado_anterior: estAnt,
        por_ejecutar: Math.max(0, round2(cantAutorizada - estAnt)),
      };
    });
  }

  async listarPorObra(idObra: number): Promise<Estimacion[]> {
    const obra = await this.obraRepository.findOne({ where: { id_obra: idObra, activo: true } });
    if (!obra) {
      throw new NotFoundException(`La obra con ID ${idObra} no existe.`);
    }

    return this.estimacionRepository.find({
      where: { id_obra: idObra, activo: true },
      relations: {
        superintendente: true,
        detalles: { concepto: { partida_rel: true } },
      },
      order: { numero_estimacion: 'ASC' },
    });
  }

  async obtenerEstimacionPorId(idEstimacion: number): Promise<Estimacion> {
    const est = await this.estimacionRepository.findOne({
      where: { id_estimacion: idEstimacion, activo: true },
      relations: {
        obra: { asignaciones: { usuario: true } },
        superintendente: true,
        detalles: { concepto: { partida_rel: true } },
      },
    });
    if (!est) {
      throw new NotFoundException(`Estimación con ID ${idEstimacion} no encontrada.`);
    }
    return est;
  }

  /**
   * Flujo semáforo (Art. 54 LOPSRM): AMARILLO -> NARANJA (Supervisor) -> VERDE (Residente) / ROJO (Rechazo)
   */
  async actualizarSemaforo(
    idEstimacion: number,
    usuario: any,
    dto: UpdateSemaforoEstimacionDto,
  ): Promise<Estimacion> {
    const est = await this.obtenerEstimacionPorId(idEstimacion);
    const rol = usuario.rol?.nombre_rol || usuario.rol || usuario.role;
    const actual = est.estatus_semaforo;
    const nuevo = dto.estatus_semaforo;

    if (nuevo === 'NARANJA') {
      if (rol !== RoleEnum.SUPERVISOR && rol !== RoleEnum.ADMINISTRADOR) {
        throw new ForbiddenException(
          'Solo el Supervisor o Administrador puede otorgar el visto bueno técnico (Naranja).',
        );
      }
      if (actual === 'VERDE') {
        throw new BadRequestException(
          'La estimación ya cuenta con autorización definitiva de pago (VERDE) y no puede modificarse.',
        );
      }
      if (actual === nuevo) {
        throw new BadRequestException(`La estimación ya se encuentra en estatus ${actual}.`);
      }
      if (actual !== 'AMARILLO') {
        throw new BadRequestException(
          `Transición inválida: Solo una estimación en AMARILLO puede pasar a revisión técnica NARANJA (estado actual: ${actual}).`,
        );
      }
    } else if (nuevo === 'VERDE') {
      if (rol !== RoleEnum.RESIDENTE && rol !== RoleEnum.ADMINISTRADOR) {
        throw new ForbiddenException(
          'Solo el Residente de Obra o Administrador puede autorizar el pago definitivo (Verde).',
        );
      }
      if (actual === 'VERDE') {
        throw new BadRequestException(
          'La estimación ya cuenta con autorización definitiva de pago (VERDE) y no puede modificarse.',
        );
      }
      if (actual !== 'NARANJA') {
        throw new BadRequestException(
          'Conforme al flujo de revisión de 15 días (Art. 54 LOPSRM), la estimación debe contar primero con el Visto Bueno Técnico del Supervisor (NARANJA) antes de su autorización definitiva (VERDE).',
        );
      }
    } else if (nuevo === 'ROJO') {
      if (
        rol !== RoleEnum.SUPERVISOR &&
        rol !== RoleEnum.RESIDENTE &&
        rol !== RoleEnum.ADMINISTRADOR
      ) {
        throw new ForbiddenException('No tiene permisos para rechazar esta estimación.');
      }
      if (actual === 'VERDE') {
        throw new BadRequestException(
          'La estimación ya cuenta con autorización definitiva de pago (VERDE) y no puede modificarse.',
        );
      }
      if (actual === nuevo) {
        throw new BadRequestException(`La estimación ya se encuentra en estatus ${actual}.`);
      }
      if (!dto.motivo_rechazo?.trim()) {
        throw new BadRequestException('Debe especificar el motivo de rechazo al marcar la estimación en Rojo.');
      }
    } else if (nuevo === 'AMARILLO') {
      if (rol !== RoleEnum.SUPERINTENDENTE && rol !== RoleEnum.ADMINISTRADOR) {
        throw new ForbiddenException(
          'Solo el Superintendente o Administrador puede reenviar a revisión una estimación corregida.',
        );
      }
      if (actual === 'VERDE') {
        throw new BadRequestException(
          'La estimación ya cuenta con autorización definitiva de pago (VERDE) y no puede modificarse.',
        );
      }
      if (actual === nuevo) {
        throw new BadRequestException(`La estimación ya se encuentra en estatus ${actual}.`);
      }
      if (actual !== 'ROJO') {
        throw new BadRequestException('Solo una estimación rechazada (ROJO) puede reenviarse a AMARILLO.');
      }
      const fechaEnvio = new Date();
      est.fecha_limite_15_dias = new Date(fechaEnvio.getTime() + 15 * 24 * 60 * 60 * 1000);
    }

    if (dto.retencion_atraso_programa !== undefined) {
      const retAtraso = round2(dto.retencion_atraso_programa);
      const nuevoTotal = round2(
        Number(est.subtotal) +
          Number(est.iva) -
          Number(est.retencion_5_al_millar) -
          retAtraso -
          Number(est.otras_retenciones),
      );
      if (nuevoTotal < 0) {
        throw new BadRequestException(
          'La retención por atraso de programa no puede superar el saldo neto disponible de la estimación.',
        );
      }
      est.retencion_atraso_programa = retAtraso;
      est.total_a_pagar = nuevoTotal;
    }

    est.estatus_semaforo = nuevo;
    est.motivo_rechazo = nuevo === 'ROJO' ? dto.motivo_rechazo?.trim() || null : null;
    if (nuevo === 'VERDE') {
      est.fecha_autorizacion_final = new Date();
    }

    await this.estimacionRepository.save(est);
    return this.obtenerEstimacionPorId(idEstimacion);
  }

  /**
   * Construye la estructura exacta de las 3 hojas de ESTIMACION.xls:
   * 1. Carátula de Estimación
   * 2. Hoja Portada (Estimación de Servicios Ejecutados)
   * 3. Hoja Resumen (Resumen por Partida)
   */
  async obtenerFormatoEstCliente(idEstimacion: number): Promise<EstimacionCaratulaData> {
    const est = await this.obtenerEstimacionPorId(idEstimacion);
    const obra = est.obra;

    const convenios = await this.convenioRepository.find({
      where: { id_obra: obra.id_obra, activo: true, estatus: 'AUTORIZADO' },
    });
    const montoConvenios = convenios.reduce((sum, c) => sum + Number(c.monto_adicional || 0), 0);
    const importeContratoTotal = round2(Number(obra.presupuesto_autorizado) + montoConvenios);

    const todasEst = await this.estimacionRepository.find({
      where: { id_obra: obra.id_obra, activo: true },
      relations: { detalles: true },
      order: { numero_estimacion: 'ASC' },
    });
    const anteriores = todasEst.filter(
      (e) => e.numero_estimacion < est.numero_estimacion && e.estatus_semaforo !== 'ROJO',
    );

    const estimadoAnterior = round2(
      anteriores.reduce((sum, e) => sum + Number(e.importe_bruto || 0), 0),
    );
    const estimacionActual = round2(Number(est.importe_bruto || 0));
    const estimadoAcumuladoActual = round2(estimadoAnterior + estimacionActual);
    const saldoPorEstimar = round2(importeContratoTotal - estimadoAcumuladoActual);

    const porcentajeAnticipo = Number(obra.porcentaje_anticipo ?? 30);
    const importeAnticipo = round2(Number(obra.presupuesto_autorizado) * (porcentajeAnticipo / 100));
    const amortizadoAnterior = round2(
      anteriores.reduce((sum, e) => sum + Number(e.amortizacion_anticipo || 0), 0),
    );
    const amortizacionActual = round2(Number(est.amortizacion_anticipo || 0));
    const amortizadoAcumuladoActual = round2(amortizadoAnterior + amortizacionActual);
    const saldoPorAmortizar = Math.max(0, round2(importeAnticipo - amortizadoAcumuladoActual));

    // Acumulado previo por linaje de concepto para la Hoja Portada
    const catalogosObra = await this.catalogoRepository.find({
      where: { id_obra: obra.id_obra, activo: true },
      relations: { conceptos: true },
    });
    const origenMap = new Map<number, number | null>();
    for (const cat of catalogosObra) {
      for (const c of cat.conceptos || []) {
        origenMap.set(c.id_concepto, c.id_concepto_origen ?? null);
      }
    }
    const resolveRootConcepto = (idConcepto: number): number => {
      let cur = idConcepto;
      const visited = new Set<number>();
      while (origenMap.get(cur) && !visited.has(cur)) {
        visited.add(cur);
        cur = origenMap.get(cur)!;
      }
      return cur;
    };

    const cantAnteriorPorRaiz = new Map<number, number>();
    for (const prev of anteriores) {
      for (const det of prev.detalles || []) {
        const rootId = resolveRootConcepto(det.id_concepto);
        cantAnteriorPorRaiz.set(
          rootId,
          round2((cantAnteriorPorRaiz.get(rootId) || 0) + Number(det.cantidad_ejecutada)),
        );
      }
    }

    // Agrupar detalles por partida para Hoja Portada y Hoja Resumen
    const partidaMap = new Map<
      string,
      {
        codigo_partida: string;
        nombre_partida: string;
        importe: number;
        conceptos: EstimacionCaratulaData['partidas_portada'][0]['conceptos'];
      }
    >();

    let consecutivo = 1;
    for (const det of est.detalles || []) {
      const c = det.concepto;
      const codigoPartida = c?.partida_rel?.codigo_partida || c?.partida || 'PART-01';
      const nombrePartida = c?.partida_rel?.nombre_partida || c?.partida || 'General';
      const key = `${codigoPartida}__${nombrePartida}`;
      if (!partidaMap.has(key)) {
        partidaMap.set(key, {
          codigo_partida: codigoPartida,
          nombre_partida: nombrePartida,
          importe: 0,
          conceptos: [],
        });
      }

      const cantAnt = cantAnteriorPorRaiz.get(resolveRootConcepto(det.id_concepto)) || 0;
      const cantAct = round2(Number(det.cantidad_ejecutada));
      const totalEst = round2(cantAnt + cantAct);
      const segunProyecto = round2(Number(c?.cantidad || 0));
      const porEjecutar = round2(segunProyecto - totalEst);
      const pu = round2(Number(det.precio_unitario));
      const imp = round2(cantAct * pu);

      const pEntry = partidaMap.get(key)!;
      pEntry.importe = round2(pEntry.importe + imp);
      pEntry.conceptos.push({
        consecutivo: consecutivo++,
        especificacion_num: c?.clave_concepto || `CON-${det.id_concepto}`,
        concepto_obra: c?.descripcion || 'Concepto de obra',
        unidad: c?.unidad_medida || 'pza',
        segun_proyecto: segunProyecto,
        hasta_estimacion_anterior: cantAnt,
        de_esta_estimacion: cantAct,
        total_estimado: totalEst,
        por_ejecutar: porEjecutar,
        precio_unitario: pu,
        importe: imp,
      });
    }

    const partidasPortada = Array.from(partidaMap.values()).map((p) => ({
      codigo_partida: p.codigo_partida,
      nombre_partida: p.nombre_partida,
      conceptos: p.conceptos,
    }));

    const resumenPartidas = Array.from(partidaMap.values()).map((p) => ({
      codigo_partida: p.codigo_partida,
      nombre_partida: p.nombre_partida,
      importe: p.importe,
    }));

    const supAsig = obra.asignaciones?.find((a) => a.rol_en_obra === 'SUPERVISOR');
    const resAsig = obra.asignaciones?.find((a) => a.rol_en_obra === 'RESIDENTE');

    return {
      dependencia: obra.dependencia_convocante || 'DIRECCIÓN GENERAL DE OBRAS PÚBLICAS',
      subdireccion: 'SUBDIRECCIÓN DE CONTROL DE OBRAS',
      gerencia: 'GERENCIA DE SUPERVISIÓN',
      fecha_emision: est.fecha_corte || est.periodo_fin,
      descripcion_obra: obra.nombre_obra,
      clave_obra: obra.clave_obra,
      lugar_obra: obra.lugar_obra || 'Ciudad de México',
      contrato: {
        numero_contrato: obra.numero_contrato,
        fecha_contrato: obra.fecha_contrato || obra.fecha_inicio_programada,
        numero_adendum: est.numero_adendum || 'N/A',
        fecha_adendum: est.fecha_adendum || 'N/A',
        fianza_cumplimiento: obra.fianza_cumplimiento_num
          ? `${obra.fianza_cumplimiento_num} (${obra.fianza_cumplimiento_fecha || ''})`
          : 'En expediente (10% Art. 48 LOPSRM)',
        fianza_anticipo: obra.fianza_anticipo_num
          ? `${obra.fianza_anticipo_num} (${obra.fianza_anticipo_fecha || ''})`
          : 'En expediente (100% Art. 48 LOPSRM)',
        periodo_autorizado: `Del ${obra.fecha_inicio_programada} al ${obra.fecha_termino_programada}`,
      },
      contratista: {
        razon_social: obra.razon_social_contratista || 'Contratista Adjudicado',
        rfc: obra.rfc_contratista || 'N/A',
        registro_iva: obra.registro_iva_contratista || 'N/A',
        registro_cmic: obra.registro_cmic_contratista || 'N/A',
        registro_padron: obra.registro_padron_contratista || 'N/A',
      },
      estimacion: {
        id_estimacion: est.id_estimacion,
        numero_estimacion: est.numero_estimacion,
        numero_texto: numeroEnTexto(est.numero_estimacion),
        periodo: `Del ${est.periodo_inicio} al ${est.periodo_fin}`,
        estatus_semaforo: est.estatus_semaforo,
      },
      importes_sin_iva: {
        importe_contrato: importeContratoTotal,
        estimado_acumulado_anterior: estimadoAnterior,
        porcentaje_anterior:
          importeContratoTotal > 0 ? round2((estimadoAnterior / importeContratoTotal) * 100) : 0,
        estimacion_actual: estimacionActual,
        porcentaje_actual:
          importeContratoTotal > 0 ? round2((estimacionActual / importeContratoTotal) * 100) : 0,
        estimado_acumulado_actual: estimadoAcumuladoActual,
        porcentaje_acumulado_actual:
          importeContratoTotal > 0
            ? round2((estimadoAcumuladoActual / importeContratoTotal) * 100)
            : 0,
        saldo_por_estimar: saldoPorEstimar,
        porcentaje_saldo:
          importeContratoTotal > 0 ? round2((saldoPorEstimar / importeContratoTotal) * 100) : 0,
      },
      del_anticipo: {
        porcentaje_anticipo_contrato: porcentajeAnticipo,
        importe_anticipo: importeAnticipo,
        amortizado_acumulado_anterior: amortizadoAnterior,
        porcentaje_amortizado_anterior:
          importeAnticipo > 0 ? round2((amortizadoAnterior / importeAnticipo) * 100) : 0,
        amortizacion_actual: amortizacionActual,
        porcentaje_amortizacion_actual:
          importeAnticipo > 0 ? round2((amortizacionActual / importeAnticipo) * 100) : 0,
        amortizado_acumulado_actual: amortizadoAcumuladoActual,
        porcentaje_amortizado_actual:
          importeAnticipo > 0 ? round2((amortizadoAcumuladoActual / importeAnticipo) * 100) : 0,
        saldo_por_amortizar: saldoPorAmortizar,
        porcentaje_saldo_anticipo:
          importeAnticipo > 0 ? round2((saldoPorAmortizar / importeAnticipo) * 100) : 0,
      },
      neto_a_recibir: {
        importe_estimacion: estimacionActual,
        amortizacion_anticipo: amortizacionActual,
        subtotal: round2(Number(est.subtotal)),
        iva: round2(Number(est.iva)),
        retencion_5_al_millar: round2(Number(est.retencion_5_al_millar)),
        retencion_atraso_programa: round2(Number(est.retencion_atraso_programa || 0)),
        otras_retenciones: round2(Number(est.otras_retenciones || 0)),
        neto_a_recibir: round2(Number(est.total_a_pagar)),
      },
      partidas_portada: partidasPortada,
      resumen_partidas: resumenPartidas,
      importe_bruto_letras: numeroALetrasMXN(estimacionActual),
      neto_recibir_letras: numeroALetrasMXN(Number(est.total_a_pagar)),
      firmas: {
        superintendente: est.superintendente?.nombre_completo || 'Superintendente de Construcción',
        supervisor: supAsig?.usuario?.nombre_completo || 'Supervisor de Obra',
        residente: resAsig?.usuario?.nombre_completo || 'Residente de Obra',
      },
    };
  }

  /**
   * Aplicar retenciones al balance general de obra
   */
  async obtenerBalanceObra(idObra: number) {
    const obra = await this.obraRepository.findOne({ where: { id_obra: idObra, activo: true } });
    if (!obra) {
      throw new NotFoundException(`La obra con ID ${idObra} no existe.`);
    }

    const convenios = await this.convenioRepository.find({
      where: { id_obra: idObra, activo: true, estatus: 'AUTORIZADO' },
    });
    const montoConvenios = round2(
      convenios.reduce((sum, c) => sum + Number(c.monto_adicional || 0), 0),
    );
    const montoContratoOriginal = round2(Number(obra.presupuesto_autorizado));
    const montoTotalAutorizado = round2(montoContratoOriginal + montoConvenios);

    const estimaciones = await this.estimacionRepository.find({
      where: { id_obra: idObra, activo: true },
      order: { numero_estimacion: 'ASC' },
    });
    const validas = estimaciones.filter((e) => e.estatus_semaforo !== 'ROJO');
    const autorizadas = validas.filter((e) => e.estatus_semaforo === 'VERDE');

    const totalEstimadoBruto = round2(validas.reduce((s, e) => s + Number(e.importe_bruto || 0), 0));
    const totalAmortizado = round2(validas.reduce((s, e) => s + Number(e.amortizacion_anticipo || 0), 0));
    const totalSubtotal = round2(validas.reduce((s, e) => s + Number(e.subtotal || 0), 0));
    const totalIva = round2(validas.reduce((s, e) => s + Number(e.iva || 0), 0));
    const total5Millar = round2(validas.reduce((s, e) => s + Number(e.retencion_5_al_millar || 0), 0));
    const totalRetAtraso = round2(
      validas.reduce((s, e) => s + Number(e.retencion_atraso_programa || 0), 0),
    );
    const totalOtrasRet = round2(validas.reduce((s, e) => s + Number(e.otras_retenciones || 0), 0));
    const totalNetoEstimado = round2(validas.reduce((s, e) => s + Number(e.total_a_pagar || 0), 0));
    const totalNetoPagado = round2(
      autorizadas.reduce((s, e) => s + Number(e.total_a_pagar || 0), 0),
    );

    const porcentajeAnticipo = Number(obra.porcentaje_anticipo ?? 30);
    const anticipoOtorgado = round2(montoContratoOriginal * (porcentajeAnticipo / 100));
    const saldoAnticipoPorAmortizar = Math.max(0, round2(anticipoOtorgado - totalAmortizado));
    const saldoContratoPorEstimar = round2(montoTotalAutorizado - totalEstimadoBruto);
    const avanceFinancieroPct =
      montoTotalAutorizado > 0 ? round2((totalEstimadoBruto / montoTotalAutorizado) * 100) : 0;

    return {
      id_obra: obra.id_obra,
      clave_obra: obra.clave_obra,
      nombre_obra: obra.nombre_obra,
      numero_contrato: obra.numero_contrato,
      monto_contrato_original: montoContratoOriginal,
      monto_convenios: montoConvenios,
      monto_total_autorizado: montoTotalAutorizado,
      porcentaje_anticipo: porcentajeAnticipo,
      anticipo_otorgado: anticipoOtorgado,
      anticipo_amortizado: totalAmortizado,
      saldo_anticipo_por_amortizar: saldoAnticipoPorAmortizar,
      total_estimado_bruto: totalEstimadoBruto,
      saldo_contrato_por_estimar: saldoContratoPorEstimar,
      avance_financiero_pct: avanceFinancieroPct,
      retencion_5_al_millar_acumulada: total5Millar,
      retencion_atraso_acumulada: totalRetAtraso,
      otras_retenciones_acumuladas: totalOtrasRet,
      total_deducciones_y_retenciones: round2(
        totalAmortizado + total5Millar + totalRetAtraso + totalOtrasRet,
      ),
      subtotal_gravable: totalSubtotal,
      iva_acumulado: totalIva,
      total_neto_estimado: totalNetoEstimado,
      total_neto_autorizado_pagado: totalNetoPagado,
      saldo_neto_pendiente_autorizar: Math.max(0, round2(totalNetoEstimado - totalNetoPagado)),
      cantidad_estimaciones: validas.length,
      estimaciones_autorizadas: autorizadas.length,
    };
  }

  /**
   * Dashboard Ejecutivo para Dirección General
   */
  async obtenerDashboardEjecutivo() {
    const obras = await this.obraRepository.find({
      where: { activo: true },
      order: { fecha_creacion: 'DESC' },
    });

    const estimacionesAll = await this.estimacionRepository.find({
      where: { activo: true },
    });
    const conveniosAll = await this.convenioRepository.find({
      where: { activo: true, estatus: 'AUTORIZADO' },
    });
    const reportesAll = await this.reporteRepository.find({
      where: { activo: true },
      relations: { incidencias: true },
      order: { fecha_reporte: 'ASC' },
    });

    const hoy = new Date();
    let presupuestoGlobal = 0;
    let ejercidoGlobal = 0;
    let retenciones5MillarGlobal = 0;
    let anticipoOtorgadoGlobal = 0;
    let anticipoAmortizadoGlobal = 0;
    let sumaAvanceFisico = 0;

    const detalleObras = obras.map((obra) => {
      const convs = conveniosAll.filter((c) => c.id_obra === obra.id_obra);
      const montoConvenios = convs.reduce((s, c) => s + Number(c.monto_adicional || 0), 0);
      const presupuestoAutorizado = round2(Number(obra.presupuesto_autorizado) + montoConvenios);

      const ests = estimacionesAll.filter(
        (e) => e.id_obra === obra.id_obra && e.estatus_semaforo !== 'ROJO',
      );
      const estimadoBruto = round2(ests.reduce((s, e) => s + Number(e.importe_bruto || 0), 0));
      const amortizado = round2(ests.reduce((s, e) => s + Number(e.amortizacion_anticipo || 0), 0));
      const ret5Millar = round2(ests.reduce((s, e) => s + Number(e.retencion_5_al_millar || 0), 0));
      const netoAutorizado = round2(
        ests
          .filter((e) => e.estatus_semaforo === 'VERDE')
          .reduce((s, e) => s + Number(e.total_a_pagar || 0), 0),
      );

      const reps = reportesAll.filter((r) => r.id_obra === obra.id_obra);
      const ultimoRep = reps.length > 0 ? reps[reps.length - 1] : null;
      const avanceFisico = ultimoRep ? round2(Number(ultimoRep.avance_fisico_acumulado)) : 0;
      const avanceFinanciero =
        presupuestoAutorizado > 0 ? round2((estimadoBruto / presupuestoAutorizado) * 100) : 0;

      // Avance programado lineal de referencia según fechas contractuales
      const inicio = new Date(obra.fecha_inicio_programada).getTime();
      const fin = new Date(obra.fecha_termino_programada).getTime();
      const ahora = hoy.getTime();
      let avanceProgramadoPct = 0;
      if (fin > inicio) {
        const t = Math.max(0, Math.min(1, (ahora - inicio) / (fin - inicio)));
        avanceProgramadoPct = round2(100 * (3 * t * t - 2 * t * t * t));
      }

      const incidenciasPendientes = reps.reduce(
        (sum, r) => sum + (r.incidencias || []).filter((i) => i.estatus === 'Pendiente').length,
        0,
      );

      const desviacionFisica = round2(avanceFisico - avanceProgramadoPct);
      const desviacionFisicoFinanciera = round2(avanceFisico - avanceFinanciero);

      let semaforoEjecutivo: 'EN_TIEMPO' | 'ATENCION' | 'RETRASO' = 'EN_TIEMPO';
      if (desviacionFisica < -10 || incidenciasPendientes >= 3) {
        semaforoEjecutivo = 'RETRASO';
      } else if (desviacionFisica < -3 || incidenciasPendientes > 0) {
        semaforoEjecutivo = 'ATENCION';
      }

      const pctAnt = Number(obra.porcentaje_anticipo ?? 30);
      const antObra = round2(Number(obra.presupuesto_autorizado) * (pctAnt / 100));

      presupuestoGlobal = round2(presupuestoGlobal + presupuestoAutorizado);
      ejercidoGlobal = round2(ejercidoGlobal + estimadoBruto);
      retenciones5MillarGlobal = round2(retenciones5MillarGlobal + ret5Millar);
      anticipoOtorgadoGlobal = round2(anticipoOtorgadoGlobal + antObra);
      anticipoAmortizadoGlobal = round2(anticipoAmortizadoGlobal + amortizado);
      sumaAvanceFisico += avanceFisico;

      return {
        id_obra: obra.id_obra,
        clave_obra: obra.clave_obra,
        nombre_obra: obra.nombre_obra,
        numero_contrato: obra.numero_contrato,
        estatus: obra.estatus,
        fecha_inicio_programada: obra.fecha_inicio_programada,
        fecha_termino_programada: obra.fecha_termino_programada,
        presupuesto_autorizado: presupuestoAutorizado,
        estimado_bruto: estimadoBruto,
        neto_autorizado: netoAutorizado,
        saldo_por_ejercer: round2(presupuestoAutorizado - estimadoBruto),
        avance_fisico_pct: avanceFisico,
        avance_financiero_pct: avanceFinanciero,
        avance_programado_pct: avanceProgramadoPct,
        desviacion_fisica_pct: desviacionFisica,
        desviacion_fisico_financiera_pct: desviacionFisicoFinanciera,
        retencion_5_al_millar: ret5Millar,
        anticipo_amortizado: amortizado,
        incidencias_pendientes: incidenciasPendientes,
        total_reportes: reps.length,
        total_estimaciones: ests.length,
        semaforo_ejecutivo: semaforoEjecutivo,
      };
    });

    const totalObras = obras.length;
    const avanceFisicoGlobal = totalObras > 0 ? round2(sumaAvanceFisico / totalObras) : 0;
    const avanceFinancieroGlobal =
      presupuestoGlobal > 0 ? round2((ejercidoGlobal / presupuestoGlobal) * 100) : 0;

    return {
      resumen_ejecutivo: {
        total_obras: totalObras,
        obras_en_ejecucion: obras.filter((o) => o.estatus === 'EN_EJECUCION').length,
        obras_terminadas_o_finiquitadas: obras.filter(
          (o) => o.estatus === 'TERMINADA' || o.estatus === 'FINIQUITADA',
        ).length,
        obras_suspendidas: obras.filter((o) => o.estatus === 'SUSPENDIDA').length,
        presupuesto_total_contratado: presupuestoGlobal,
        monto_total_ejercido: ejercidoGlobal,
        saldo_total_por_ejercer: round2(presupuestoGlobal - ejercidoGlobal),
        avance_fisico_promedio_pct: avanceFisicoGlobal,
        avance_financiero_global_pct: avanceFinancieroGlobal,
        retenciones_5_al_millar_totales: retenciones5MillarGlobal,
        anticipos_otorgados_totales: anticipoOtorgadoGlobal,
        anticipos_amortizados_totales: anticipoAmortizadoGlobal,
      },
      obras: detalleObras,
    };
  }

  /**
   * Generar Curva S ejecutiva (Programado vs Avance Físico Real vs Avance Financiero Real)
   */
  async obtenerCurvaSObra(idObra: number) {
    const obra = await this.obraRepository.findOne({ where: { id_obra: idObra, activo: true } });
    if (!obra) {
      throw new NotFoundException(`La obra con ID ${idObra} no existe.`);
    }

    const convenios = await this.convenioRepository.find({
      where: { id_obra: idObra, activo: true, estatus: 'AUTORIZADO' },
    });
    const montoTotalAutorizado = round2(
      Number(obra.presupuesto_autorizado) +
        convenios.reduce((s, c) => s + Number(c.monto_adicional || 0), 0),
    );

    const reportes = await this.reporteRepository.find({
      where: { id_obra: idObra, activo: true },
      order: { fecha_reporte: 'ASC' },
    });

    const estimaciones = await this.estimacionRepository.find({
      where: { id_obra: idObra, activo: true },
      order: { periodo_fin: 'ASC' },
    });
    const estValidas = estimaciones.filter((e) => e.estatus_semaforo !== 'ROJO');

    const startMs = new Date(obra.fecha_inicio_programada).getTime();
    const endMs = Math.max(startMs + 86400000, new Date(obra.fecha_termino_programada).getTime());
    const totalCortes = 6;

    const puntos: Array<{
      periodo: string;
      fecha_corte: string;
      programado_pct: number;
      fisico_real_pct: number;
      financiero_real_pct: number;
      desviacion_fisica: number;
      desviacion_financiera: number;
    }> = [];

    for (let i = 0; i <= totalCortes; i++) {
      const t = i / totalCortes;
      const corteDate = new Date(startMs + (endMs - startMs) * t);
      const fechaStr = corteDate.toISOString().split('T')[0];

      // Curva S polinómica cúbica (suavizada 0% -> 100%)
      const programadoPct = round2(100 * (3 * t * t - 2 * t * t * t));

      const repsHastaFecha = reportes.filter((r) => r.fecha_reporte <= fechaStr);
      const fisicoReal =
        repsHastaFecha.length > 0
          ? round2(Number(repsHastaFecha[repsHastaFecha.length - 1].avance_fisico_acumulado))
          : 0;

      const estHastaFecha = estValidas.filter((e) => e.periodo_fin <= fechaStr);
      const acumuladoFin = estHastaFecha.reduce((s, e) => s + Number(e.importe_bruto || 0), 0);
      const financieroReal =
        montoTotalAutorizado > 0 ? round2((acumuladoFin / montoTotalAutorizado) * 100) : 0;

      puntos.push({
        periodo: i === 0 ? 'Inicio' : `Corte ${i}`,
        fecha_corte: fechaStr,
        programado_pct: programadoPct,
        fisico_real_pct: fisicoReal,
        financiero_real_pct: financieroReal,
        desviacion_fisica: round2(fisicoReal - programadoPct),
        desviacion_financiera: round2(financieroReal - programadoPct),
      });
    }

    return {
      id_obra: obra.id_obra,
      clave_obra: obra.clave_obra,
      nombre_obra: obra.nombre_obra,
      fecha_inicio_programada: obra.fecha_inicio_programada,
      fecha_termino_programada: obra.fecha_termino_programada,
      monto_total_autorizado: montoTotalAutorizado,
      puntos,
    };
  }

  /**
   * Consultar balance final de obra concatenando estimación final y reportes de supervisión
   */
  async obtenerBalanceFinalObra(idObra: number) {
    const balance = await this.obtenerBalanceObra(idObra);
    const estimaciones = await this.listarPorObra(idObra);
    const estValidas = estimaciones.filter((e) => e.estatus_semaforo !== 'ROJO');
    const estimacionFinal = estValidas.length > 0 ? estValidas[estValidas.length - 1] : null;
    const estimacionesPendientesAutorizar = estValidas.filter(
      (e) => e.estatus_semaforo !== 'VERDE',
    ).length;

    const reportes = await this.reporteRepository.find({
      where: { id_obra: idObra, activo: true },
      relations: { incidencias: true },
      order: { fecha_reporte: 'ASC' },
    });
    const ultimoReporte = reportes.length > 0 ? reportes[reportes.length - 1] : null;
    const incidenciasTotales = reportes.flatMap((r) => r.incidencias || []);
    const incidenciasPendientes = incidenciasTotales.filter((i) => i.estatus === 'Pendiente').length;
    const incidenciasResueltas = incidenciasTotales.filter((i) => i.estatus === 'Solucionado').length;

    const economiasNoEjercidas = Math.max(0, balance.saldo_contrato_por_estimar);
    const excedentesSobreContrato = Math.max(0, round2(-balance.saldo_contrato_por_estimar));

    return {
      ...balance,
      economias_no_ejercidas: economiasNoEjercidas,
      excedentes_sobre_contrato: excedentesSobreContrato,
      estimacion_final: estimacionFinal
        ? {
            id_estimacion: estimacionFinal.id_estimacion,
            numero_estimacion: estimacionFinal.numero_estimacion,
            periodo_inicio: estimacionFinal.periodo_inicio,
            periodo_fin: estimacionFinal.periodo_fin,
            importe_bruto: Number(estimacionFinal.importe_bruto),
            amortizacion_anticipo: Number(estimacionFinal.amortizacion_anticipo),
            retencion_5_al_millar: Number(estimacionFinal.retencion_5_al_millar),
            total_a_pagar: Number(estimacionFinal.total_a_pagar),
            estatus_semaforo: estimacionFinal.estatus_semaforo,
          }
        : null,
      supervision_campo: {
        total_reportes_diarios: reportes.length,
        fecha_primer_reporte: reportes[0]?.fecha_reporte || null,
        fecha_ultimo_reporte: ultimoReporte?.fecha_reporte || null,
        avance_fisico_final_pct: ultimoReporte ? Number(ultimoReporte.avance_fisico_acumulado) : 0,
        incidencias_totales: incidenciasTotales.length,
        incidencias_pendientes: incidenciasPendientes,
        incidencias_solucionadas: incidenciasResueltas,
      },
      estimaciones_pendientes_autorizar: estimacionesPendientesAutorizar,
      listo_para_finiquito:
        incidenciasPendientes === 0 &&
        balance.saldo_anticipo_por_amortizar === 0 &&
        estimacionesPendientesAutorizar === 0,
    };
  }

  /**
   * Generar precálculo para Acta de Finiquito (Arts. 64 y 66 LOPSRM; Arts. 168-172 RLOPSRM)
   */
  async generarPrecalculoFiniquito(
    idObra: number,
    usuario: any,
    dto: CreateFiniquitoDto,
  ): Promise<FiniquitoObra> {
    const existentes = await this.finiquitoRepository.find({
      where: { id_obra: idObra, activo: true },
    });
    if (existentes.some((f) => f.estatus === 'FORMALIZADO')) {
      throw new BadRequestException(
        'La obra ya cuenta con un Acta de Finiquito formalizada y cerrada administrativamente.',
      );
    }

    const balanceFinal = await this.obtenerBalanceFinalObra(idObra);
    const obra = await this.obraRepository.findOne({
      where: { id_obra: idObra, activo: true },
      relations: { asignaciones: { usuario: true } },
    });
    if (!obra) {
      throw new NotFoundException(`La obra con ID ${idObra} no existe.`);
    }

    const fechaFiniquitoFinal = dto.fecha_finiquito || new Date().toISOString().split('T')[0];
    if (
      dto.fecha_recepcion_fisica &&
      obra.fecha_inicio_programada &&
      dto.fecha_recepcion_fisica < obra.fecha_inicio_programada
    ) {
      throw new BadRequestException(
        `Inconsistencia en fechas: La fecha de recepción física (${dto.fecha_recepcion_fisica}) no puede ser anterior al inicio programado de la obra (${obra.fecha_inicio_programada}).`,
      );
    }
    if (dto.fecha_recepcion_fisica && fechaFiniquitoFinal < dto.fecha_recepcion_fisica) {
      throw new BadRequestException(
        `Inconsistencia en fechas (Art. 64 LOPSRM): La fecha de finiquito (${fechaFiniquitoFinal}) no puede ser anterior a la fecha de recepción física de los trabajos (${dto.fecha_recepcion_fisica}).`,
      );
    }

    const deductivasAdicionales = round2(dto.deductivas_penalizaciones || 0);
    // Saldo final de liquidación: saldo neto pendiente por pagar al contratista menos deductivas adicionales y saldo de anticipo pendiente si existiera
    const saldoFinalLiquidacion = round2(
      balanceFinal.saldo_neto_pendiente_autorizar -
        deductivasAdicionales -
        balanceFinal.saldo_anticipo_por_amortizar,
    );

    // Art. 66 LOPSRM: Fianza de vicios ocultos por el 10% del monto total ejercido de los trabajos (vigencia 12 meses)
    const montoFianzaViciosOcultos = round2(balanceFinal.total_estimado_bruto * 0.1);

    const estatusFianzaAnticipo =
      balanceFinal.saldo_anticipo_por_amortizar === 0
        ? 'AMORTIZADA_TOTALMENTE'
        : 'PENDIENTE_REINTEGRO';

    const estatusFianzaViciosOcultos = dto.estatus_fianza_vicios_ocultos || 'PENDIENTE';
    const estatusFianzaCumplimiento =
      estatusFianzaViciosOcultos === 'CONSTITUIDA_10_PORCIENTO'
        ? 'LIBERABLE_CONTRA_VICIOS_OCULTOS'
        : 'VIGENTE';

    if (dto.fianza_vicios_ocultos_num) {
      obra.fianza_vicios_ocultos_num = dto.fianza_vicios_ocultos_num;
      obra.fianza_vicios_ocultos_fecha = dto.fecha_finiquito || new Date().toISOString().split('T')[0];
      await this.obraRepository.save(obra);
    }

    const folio = `FIN-${obra.clave_obra}-${String(existentes.length + 1).padStart(3, '0')}`;

    const finiquito = this.finiquitoRepository.create({
      id_obra: idObra,
      id_residente: usuario.id_usuario,
      folio_finiquito: folio,
      fecha_finiquito: dto.fecha_finiquito || new Date().toISOString().split('T')[0],
      fecha_recepcion_fisica: dto.fecha_recepcion_fisica || null,
      monto_contrato_original: balanceFinal.monto_contrato_original,
      monto_convenios: balanceFinal.monto_convenios,
      monto_total_autorizado: balanceFinal.monto_total_autorizado,
      monto_total_estimado: balanceFinal.total_estimado_bruto,
      anticipo_otorgado: balanceFinal.anticipo_otorgado,
      anticipo_amortizado: balanceFinal.anticipo_amortizado,
      saldo_anticipo_por_amortizar: balanceFinal.saldo_anticipo_por_amortizar,
      retencion_5_al_millar_acumulada: balanceFinal.retencion_5_al_millar_acumulada,
      retenciones_atraso_acumuladas: balanceFinal.retencion_atraso_acumulada,
      deductivas_penalizaciones: deductivasAdicionales,
      iva_acumulado: balanceFinal.iva_acumulado,
      total_neto_pagado: balanceFinal.total_neto_autorizado_pagado,
      saldo_final_liquidacion: saldoFinalLiquidacion,
      avance_fisico_final: balanceFinal.supervision_campo.avance_fisico_final_pct,
      avance_financiero_final: balanceFinal.avance_financiero_pct,
      estatus_fianza_cumplimiento: estatusFianzaCumplimiento,
      estatus_fianza_anticipo: estatusFianzaAnticipo,
      estatus_fianza_vicios_ocultos: estatusFianzaViciosOcultos,
      monto_fianza_vicios_ocultos: montoFianzaViciosOcultos,
      observaciones: dto.observaciones || null,
      estatus: 'PRECALCULO',
      activo: true,
    });

    return this.finiquitoRepository.save(finiquito);
  }

  async obtenerFiniquitosPorObra(idObra: number): Promise<FiniquitoObra[]> {
    return this.finiquitoRepository.find({
      where: { id_obra: idObra, activo: true },
      relations: { residente: true, obra: true },
      order: { fecha_creacion: 'DESC' },
    });
  }

  async formalizarFiniquito(idFiniquito: number): Promise<FiniquitoObra> {
    const fin = await this.finiquitoRepository.findOne({
      where: { id_finiquito: idFiniquito, activo: true },
      relations: { obra: true, residente: true },
    });
    if (!fin) {
      throw new NotFoundException(`Acta de Finiquito con ID ${idFiniquito} no encontrada.`);
    }
    if (fin.estatus === 'FORMALIZADO') {
      throw new BadRequestException('El Acta de Finiquito ya se encuentra formalizada.');
    }

    if (Number(fin.saldo_anticipo_por_amortizar) > 0) {
      throw new BadRequestException(
        'No se puede formalizar el Acta de Finiquito mientras exista saldo de anticipo pendiente de amortizar o reintegrar (Art. 143 RLOPSRM).',
      );
    }

    if (fin.estatus_fianza_vicios_ocultos !== 'CONSTITUIDA_10_PORCIENTO') {
      throw new BadRequestException(
        'Para formalizar el Acta de Finiquito debe acreditarse la constitución de la Fianza de Vicios Ocultos por el 10% del monto ejercido (Art. 66 LOPSRM).',
      );
    }

    const estimacionesObra =
      typeof this.estimacionRepository.find === 'function'
        ? (await this.estimacionRepository.find({ where: { id_obra: fin.id_obra, activo: true } })) || []
        : [];
    const estPendientes = estimacionesObra.filter(
      (e) => e.estatus_semaforo === 'AMARILLO' || e.estatus_semaforo === 'NARANJA',
    );
    if (estPendientes.length > 0) {
      throw new BadRequestException(
        `No es posible formalizar el Acta de Finiquito mientras existan ${estPendientes.length} estimación(es) pendientes de autorización definitiva (VERDE).`,
      );
    }

    fin.estatus = 'FORMALIZADO';
    const saved = await this.finiquitoRepository.save(fin);

    // Actualizar estatus de la obra a FINIQUITADA
    if (fin.obra) {
      fin.obra.estatus = 'FINIQUITADA';
      await this.obraRepository.save(fin.obra);
    }

    return saved;
  }

  async generarPdfEstimacion(idEstimacion: number) {
    const data = await this.obtenerFormatoEstCliente(idEstimacion);
    return generarPdfEstimacion(data);
  }

  async generarPdfFiniquito(idFiniquito: number) {
    const fin = await this.finiquitoRepository.findOne({
      where: { id_finiquito: idFiniquito, activo: true },
      relations: {
        obra: { asignaciones: { usuario: true } },
        residente: true,
      },
    });
    if (!fin) {
      throw new NotFoundException(`Finiquito con ID ${idFiniquito} no encontrado.`);
    }

    const supAsig = fin.obra?.asignaciones?.find((a) => a.rol_en_obra === 'SUPERINTENDENTE');
    const pdfData: FiniquitoPdfData = {
      folio_finiquito: fin.folio_finiquito,
      fecha_finiquito: fin.fecha_finiquito,
      fecha_recepcion_fisica: fin.fecha_recepcion_fisica,
      obra: {
        clave_obra: fin.obra?.clave_obra || 'OBRA',
        nombre_obra: fin.obra?.nombre_obra || 'Obra Pública',
        numero_contrato: fin.obra?.numero_contrato || 'N/A',
        dependencia_convocante: fin.obra?.dependencia_convocante,
        razon_social_contratista: fin.obra?.razon_social_contratista,
        rfc_contratista: fin.obra?.rfc_contratista,
        lugar_obra: fin.obra?.lugar_obra,
      },
      trabajos_ejecutados: {
        monto_contrato_original: Number(fin.monto_contrato_original),
        monto_convenios: Number(fin.monto_convenios),
        monto_total_autorizado: Number(fin.monto_total_autorizado),
        monto_total_estimado: Number(fin.monto_total_estimado),
        economias_no_ejercidas: Math.max(
          0,
          round2(Number(fin.monto_total_autorizado) - Number(fin.monto_total_estimado)),
        ),
        avance_fisico_final: Number(fin.avance_fisico_final),
        avance_financiero_final: Number(fin.avance_financiero_final),
      },
      saldos_y_retenciones: {
        anticipo_otorgado: Number(fin.anticipo_otorgado),
        anticipo_amortizado: Number(fin.anticipo_amortizado),
        saldo_anticipo_por_amortizar: Number(fin.saldo_anticipo_por_amortizar),
        retencion_5_al_millar_acumulada: Number(fin.retencion_5_al_millar_acumulada),
        retenciones_atraso_acumuladas: Number(fin.retenciones_atraso_acumuladas),
        deductivas_penalizaciones: Number(fin.deductivas_penalizaciones),
        iva_acumulado: Number(fin.iva_acumulado),
        total_neto_pagado: Number(fin.total_neto_pagado),
        saldo_final_liquidacion: Number(fin.saldo_final_liquidacion),
        saldo_final_letras: numeroALetrasMXN(Number(fin.saldo_final_liquidacion)),
      },
      garantias: {
        estatus_fianza_cumplimiento: fin.estatus_fianza_cumplimiento,
        estatus_fianza_anticipo: fin.estatus_fianza_anticipo,
        estatus_fianza_vicios_ocultos: fin.estatus_fianza_vicios_ocultos,
        monto_fianza_vicios_ocultos: Number(fin.monto_fianza_vicios_ocultos),
      },
      residente_nombre: fin.residente?.nombre_completo || 'Residente de Obra',
      superintendente_nombre:
        supAsig?.usuario?.nombre_completo || 'Superintendente de Construcción',
      observaciones: fin.observaciones,
      estatus: fin.estatus,
    };

    return generarPdfFiniquitoObra(pdfData);
  }
}
