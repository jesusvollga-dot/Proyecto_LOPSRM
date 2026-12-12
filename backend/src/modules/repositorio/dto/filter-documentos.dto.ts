import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsInt, IsString, IsIn } from 'class-validator';
import { Type } from 'class-transformer';

export class FilterDocumentosDto {
  @ApiPropertyOptional({ description: 'Filtrar por ID de obra' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id_obra?: number;

  @ApiPropertyOptional({
    description: 'Filtrar por fase oficial LOPSRM',
    enum: [
      'PLANEACION',
      'LICITACION_PROPOSICION',
      'CONTRATACION_GARANTIAS',
      'EJECUCION_CONTROL',
      'CIERRE_FINIQUITO',
    ],
  })
  @IsOptional()
  @IsString()
  fase_lopsrm?: string;

  @ApiPropertyOptional({ description: 'Filtrar por tipo técnico de documento' })
  @IsOptional()
  @IsString()
  tipo_documento?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por estatus de revisión',
    enum: ['PENDIENTE', 'APROBADO', 'RECHAZADO', 'INTEGRADO'],
  })
  @IsOptional()
  @IsString()
  estatus_revision?: string;

  @ApiPropertyOptional({ description: 'Búsqueda por texto en nombre o descripción' })
  @IsOptional()
  @IsString()
  busqueda?: string;
}
