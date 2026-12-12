import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { extname, join } from 'node:path';
import * as fs from 'node:fs';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { ReportesService } from './reportes.service.js';
import { CreateReporteDiarioDto } from './dto/create-reporte-diario.dto.js';
import { FilterReportesDto } from './dto/filter-reportes.dto.js';
import { UpdateIncidenciaDto } from './dto/update-incidencia.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { RoleEnum } from '../../common/enums/role.enum.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';

@ApiTags('Reporte Diario de Supervisión y Bitácora')
@ApiBearerAuth('JWT-auth')
@Controller('reportes')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportesController {
  constructor(private readonly reportesService: ReportesService) {}

  @Post('upload')
  @Roles(
    RoleEnum.SUPERVISOR,
    RoleEnum.ADMINISTRADOR,
    RoleEnum.RESIDENTE,
    RoleEnum.SUPERINTENDENTE,
  )
  @UseInterceptors(
    FileInterceptor('archivo', {
      limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB por fotografía
    }),
  )
  @ApiOperation({
    summary: 'Subir evidencia fotográfica de campo (exclusivamente imágenes)',
    description:
      'Permite subir archivos de imagen (JPG, JPEG, PNG, WEBP, GIF, BMP) para asociar las 6 fotografías reglamentarias a los reportes diarios. No se admite carga externa de reportes en PDF.',
  })
  async subirEvidencia(@UploadedFile() file: any) {
    if (!file) {
      throw new BadRequestException('No se ha proporcionado ningún archivo para subir.');
    }

    const ext = extname(file.originalname).toLowerCase();
    if (ext === '.pdf' || ext === '.docx' || ext === '.doc') {
      throw new BadRequestException(
        'No se permite subir reportes diarios externos en PDF ni documentos de texto en la bitácora. Adjunte únicamente fotografías de evidencia y utilice la plantilla PDF oficial generada automáticamente por el sistema.',
      );
    }

    const extensionesPermitidas = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'];

    if (!extensionesPermitidas.includes(ext)) {
      throw new BadRequestException(
        `Formato no permitido (${ext}). En el reporte diario únicamente se admiten fotografías de evidencia (JPG, JPEG, PNG, WEBP, GIF, BMP).`,
      );
    }

    const uploadsDir = join(process.cwd(), 'uploads', 'evidencias');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const nombreSeguro = `evidencia_${Date.now()}_${Math.random().toString(36).substring(2, 8)}${ext}`;
    const rutaDestino = join(uploadsDir, nombreSeguro);

    fs.writeFileSync(rutaDestino, file.buffer);

    return {
      url_archivo: `/uploads/evidencias/${nombreSeguro}`,
      nombre_original: file.originalname,
      tipo_archivo: 'image',
      mimetype: file.mimetype,
      tamano: file.size,
    };
  }

  @Post()
  @Roles(RoleEnum.SUPERVISOR, RoleEnum.ADMINISTRADOR)
  @ApiOperation({
    summary: 'Registrar reporte diario de supervisión',
    description:
      'Permite al Supervisor registrar el reporte de obra documentando actividades, clima, seguridad, EPP, cuadrillas y maquinaria.',
  })
  @ApiResponse({ status: 201, description: 'Reporte diario registrado exitosamente' })
  @ApiResponse({ status: 400, description: 'Avance acumulado menor al anterior o datos inconsistentes' })
  @ApiResponse({ status: 409, description: 'Ya existe un reporte para esta obra en la fecha indicada' })
  async crearReporte(@CurrentUser() usuario: any, @Body() dto: CreateReporteDiarioDto) {
    return this.reportesService.crearReporte(usuario, dto);
  }

  @Get()
  @Roles(
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.ADMINISTRADOR,
    RoleEnum.DIRECTOR,
  )
  @ApiOperation({
    summary: 'Consultar bitácora diaria de obra',
    description:
      'Permite a Supervisor, Residente y Administrador consultar los reportes diarios con filtros por obra, fecha y clima.',
  })
  @ApiResponse({ status: 200, description: 'Listado de reportes diarios encontrados' })
  async consultarBitacora(
    @CurrentUser() usuario: any,
    @Query() filtros: FilterReportesDto,
  ) {
    return this.reportesService.consultarBitacora(usuario, filtros);
  }

  @Get('obra/:idObra')
  @Roles(
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.ADMINISTRADOR,
    RoleEnum.DIRECTOR,
  )
  @ApiOperation({
    summary: 'Consultar bitácora diaria de una obra específica',
  })
  @ApiParam({ name: 'idObra', description: 'ID de la obra' })
  @ApiResponse({ status: 200, description: 'Reportes diarios de la obra' })
  async consultarPorObra(
    @CurrentUser() usuario: any,
    @Param('idObra', ParseIntPipe) idObra: number,
    @Query() filtros: FilterReportesDto,
  ) {
    return this.reportesService.consultarBitacora(usuario, {
      ...filtros,
      id_obra: idObra,
    });
  }

  @Get('obra/:idObra/ultimo')
  @Roles(
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.ADMINISTRADOR,
    RoleEnum.DIRECTOR,
  )
  @ApiOperation({
    summary: 'Obtener el último reporte diario registrado para una obra',
  })
  @ApiParam({ name: 'idObra', description: 'ID de la obra' })
  async obtenerUltimoReporte(@Param('idObra', ParseIntPipe) idObra: number) {
    return this.reportesService.obtenerUltimoReporteObra(idObra);
  }

  @Get(':id')
  @Roles(
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.ADMINISTRADOR,
    RoleEnum.DIRECTOR,
  )
  @ApiOperation({
    summary: 'Obtener el detalle pericial de un reporte diario por ID',
  })
  @ApiParam({ name: 'id', description: 'ID del reporte' })
  @ApiResponse({ status: 200, description: 'Detalle del reporte' })
  @ApiResponse({ status: 404, description: 'Reporte no encontrado' })
  async obtenerPorId(@Param('id', ParseIntPipe) id: number) {
    return this.reportesService.obtenerReportePorId(id);
  }

  @Get('obra/:idObra/historico-avance')
  @Roles(
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.ADMINISTRADOR,
    RoleEnum.DIRECTOR,
  )
  @ApiOperation({
    summary: 'Consultar histórico de avance físico acumulado de una obra',
  })
  @ApiParam({ name: 'idObra', description: 'ID de la obra' })
  async obtenerHistoricoAvance(@Param('idObra', ParseIntPipe) idObra: number) {
    return this.reportesService.obtenerHistoricoAvance(idObra);
  }

  @Get('obra/:idObra/incidencias')
  @Roles(
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.ADMINISTRADOR,
    RoleEnum.DIRECTOR,
  )
  @ApiOperation({
    summary: 'Consultar problemas e interferencias de la obra',
  })
  @ApiParam({ name: 'idObra', description: 'ID de la obra' })
  async obtenerIncidenciasObra(@Param('idObra', ParseIntPipe) idObra: number) {
    return this.reportesService.obtenerIncidenciasObra(idObra);
  }

  @Patch('incidencias/:id')
  @Roles(
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.ADMINISTRADOR,
  )
  @ApiOperation({
    summary: 'Actualizar estatus o solución de una incidencia',
  })
  @ApiParam({ name: 'id', description: 'ID de la incidencia' })
  async resolverIncidencia(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateIncidenciaDto,
  ) {
    return this.reportesService.resolverIncidencia(id, dto);
  }

  @Get('obra/:idObra/galeria')
  @Roles(
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.ADMINISTRADOR,
    RoleEnum.DIRECTOR,
  )
  @ApiOperation({
    summary: 'Visualizar galería fotográfica de avance de la obra',
  })
  @ApiParam({ name: 'idObra', description: 'ID de la obra' })
  async obtenerGaleriaObra(
    @Param('idObra', ParseIntPipe) idObra: number,
    @Query('id_reporte') idReporte?: number,
  ) {
    return this.reportesService.obtenerGaleriaObra(
      idObra,
      idReporte ? Number(idReporte) : undefined,
    );
  }

  @Get(':id/pdf')
  @Roles(
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.SUPERINTENDENTE,
    RoleEnum.ADMINISTRADOR,
    RoleEnum.DIRECTOR,
  )
  @ApiOperation({
    summary: 'Generar y descargar reporte diario en PDF formal',
    description:
      'Compila y entrega el documento PDF oficial en menos de 3.0 segundos con encabezados y firmas.',
  })
  @ApiParam({ name: 'id', description: 'ID del reporte diario' })
  async descargarReportePdf(
    @Param('id', ParseIntPipe) id: number,
    @Res() res: Response,
  ) {
    const pdfResult = await this.reportesService.generarReportePdf(id);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${pdfResult.nombreArchivo}"`,
      'Content-Length': pdfResult.tamanoBytes,
      'Server-Timing': `pdf_gen;dur=${pdfResult.tiempoGeneracionMs}`,
      'X-Generation-Time-Ms': String(pdfResult.tiempoGeneracionMs),
      'X-Meets-Performance-Goal': String(pdfResult.cumpleObjetivo3s),
    });

    res.end(pdfResult.buffer);
  }

  @Get(':id/pdf/metadatos')
  @Roles(
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.SUPERINTENDENTE,
    RoleEnum.ADMINISTRADOR,
    RoleEnum.DIRECTOR,
  )
  @ApiOperation({
    summary: 'Consultar metadatos y tiempo de compilación del PDF',
    description: 'Verifica el cumplimiento del objetivo de rendimiento (< 3.0 segundos).',
  })
  @ApiParam({ name: 'id', description: 'ID del reporte diario' })
  async obtenerMetadatosPdf(@Param('id', ParseIntPipe) id: number) {
    const pdfResult = await this.reportesService.generarReportePdf(id);
    return {
      id_reporte: id,
      nombre_archivo: pdfResult.nombreArchivo,
      tiempo_generacion_ms: pdfResult.tiempoGeneracionMs,
      cumple_objetivo_3s: pdfResult.cumpleObjetivo3s,
      tamano_bytes: pdfResult.tamanoBytes,
      formato_oficial: true,
      articulos_normativa: ['Art. 112 RLOPSRM', 'Art. 113 RLOPSRM', 'Art. 115 RLOPSRM'],
    };
  }

  @Get(':id/pdf/datos-oficiales')
  @Roles(
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.SUPERINTENDENTE,
    RoleEnum.ADMINISTRADOR,
    RoleEnum.DIRECTOR,
  )
  @ApiOperation({
    summary: 'Consultar formato oficial estructurado para firma y formalización',
    description:
      'Retorna el expediente completo de la jornada con campos de firma para Residente, Superintendente y Supervisor.',
  })
  @ApiParam({ name: 'id', description: 'ID del reporte diario' })
  async obtenerDatosOficialesFirma(@Param('id', ParseIntPipe) id: number) {
    return this.reportesService.obtenerDatosOficialesFirma(id);
  }
}
