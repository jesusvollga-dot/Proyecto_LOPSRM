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
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { RepositorioService } from './repositorio.service.js';
import { CreateDocumentoDto } from './dto/create-documento.dto.js';
import { FilterDocumentosDto } from './dto/filter-documentos.dto.js';
import { UpdateDocumentoDto } from './dto/update-documento.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { RoleEnum } from '../../common/enums/role.enum.js';
import type { User } from '../users/entities/user.entity.js';

@ApiTags('Repositorio Digital')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('repositorio')
export class RepositorioController {
  constructor(private readonly repositorioService: RepositorioService) {}

  @Post('subir')
  @Roles(
    RoleEnum.SUPERINTENDENTE,
    RoleEnum.RESIDENTE,
    RoleEnum.SUPERVISOR,
    RoleEnum.ADMINISTRADOR,
  )
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Subir documentos al repositorio oficial de obra',
    description:
      'Permite a usuarios autorizados cargar expedientes, planos, actas o comprobantes de obra.',
  })
  @ApiResponse({ status: 201, description: 'Documento cargado formalmente en el repositorio.' })
  async subirDocumento(
    @CurrentUser() user: User,
    @Body() dto: CreateDocumentoDto,
  ) {
    const rol = user.rol?.nombre_rol || RoleEnum.ADMINISTRADOR;
    return this.repositorioService.subirDocumento(user.id_usuario, dto, rol);
  }

  @Get('documentos')
  @Roles(
    RoleEnum.ADMINISTRADOR,
    RoleEnum.RESIDENTE,
    RoleEnum.SUPERINTENDENTE,
    RoleEnum.SUPERVISOR,
    RoleEnum.DIRECTOR,
  )
  @ApiOperation({
    summary: 'Consultar documentos almacenados en el repositorio',
    description:
      'Consulta organizada con filtros por obra, fase LOPSRM, tipo y búsqueda predictiva.',
  })
  async consultarDocumentos(@Query() filtros: FilterDocumentosDto) {
    return this.repositorioService.consultarDocumentos(filtros);
  }

  @Get('documentos/:id')
  @Roles(
    RoleEnum.ADMINISTRADOR,
    RoleEnum.RESIDENTE,
    RoleEnum.SUPERINTENDENTE,
    RoleEnum.SUPERVISOR,
    RoleEnum.DIRECTOR,
  )
  @ApiOperation({ summary: 'Consultar detalle y metadatos de un documento' })
  @ApiParam({ name: 'id', description: 'ID del documento' })
  async obtenerPorId(@Param('id', ParseIntPipe) id: number) {
    return this.repositorioService.obtenerPorId(id);
  }

  @Get('documentos/:id/descargar')
  @Roles(
    RoleEnum.SUPERINTENDENTE,
    RoleEnum.SUPERVISOR,
    RoleEnum.RESIDENTE,
    RoleEnum.ADMINISTRADOR,
    RoleEnum.DIRECTOR,
  )
  @ApiOperation({
    summary: 'Descargar documentos del repositorio con verificación de integridad',
  })
  @ApiParam({ name: 'id', description: 'ID del documento a descargar' })
  async descargarDocumento(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const rol = user.rol?.nombre_rol || RoleEnum.ADMINISTRADOR;
    return this.repositorioService.descargarDocumento(id, user.id_usuario, rol);
  }

  @Patch('documentos/:id/estatus')
  @Roles(RoleEnum.ADMINISTRADOR, RoleEnum.RESIDENTE, RoleEnum.SUPERINTENDENTE, RoleEnum.DIRECTOR)
  @ApiOperation({ summary: 'Aprobar, suscribir o rechazar documento en revisión técnica' })
  @ApiParam({ name: 'id', description: 'ID del documento' })
  async actualizarEstatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDocumentoDto,
  ) {
    return this.repositorioService.actualizarEstatus(id, dto);
  }
}
