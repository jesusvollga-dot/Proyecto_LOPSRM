import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
  ParseIntPipe,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { EstimacionesService } from './estimaciones.service.js';
import { CreateEstimacionDto } from './dto/create-estimacion.dto.js';
import { UpdateSemaforoEstimacionDto } from './dto/update-semaforo-estimacion.dto.js';
import { PrecalculoRetencionesDto } from './dto/precalculo-retenciones.dto.js';
import { CreateFiniquitoDto } from './dto/create-finiquito.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { RoleEnum } from '../../common/enums/role.enum.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';

@ApiTags('Estimaciones, Retenciones, Dashboard Ejecutivo y Finiquito')
@ApiBearerAuth('JWT-auth')
@Controller('estimaciones')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EstimacionesController {
  constructor(private readonly estimacionesService: EstimacionesService) {}

  @Post('precalculo')
  @Roles(
    RoleEnum.SUPERINTENDENTE,
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.DIRECTOR,
    RoleEnum.ADMINISTRADOR,
  )
  @ApiOperation({
    summary: 'Precalcular amortización de anticipo, 5 al millar y neto a recibir',
  })
  async precalcular(@Body() dto: PrecalculoRetencionesDto) {
    return this.estimacionesService.precalcularRetenciones(dto);
  }

  @Post()
  @Roles(RoleEnum.SUPERINTENDENTE, RoleEnum.ADMINISTRADOR, RoleEnum.RESIDENTE)
  @ApiOperation({
    summary: 'Formular y registrar nueva estimación de obra',
  })
  async crearEstimacion(@CurrentUser() usuario: any, @Body() dto: CreateEstimacionDto) {
    return this.estimacionesService.crearEstimacion(usuario, dto);
  }

  @Get('obra/:idObra/conceptos-estimables')
  @Roles(
    RoleEnum.SUPERINTENDENTE,
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.DIRECTOR,
    RoleEnum.ADMINISTRADOR,
  )
  @ApiOperation({
    summary: 'Obtener conceptos vigentes estimables con acumulado previo y saldo por ejecutar',
  })
  async obtenerConceptosEstimables(@Param('idObra', ParseIntPipe) idObra: number) {
    return this.estimacionesService.obtenerConceptosEstimables(idObra);
  }

  @Get('obra/:idObra')
  @Roles(
    RoleEnum.SUPERINTENDENTE,
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.DIRECTOR,
    RoleEnum.ADMINISTRADOR,
  )
  @ApiOperation({ summary: 'Listar estimaciones registradas de una obra' })
  @ApiParam({ name: 'idObra', description: 'ID de la obra' })
  async listarPorObra(@Param('idObra', ParseIntPipe) idObra: number) {
    return this.estimacionesService.listarPorObra(idObra);
  }

  @Get('obra/:idObra/balance')
  @Roles(
    RoleEnum.RESIDENTE,
    RoleEnum.DIRECTOR,
    RoleEnum.ADMINISTRADOR,
    RoleEnum.SUPERINTENDENTE,
    RoleEnum.SUPERVISOR,
  )
  @ApiOperation({
    summary: 'Consultar balance financiero de obra con retenciones aplicadas',
  })
  async obtenerBalanceObra(@Param('idObra', ParseIntPipe) idObra: number) {
    return this.estimacionesService.obtenerBalanceObra(idObra);
  }

  @Get('obra/:idObra/balance-final')
  @Roles(RoleEnum.RESIDENTE, RoleEnum.DIRECTOR, RoleEnum.ADMINISTRADOR)
  @ApiOperation({
    summary: 'Consultar balance final concatenando estimación final y reportes de supervisión',
  })
  async obtenerBalanceFinal(@Param('idObra', ParseIntPipe) idObra: number) {
    return this.estimacionesService.obtenerBalanceFinalObra(idObra);
  }

  @Get('dashboard/ejecutivo')
  @Roles(RoleEnum.DIRECTOR, RoleEnum.ADMINISTRADOR, RoleEnum.RESIDENTE)
  @ApiOperation({
    summary: 'Dashboard ejecutivo de obras: indicadores, avance físico y avance financiero',
  })
  async obtenerDashboardEjecutivo() {
    return this.estimacionesService.obtenerDashboardEjecutivo();
  }

  @Get('dashboard/obra/:idObra/curva-s')
  @Roles(RoleEnum.DIRECTOR, RoleEnum.ADMINISTRADOR, RoleEnum.RESIDENTE)
  @ApiOperation({
    summary: 'Generar Curva S ejecutiva de la obra',
  })
  async obtenerCurvaS(@Param('idObra', ParseIntPipe) idObra: number) {
    return this.estimacionesService.obtenerCurvaSObra(idObra);
  }

  @Post('obra/:idObra/finiquito/precalculo')
  @Roles(RoleEnum.RESIDENTE, RoleEnum.ADMINISTRADOR)
  @ApiOperation({
    summary: 'Generar precálculo para Acta de Finiquito',
  })
  async generarPrecalculoFiniquito(
    @Param('idObra', ParseIntPipe) idObra: number,
    @CurrentUser() usuario: any,
    @Body() dto: CreateFiniquitoDto,
  ) {
    return this.estimacionesService.generarPrecalculoFiniquito(idObra, usuario, dto);
  }

  @Get('obra/:idObra/finiquito')
  @Roles(RoleEnum.RESIDENTE, RoleEnum.DIRECTOR, RoleEnum.ADMINISTRADOR, RoleEnum.SUPERINTENDENTE)
  @ApiOperation({ summary: 'Consultar actas y precálculos de finiquito de la obra' })
  async obtenerFiniquitos(@Param('idObra', ParseIntPipe) idObra: number) {
    return this.estimacionesService.obtenerFiniquitosPorObra(idObra);
  }

  @Patch('finiquito/:idFiniquito/formalizar')
  @Roles(RoleEnum.RESIDENTE, RoleEnum.ADMINISTRADOR)
  @ApiOperation({ summary: 'Formalizar Acta de Finiquito y cierre administrativo' })
  async formalizarFiniquito(@Param('idFiniquito', ParseIntPipe) idFiniquito: number) {
    return this.estimacionesService.formalizarFiniquito(idFiniquito);
  }

  @Get('finiquito/:idFiniquito/pdf')
  @Roles(RoleEnum.RESIDENTE, RoleEnum.DIRECTOR, RoleEnum.ADMINISTRADOR, RoleEnum.SUPERINTENDENTE)
  @ApiOperation({ summary: 'Descargar Acta de Finiquito en PDF oficial' })
  async descargarPdfFiniquito(
    @Param('idFiniquito', ParseIntPipe) idFiniquito: number,
    @Res() res: Response,
  ) {
    const pdf = await this.estimacionesService.generarPdfFiniquito(idFiniquito);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${pdf.nombreArchivo}"`,
      'Content-Length': pdf.tamanoBytes,
    });
    res.end(pdf.buffer);
  }

  @Get(':id/formato')
  @Roles(
    RoleEnum.SUPERINTENDENTE,
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.DIRECTOR,
    RoleEnum.ADMINISTRADOR,
  )
  @ApiOperation({
    summary: 'Obtener formato oficial de estimación (Carátula, Hoja Portada, Hoja Resumen)',
  })
  async obtenerFormato(@Param('id', ParseIntPipe) id: number) {
    return this.estimacionesService.obtenerFormatoEstCliente(id);
  }

  @Get(':id/pdf')
  @Roles(
    RoleEnum.SUPERINTENDENTE,
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.DIRECTOR,
    RoleEnum.ADMINISTRADOR,
  )
  @ApiOperation({
    summary: 'Descargar estimación en PDF oficial de 3 hojas (Carátula, Portada, Resumen)',
  })
  async descargarPdfEstimacion(
    @Param('id', ParseIntPipe) id: number,
    @Res() res: Response,
  ) {
    const pdf = await this.estimacionesService.generarPdfEstimacion(id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${pdf.nombreArchivo}"`,
      'Content-Length': pdf.tamanoBytes,
    });
    res.end(pdf.buffer);
  }

  @Patch(':id/semaforo')
  @Roles(
    RoleEnum.SUPERINTENDENTE,
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.ADMINISTRADOR,
  )
  @ApiOperation({
    summary: 'Actualizar estatus semáforo de estimación (AMARILLO -> NARANJA -> VERDE / ROJO)',
  })
  async actualizarSemaforo(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() usuario: any,
    @Body() dto: UpdateSemaforoEstimacionDto,
  ) {
    return this.estimacionesService.actualizarSemaforo(id, usuario, dto);
  }
}
